'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { isAdminRequest, NO_AUTORIZADO } from '@/lib/admin-guard';
import { cargarPresupuesto, enlacePublico, huella, nuevoToken } from '@/lib/presupuestos-datos';
import { pdfDePresupuesto } from '@/lib/presupuesto-pdf';
import { correoTeoLabs, TEO_LABS } from '@/lib/correo-plantilla';

const FIRMA = 'Steven Núñez · Teo Labs';
import { correoConfigurado, enviarCorreo } from '@/lib/correo';
import { registrarAviso } from '@/lib/avisos';
import { calcularTotales, fechaCorta, numeroPresupuesto, pesos } from '@/lib/presupuestos';
import { anotarError } from '@/lib/errores-servidor';

/**
 * Escrituras de presupuestos. Mismo resguardo que el resto del panel: el
 * middleware pide la clave en /admin y cada accion la vuelve a verificar.
 */

type Resultado<T = object> = ({ ok: true } & T) | { ok: false; message: string };

const texto = z
  .string()
  .trim()
  .transform((v) => (v === '' ? null : v))
  .nullable();

const esquema = z.object({
  id: z.string().uuid().nullable(),
  client_id: z.string().uuid().nullable(),
  project_id: z.string().uuid().nullable(),
  titulo: z.string().trim().min(3, 'Escribe un título para el presupuesto'),
  introduccion: texto,
  impuesto: z.enum(['ninguno', 'incluido', 'mas_iva']),
  valido_hasta: texto.refine((v) => v === null || /^\d{4}-\d{2}-\d{2}$/.test(v), 'Fecha de vigencia inválida'),
  plazo: texto,
  forma_pago: texto,
  condiciones: texto,
  items: z
    .array(
      z.object({
        titulo: z.string().trim().min(2, 'Cada ítem necesita un título'),
        detalle: texto,
        monto: z.coerce.number().int('Los montos van sin decimales'),
        pagado: z.boolean(),
      }),
    )
    .min(1, 'Agrega al menos un ítem'),
});

async function puede(): Promise<string | null> {
  if (!(await isAdminRequest())) return NO_AUTORIZADO;
  if (!supabaseAdmin) return 'La base de datos no está configurada.';
  return null;
}

export async function guardarPresupuesto(input: unknown): Promise<Resultado<{ id: string }>> {
  const no = await puede();
  if (no) return { ok: false, message: no };
  const p = esquema.safeParse(input);
  if (!p.success) return { ok: false, message: p.error.issues[0]?.message ?? 'Revisa los datos' };
  const { id, items, ...campos } = p.data;
  const db = supabaseAdmin!;

  let idFinal = id;
  if (id) {
    const { error } = await db.from('presupuestos').update(campos).eq('id', id);
    if (error) return { ok: false, message: 'No se pudo guardar el presupuesto.' };
  } else {
    const { data, error } = await db.from('presupuestos').insert(campos).select('id').single();
    if (error || !data) return { ok: false, message: 'No se pudo crear el presupuesto.' };
    idFinal = data.id;
  }

  // Los items se reemplazan enteros: es mas simple que comparar uno por uno y
  // el orden queda exactamente como se ve en el editor.
  await db.from('presupuesto_items').delete().eq('presupuesto_id', idFinal!);
  const { error: e2 } = await db
    .from('presupuesto_items')
    .insert(items.map((it, i) => ({ ...it, presupuesto_id: idFinal, posicion: i + 1 })));
  if (e2) return { ok: false, message: 'Se guardó el encabezado pero no los ítems. Intenta de nuevo.' };

  revalidatePath('/admin/presupuestos');
  revalidatePath(`/admin/presupuestos/${idFinal}`);
  return { ok: true, id: idFinal! };
}

const esquemaEnvio = z.object({
  id: z.string().uuid(),
  para: z.string().trim().email('Correo del cliente inválido'),
  mensaje: z.string().trim().min(5, 'Escribe un mensaje para el cliente'),
});

