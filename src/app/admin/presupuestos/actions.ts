'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { isAdminRequest, NO_AUTORIZADO } from '@/lib/admin-guard';
import { cargarPresupuesto, enlacePublico, huella, nuevoToken } from '@/lib/presupuestos-datos';
import { pdfDePresupuesto } from '@/lib/presupuesto-pdf';
import { correoTeoLabs, TEO_LABS } from '@/lib/correo-plantilla';

import { correoConfigurado, enviarCorreo } from '@/lib/correo';
import { registrarAviso } from '@/lib/avisos';
import { calcularTotales, estaVencido, fechaCorta, numeroPresupuesto, pesos } from '@/lib/presupuestos';
import { hoyEnChile, sumarDias } from '@/lib/fechas';
import { leerMonto } from '@/lib/montos';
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
        monto: z.unknown().transform((v, ctx) => {
          const n = leerMonto(v);
          if (n !== undefined) return n ?? 0;
          ctx.addIssue({ code: 'custom', message: 'Hay un monto que no se entiende. Escríbelo en pesos, sin decimales: 850.000' });
          return z.NEVER;
        }),
        pagado: z.boolean(),
      }),
    )
    .min(1, 'Agrega al menos un ítem'),
  /** Datos del cliente que salen en el presupuesto; se guardan en su ficha. */
  cliente: z
    .object({
      razon_social: texto,
      rut: texto.refine((v) => v === null || /^[\d.]{7,12}-[\dkK]$/.test(v), 'RUT del cliente inválido (ej: 76.123.456-7)'),
      contact_name: texto,
      email: texto.refine((v) => v === null || z.string().email().safeParse(v).success, 'Correo del cliente inválido'),
      whatsapp: texto,
    })
    .nullable()
    .optional(),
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
  const { id, items, cliente, ...campos } = p.data;

  // Encabezado, items y ficha del cliente se guardan juntos en la base: o queda
  // todo, o no cambia nada.
  const { data, error } = await supabaseAdmin!.rpc('guardar_presupuesto', {
    p_id: id,
    p_campos: campos,
    p_items: items,
    p_cliente: cliente ?? null,
  });
  if (error) {
    if (error.message.includes('YA_ACEPTADO')) {
      return { ok: false, message: 'El cliente ya lo aceptó, así que no se puede cambiar. Duplícalo para hacer otra versión.' };
    }
    if (error.message.includes('NO_EXISTE')) return { ok: false, message: 'Este presupuesto ya no existe.' };
    await anotarError({ origen: 'servidor', donde: 'presupuestos/guardar', error });
    return { ok: false, message: 'No se pudo guardar. No se cambió nada: intenta de nuevo.' };
  }

  revalidatePath('/admin', 'layout');
  return { ok: true, id: data as string };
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

  if (pr.estado !== 'aceptado' && estaVencido(pr)) {
    return { ok: false, message: 'La vigencia ya pasó. Cambia la fecha de «Válido hasta» y guarda antes de enviarlo.' };
  }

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
    boton: { texto: 'Ver y aceptar el presupuesto', url: enlace },
    nota: 'Ahí ves el detalle de cada ítem, lo aceptas con un clic y descargas el PDF, que también va adjunto.',
  });

  // El enlace se guarda ANTES de enviar: si fallara despues, el cliente
  // recibiria un boton que no abre.
  const antes = { token_hash: pr.token_hash, enviado_at: pr.enviado_at, estado: pr.estado, visto_at: pr.visto_at };
  const { error: eEnlace } = await supabaseAdmin!
    .from('presupuestos')
    .update({
      token_hash: huella(token),
      enviado_at,
      ...(pr.estado === 'aceptado' ? {} : { estado: 'enviado', visto_at: null }),
    })
    .eq('id', pr.id);
  if (eEnlace) {
    await anotarError({ origen: 'servidor', donde: 'presupuestos/enviar', error: eEnlace });
    return { ok: false, message: 'No se pudo preparar el enlace. No se envió nada: intenta de nuevo.' };
  }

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
    await supabaseAdmin!.from('presupuestos').update(antes).eq('id', pr.id).eq('token_hash', huella(token));
    await anotarError({ origen: 'servidor', donde: 'presupuestos/enviar', error: e });
    return { ok: false, message: 'El servidor de correo no aceptó el envío. Revisa la casilla y vuelve a intentar.' };
  }

  await registrarAviso({
    client_id: pr.client_id,
    project_id: pr.project_id,
    presupuesto_id: pr.id,
    tipo: 'presupuesto',
    para: d.data.para,
    asunto,
  });

  revalidatePath('/admin', 'layout');
  return { ok: true, enlace };
}

/**
 * Un enlace privado nuevo, para mandarlo por WhatsApp. El anterior deja de
 * servir y el presupuesto queda como enviado.
 */