/**
 * Manda el presupuesto: crea un enlace privado nuevo (el anterior deja de
 * servir), adjunta el PDF y deja copia en hola@teolabs.app.
 */
export async function enviarPresupuesto(input: unknown): Promise<Resultado<{ enlace: string }>> {
  const no = await puede();
  if (no) return { ok: false, message: no };
  const d = esquemaEnvio.safeParse(input);
  if (!d.success) return { ok: false, message: d.error.issues[0]?.message ?? 'Revisa los datos' };
  if (!correoConfigurado()) {
    return { ok: false, message: 'Falta configurar el correo (EMAIL_USER y EMAIL_PASS) en este entorno.' };
  }

  const pr = await cargarPresupuesto(d.data.id);
  if (!pr) return { ok: false, message: 'No encontré el presupuesto.' };

  const token = nuevoToken();
  const enlace = enlacePublico(pr.id, token);
  const enviado_at = new Date().toISOString();
  const pdf = await pdfDePresupuesto({ ...pr, enviado_at });
  const t = calcularTotales(pr.items, pr.impuesto);
  const asunto = `Presupuesto ${numeroPresupuesto(pr.numero)} · ${pr.titulo}`;

  const datos: [string, string][] = [];
  if (t.pagado) datos.push(['Valor total', pesos(t.total)], ['Ya pagado', pesos(t.pagado)]);
  if (pr.valido_hasta) datos.push(['Válido hasta', fechaCorta(pr.valido_hasta)]);

  const { html, texto: plano } = correoTeoLabs({
    previa: `${pr.titulo} · ${pesos(t.aPagar)}`,
    etiqueta: 'Presupuesto',
    titulo: pr.titulo,
    subtitulo: `${numeroPresupuesto(pr.numero)}${pr.cliente ? ` · Para ${pr.cliente.name}` : ''}`,
    destacado: { rotulo: t.pagado ? 'Saldo por pagar' : 'Total', valor: pesos(t.aPagar) },
    datos,
    lineas: pr.items.map((i) => [i.titulo, i.monto < 0 ? `-${pesos(-i.monto)}` : pesos(i.monto), i.pagado] as [string, string, boolean]),
    mensaje: d.data.mensaje,
    firma: FIRMA,
    boton: { texto: 'Ver y aceptar el presupuesto', url: enlace },
    nota: 'Ahí ves el detalle de cada ítem, lo aceptas con un clic y descargas el PDF, que también va adjunto.',
  });

  try {
    await enviarCorreo({
      para: d.data.para,
      cc: [TEO_LABS.correo],
      asunto,
      texto: plano,
      html,
      adjuntos: [{ nombre: `Presupuesto-${String(pr.numero).padStart(4, '0')}-Teo-Labs.pdf`, contenido: pdf }],
    });
  } catch (e) {
    await anotarError({ origen: 'servidor', donde: 'presupuestos/enviar', error: e });
    return { ok: false, message: 'El servidor de correo no aceptó el envío. Revisa la casilla y vuelve a intentar.' };
  }

  await supabaseAdmin!
    .from('presupuestos')
    .update({
      token_hash: huella(token),
      enviado_at,
      estado: pr.estado === 'aceptado' ? 'aceptado' : 'enviado',
    })
    .eq('id', pr.id);
  await registrarAviso({
    client_id: pr.client_id,
    project_id: pr.project_id,
    presupuesto_id: pr.id,
    tipo: 'presupuesto',
    para: d.data.para,
    asunto,
  });

  revalidatePath('/admin/presupuestos');
  revalidatePath(`/admin/presupuestos/${pr.id}`);
  return { ok: true, enlace };
}

/** Un enlace privado nuevo, para mandarlo por WhatsApp. El anterior deja de servir. */
export async function nuevoEnlace(id: string): Promise<Resultado<{ enlace: string }>> {
  const no = await puede();
  if (no) return { ok: false, message: no };
  if (!z.string().uuid().safeParse(id).success) return { ok: false, message: 'Presupuesto inválido.' };
  const token = nuevoToken();
  const { error } = await supabaseAdmin!.from('presupuestos').update({ token_hash: huella(token) }).eq('id', id);
  if (error) return { ok: false, message: 'No se pudo crear el enlace.' };
  return { ok: true, enlace: enlacePublico(id, token) };
}