export async function nuevoEnlace(id: string): Promise<Resultado<{ enlace: string }>> {
  const no = await puede();
  if (no) return { ok: false, message: no };
  const pr = await cargarPresupuesto(id);
  if (!pr) return { ok: false, message: 'No encontré el presupuesto.' };
  if (pr.estado !== 'aceptado' && estaVencido(pr)) {
    return { ok: false, message: 'La vigencia ya pasó. Cambia la fecha de «Válido hasta» y guarda antes de compartirlo.' };
  }
  const token = nuevoToken();
  const { error } = await supabaseAdmin!
    .from('presupuestos')
    .update({
      token_hash: huella(token),
      ...(pr.estado === 'aceptado' ? {} : { estado: 'enviado', enviado_at: new Date().toISOString(), visto_at: null }),
    })
    .eq('id', id);
  if (error) return { ok: false, message: 'No se pudo crear el enlace.' };
  revalidatePath('/admin', 'layout');
  return { ok: true, enlace: enlacePublico(id, token) };
}

/** Marca la respuesta del cliente cuando no la dio desde su enlace. */
export async function cambiarEstado(input: unknown): Promise<Resultado> {
  const no = await puede();
  if (no) return { ok: false, message: no };
  const d = z.object({ id: z.string().uuid(), estado: z.enum(['borrador', 'aceptado', 'rechazado']) }).safeParse(input);
  if (!d.success) return { ok: false, message: 'Estado inválido.' };
  const db = supabaseAdmin!;

  if (d.data.estado === 'aceptado') {
    const { data, error } = await db.rpc('aceptar_presupuesto', { p_id: d.data.id, p_origen: 'panel' });
    if (error || (data !== 'ok' && data !== 'ya_aceptado')) return { ok: false, message: 'No se pudo marcar como aceptado.' };
  } else {
    // Al volver a borrador se borra la aceptacion (la copia de lo aceptado
    // queda guardada aparte) y el enlace viejo deja de abrir.
    const { error } = await db
      .from('presupuestos')
      .update(
        d.data.estado === 'borrador'
          ? { estado: 'borrador', aceptado_at: null, token_hash: null, enviado_at: null, visto_at: null }
          : { estado: 'rechazado', aceptado_at: null },
      )
      .eq('id', d.data.id);
    if (error) return { ok: false, message: 'No se pudo cambiar el estado.' };
  }
  revalidatePath('/admin', 'layout');
  return { ok: true };
}

/** Una copia en borrador, para cotizar algo parecido o hacer otra version. */
export async function duplicarPresupuesto(id: string): Promise<Resultado<{ id: string }>> {
  const no = await puede();
  if (no) return { ok: false, message: no };
  const pr = await cargarPresupuesto(id);
  if (!pr) return { ok: false, message: 'No encontré el presupuesto.' };
  const { data, error } = await supabaseAdmin!.rpc('guardar_presupuesto', {
    p_id: null,
    p_campos: {
      client_id: pr.client_id,
      project_id: pr.project_id,
      titulo: pr.titulo,
      introduccion: pr.introduccion,
      impuesto: pr.impuesto,
      valido_hasta: sumarDias(hoyEnChile(), 15),
      plazo: pr.plazo,
      forma_pago: pr.forma_pago,
      condiciones: pr.condiciones,
    },
    p_items: pr.items.map(({ titulo, detalle, monto, pagado }) => ({ titulo, detalle, monto, pagado })),
    p_cliente: null,
  });
  if (error) {
    await anotarError({ origen: 'servidor', donde: 'presupuestos/duplicar', error });
    return { ok: false, message: 'No se pudo duplicar.' };
  }
  revalidatePath('/admin', 'layout');
  return { ok: true, id: data as string };
}

/** Lo que algun dia se acepto no se elimina: es el respaldo de un acuerdo. */
export async function eliminarPresupuesto(id: string): Promise<Resultado> {
  const no = await puede();
  if (no) return { ok: false, message: no };
  if (!z.string().uuid().safeParse(id).success) return { ok: false, message: 'Presupuesto inválido.' };
  const { error } = await supabaseAdmin!.from('presupuestos').delete().eq('id', id);
  if (['23503', '23001'].includes(error?.code ?? '')) return { ok: false, message: 'Este presupuesto fue aceptado alguna vez: no se puede eliminar.' };
  if (error) return { ok: false, message: 'No se pudo eliminar.' };
  revalidatePath('/admin', 'layout');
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
  monto: z.unknown().transform((v, ctx) => {
    const n = leerMonto(v) ?? (v === '' ? 0 : undefined);
    if (n !== undefined && n >= 0) return n;
    ctx.addIssue({ code: 'custom', message: 'El valor no se entiende. Escríbelo en pesos, sin decimales: 850.000' });
    return z.NEVER;
  }),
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