export async function cambiarEstado(input: unknown): Promise<Resultado> {
  const no = await puede();
  if (no) return { ok: false, message: no };
  const d = z
    .object({ id: z.string().uuid(), estado: z.enum(['borrador', 'enviado', 'aceptado', 'rechazado']) })
    .safeParse(input);
  if (!d.success) return { ok: false, message: 'Estado inválido.' };
  const { error } = await supabaseAdmin!
    .from('presupuestos')
    .update({
      estado: d.data.estado,
      ...(d.data.estado === 'aceptado' ? { aceptado_at: new Date().toISOString() } : {}),
    })
    .eq('id', d.data.id);
  if (error) return { ok: false, message: 'No se pudo cambiar el estado.' };
  revalidatePath('/admin/presupuestos');
  revalidatePath(`/admin/presupuestos/${d.data.id}`);
  return { ok: true };
}

export async function eliminarPresupuesto(id: string): Promise<Resultado> {
  const no = await puede();
  if (no) return { ok: false, message: no };
  if (!z.string().uuid().safeParse(id).success) return { ok: false, message: 'Presupuesto inválido.' };
  const { error } = await supabaseAdmin!.from('presupuestos').delete().eq('id', id);
  if (error) return { ok: false, message: 'No se pudo eliminar.' };
  revalidatePath('/admin/presupuestos');
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Catalogo de funciones
// ---------------------------------------------------------------------------

const esquemaFuncion = z.object({
  id: z.string().uuid().nullable(),
  categoria: z.string().trim().min(2, 'Elige o escribe una categoría').max(60),
  titulo: z.string().trim().min(2, 'La función necesita un título').max(120),
  detalle: texto,
  monto: z.coerce.number().int('El valor va sin decimales').min(0, 'El valor sugerido no puede ser negativo'),
});

/** Crea o actualiza una funcion del catalogo. Una nueva queda al final de su categoria. */
export async function guardarFuncion(input: unknown): Promise<Resultado<{ id: string }>> {
  const no = await puede();
  if (no) return { ok: false, message: no };
  const p = esquemaFuncion.safeParse(input);
  if (!p.success) return { ok: false, message: p.error.issues[0]?.message ?? 'Revisa los datos' };
  const { id, ...campos } = p.data;
  const db = supabaseAdmin!;

  let r;
  if (id) {
    r = await db.from('catalogo_funciones').update(campos).eq('id', id).select('id').single();
  } else {
    const { data: ultima } = await db
      .from('catalogo_funciones')
      .select('posicion')
      .eq('categoria', campos.categoria)
      .order('posicion', { ascending: false })
      .limit(1)
      .maybeSingle();
    r = await db
      .from('catalogo_funciones')
      .insert({ ...campos, posicion: (ultima?.posicion ?? 900) + 10 })
      .select('id')
      .single();
  }
  if (r.error?.code === '23505') return { ok: false, message: 'Ya hay una función con ese título en el catálogo.' };
  if (r.error || !r.data) return { ok: false, message: 'No se pudo guardar en el catálogo.' };

  revalidatePath('/admin/presupuestos/catalogo');
  return { ok: true, id: r.data.id };
}

export async function eliminarFuncion(id: string): Promise<Resultado> {
  const no = await puede();
  if (no) return { ok: false, message: no };
  if (!z.string().uuid().safeParse(id).success) return { ok: false, message: 'Función inválida' };
  const { error } = await supabaseAdmin!.from('catalogo_funciones').delete().eq('id', id);
  if (error) return { ok: false, message: 'No se pudo quitar del catálogo.' };
  revalidatePath('/admin/presupuestos/catalogo');
  return { ok: true };
}
