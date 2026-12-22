'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { DEFAULT_STEPS, MEDIOS_DE_PAGO } from '@/lib/admin-types';
import { isAdminRequest, NO_AUTORIZADO } from '@/lib/admin-guard';
import { cargarProyecto } from '@/lib/admin-data';
import { borradorDeAviso, enviarAvisoDeProyecto } from '@/lib/avisos';
import { cargarPresupuesto } from '@/lib/presupuestos-datos';
import { calcularTotales } from '@/lib/presupuestos';
import { anotarError } from '@/lib/errores-servidor';
import { diaEnChile, fechaCorta, hoyEnChile } from '@/lib/fechas';
import { leerMonto } from '@/lib/montos';
import { SITE_URL } from '@/lib/site-url';

/**
 * Escrituras del panel interno.
 *
 * Corren solo en el servidor y usan la service_role key, que se salta RLS. El
 * middleware cierra /admin, y ademas cada accion verifica la sesion por su
 * cuenta (`preparar`): una Server Action se puede llamar desde fuera de su
 * pagina. Lo que toca varias tablas va en una funcion de la base, para que se
 * guarde todo o nada.
 */

type ActionResult<T = object> = ({ ok: true } & T) | { ok: false; message: string };
type Fallo = { ok: false; message: string };
const fallo = (message: string): Fallo => ({ ok: false, message });

/** Los inputs vacios llegan como '' y en la base tienen que ser NULL, no ''. */
const texto = z
  .string()
  .trim()
  .max(5000, 'El texto es demasiado largo')
  .transform((v) => (v === '' ? null : v))
  .nullable();
const fecha = texto.refine((v) => v === null || /^\d{4}-\d{2}-\d{2}$/.test(v), 'Fecha inválida');
const correo = texto.refine((v) => v === null || z.string().email().safeParse(v).success, 'El correo no es válido');
const rut = texto.refine((v) => v === null || /^[\d.]{7,12}-[\dkK]$/.test(v), 'El RUT no es válido (ej: 76.123.456-7)');
const monto = z.unknown().transform((v, ctx) => {
  const n = leerMonto(v);
  if (n === undefined) {
    ctx.addIssue({ code: 'custom', message: 'El monto no se entiende. Escríbelo en pesos, sin decimales: 850.000' });
    return z.NEVER;
  }
  return n;
});
const id = z.string().uuid('Dato inválido');

/** Sesion, base y datos en regla, o el motivo por el que no se puede seguir. */
async function preparar<S extends z.ZodTypeAny>(
  esquema: S,
  input: unknown
): Promise<{ ok: true; d: z.output<S>; db: NonNullable<typeof supabaseAdmin> } | Fallo> {
  if (!(await isAdminRequest())) return fallo(NO_AUTORIZADO);
  if (!supabaseAdmin) return fallo('La base de datos no está configurada.');
  const p = esquema.safeParse(input);
  if (!p.success) return fallo(p.error.issues[0]?.message ?? 'Revisa los datos del formulario');
  return { ok: true, d: p.data, db: supabaseAdmin };
}

/** Un error de la base que no esperabamos: queda en el registro y se explica en simple. */
async function noSePudo(donde: string, error: { message: string }, message: string): Promise<Fallo> {
  await anotarError({ origen: 'servidor', donde: `panel/${donde}`, error });
  return fallo(message);
}

const alDia = () => revalidatePath('/admin', 'layout');

/* ── Proyectos ─────────────────────────────────────────────────────────── */

const camposProyecto = z.object({
  client_id: z.string().uuid('Elige un cliente'),
  name: z.string().trim().min(2, 'El nombre del proyecto es obligatorio').max(200),
  type: z.string().trim().min(1, 'Elige un tipo de proyecto'),
  status: z.enum(['in_progress', 'active', 'paused', 'finished']),
  progress: z.coerce.number().int().min(0).max(100),
  current_step: texto,
  next_milestone: texto,
  delivery_date: fecha,
  maintenance_until: fecha,
  amount_clp: monto.refine((v) => v === null || v >= 0, 'El valor no puede ser negativo'),
  prototype_url: texto.refine((v) => v === null || /^https?:\/\/\S+$/.test(v), 'El enlace tiene que partir con https://'),
  notes: texto,
  avisos_automaticos: z.boolean(),
});

const etapasBase = DEFAULT_STEPS.map((e, i) => ({ ...e, status: i === 0 ? 'in_progress' : 'pending' }));

/** Con cliente existente (`client_id`) o uno nuevo escrito ahi mismo (`cliente`). */
export async function crearProyecto(input: unknown): Promise<ActionResult<{ id: string }>> {
  const r = await preparar(
    camposProyecto.omit({ avisos_automaticos: true, progress: true, current_step: true, next_milestone: true }).extend({
      client_id: z.string().uuid('Elige un cliente').nullable(),
      cliente: z
        .object({
          name: z.string().trim().min(2, 'El nombre del cliente es obligatorio').max(200),
          contact_name: texto,
          email: correo,
          whatsapp: texto,
        })
        .nullable(),
    }).refine((v) => v.client_id || v.cliente, 'Elige un cliente'),
    input
  );
  if (!r.ok) return r;
  const { cliente, ...proyecto } = r.d;
  const { data, error } = await r.db.rpc('crear_proyecto', {
    p_proyecto: { ...proyecto, current_step: DEFAULT_STEPS[0].name, next_milestone: DEFAULT_STEPS[1].name, progress: 10 },
    p_cliente: cliente,
    p_etapas: etapasBase,
  });
  if (error) return noSePudo('crear-proyecto', error, 'No se pudo crear el proyecto. No se guardó nada: intenta de nuevo.');
  alDia();
  return { ok: true, id: data as string };
}

/** El proyecto de un presupuesto aceptado que todavia no tiene uno. */
export async function crearProyectoDesdePresupuesto(presupuestoId: string): Promise<ActionResult<{ id: string }>> {
  const r = await preparar(id, presupuestoId);
  if (!r.ok) return r;
  const pr = await cargarPresupuesto(r.d);
  if (!pr) return fallo('No encontré el presupuesto.');
  if (!pr.client_id) return fallo('El presupuesto no tiene cliente.');
  if (pr.project_id) return fallo('Este presupuesto ya tiene un proyecto.');
  const t = calcularTotales(pr.items, pr.impuesto);
  const { data, error } = await r.db.rpc('crear_proyecto', {
    p_proyecto: {
      client_id: pr.client_id,
      name: pr.titulo,
      type: 'Web Corporativa',
      status: 'in_progress',
      progress: 10,
      current_step: DEFAULT_STEPS[0].name,
      next_milestone: DEFAULT_STEPS[1].name,
      amount_clp: Math.max(t.total + t.iva, 0),
    },
    p_cliente: null,
    p_etapas: etapasBase,
    p_presupuesto: pr.id,
  });
  if (error?.message.includes('YA_TIENE_PROYECTO')) return fallo('Este presupuesto ya tiene un proyecto.');
  if (error) return noSePudo('proyecto-desde-presupuesto', error, 'No se pudo crear el proyecto.');
  alDia();
  return { ok: true, id: data as string };
}

export async function guardarProyecto(input: unknown): Promise<ActionResult> {
  const r = await preparar(camposProyecto.extend({ id }), input);
  if (!r.ok) return r;
  const { id: proyectoId, ...campos } = r.d;
  const { data, error } = await r.db.from('projects').update(campos).eq('id', proyectoId).select('id');
  if (error) return noSePudo('guardar-proyecto', error, 'No se pudo guardar el proyecto.');
  if (!data.length) return fallo('El proyecto ya no existe.');
  alDia();
  revalidatePath(`/seguimiento/${proyectoId}`);
  return { ok: true };
}

export async function guardarEtapas(input: unknown): Promise<ActionResult> {
  const r = await preparar(
    z.object({
      projectId: id,
      etapas: z
        .array(
          z.object({
            name: z.string().trim().min(2, 'Cada etapa necesita un nombre').max(120),
            description: texto,
            status: z.enum(['pending', 'in_progress', 'completed']),
          })
        )
        .min(1, 'Deja al menos una etapa')
        .max(30, 'Son demasiadas etapas'),
    }),
    input
  );
  if (!r.ok) return r;
  const { error } = await r.db.rpc('guardar_etapas', { p_project: r.d.projectId, p_etapas: r.d.etapas });
  if (error) return noSePudo('guardar-etapas', error, 'No se pudieron guardar las etapas.');
  alDia();
  revalidatePath(`/seguimiento/${r.d.projectId}`);
  return { ok: true };
}

/** Iguala el valor del proyecto a lo que suman sus presupuestos aceptados. */
export async function usarValorDePresupuestos(projectId: string): Promise<ActionResult> {
  const r = await preparar(id, projectId);
  if (!r.ok) return r;
  const { data, error } = await r.db
    .from('presupuestos')
    .select('impuesto, presupuesto_items(monto, pagado)')
    .eq('project_id', r.d)
    .eq('estado', 'aceptado');
  if (error) return noSePudo('valor-de-presupuestos', error, 'No se pudieron leer los presupuestos.');
  if (!data.length) return fallo('Este proyecto no tiene presupuestos aceptados.');
  const total = data.reduce((s, p) => {
    const t = calcularTotales(p.presupuesto_items, p.impuesto);
    return s + t.total + t.iva;
  }, 0);
  const { error: e2 } = await r.db.from('projects').update({ amount_clp: Math.max(total, 0) }).eq('id', r.d);
  if (e2) return noSePudo('valor-de-presupuestos', e2, 'No se pudo guardar el valor.');
  alDia();
  return { ok: true };
}

/* ── Pagos ─────────────────────────────────────────────────────────────── */

export async function registrarPago(input: unknown): Promise<ActionResult> {
  const r = await preparar(
    z.object({
      projectId: id,
      monto: monto.refine((v): v is number => v !== null && v > 0, 'Escribe cuánto te pagaron'),
      fecha: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/, 'Elige la fecha del pago')
        .refine((v) => v <= hoyEnChile(), 'La fecha del pago no puede ser futura'),
      medio: z.enum(MEDIOS_DE_PAGO),
      nota: texto,
    }),
    input
  );
  if (!r.ok) return r;
  const { projectId, ...pago } = r.d;
  const { error } = await r.db.from('pagos').insert({ ...pago, project_id: projectId });
  if (error) return noSePudo('registrar-pago', error, 'No se pudo registrar el pago.');
  alDia();
  return { ok: true };
}

export async function eliminarPago(pagoId: string): Promise<ActionResult> {
  const r = await preparar(id, pagoId);
  if (!r.ok) return r;
  const { error } = await r.db.from('pagos').delete().eq('id', r.d);
  if (error) return noSePudo('eliminar-pago', error, 'No se pudo eliminar el pago.');
  alDia();
  return { ok: true };
}

/* ── Ajustes ───────────────────────────────────────────────────────────── */

export async function guardarBanco(input: unknown): Promise<ActionResult> {
  const linea = (falta: string) => z.string().trim().min(1, falta).max(80, 'Hay un dato demasiado largo');
  const r = await preparar(
    z.object({
      banco: linea('Escribe el banco'),
      tipo: linea('Elige el tipo de cuenta'),
      numero: linea('Escribe el número de cuenta').regex(/^[\d\s-]{4,30}$/, 'El número de cuenta lleva solo dígitos y guiones'),
      titular: linea('Escribe el titular'),
      rut: linea('Escribe el RUT del titular').regex(/^[\d.]{7,12}-[\dkK]$/, 'El RUT no es válido (ej: 76.123.456-7)'),
      correo: linea('Escribe el correo para el comprobante').email('El correo no es válido'),
    }),
    input
  );
  if (!r.ok) return r;
  const { error } = await r.db
    .from('ajustes')
    .upsert({ clave: 'banco', valor: r.d, updated_at: new Date().toISOString() });
  if (error) return noSePudo('guardar-banco', error, 'No se pudieron guardar los datos bancarios.');
  alDia();
  return { ok: true };
}

/* ── Clientes ──────────────────────────────────────────────────────────── */

export async function guardarCliente(input: unknown): Promise<ActionResult<{ id: string }>> {
  const r = await preparar(
    z.object({
      id: id.nullable(),
      name: z.string().trim().min(2, 'El nombre del cliente es obligatorio').max(200),
      contact_name: texto,
      email: correo,
      whatsapp: texto,
      razon_social: texto,
      rut,
    }),
    input
  );
  if (!r.ok) return r;
  const { id: clienteId, ...campos } = r.d;
  const { data, error } = clienteId
    ? await r.db.from('clients').update(campos).eq('id', clienteId).select('id').maybeSingle()
    : await r.db.from('clients').insert(campos).select('id').single();
  if (error) return noSePudo('guardar-cliente', error, 'No se pudo guardar el cliente.');
  if (!data) return fallo('El cliente ya no existe.');
  alDia();
  return { ok: true, id: data.id };
}

/** Solo si no tiene nada asociado: borrar un cliente se llevaria sus proyectos. */
export async function eliminarCliente(clienteId: string): Promise<ActionResult> {
  const r = await preparar(id, clienteId);
  if (!r.ok) return r;
  const [p, q] = await Promise.all([
    r.db.from('projects').select('id', { count: 'exact', head: true }).eq('client_id', r.d),
    r.db.from('presupuestos').select('id', { count: 'exact', head: true }).eq('client_id', r.d),
  ]);
  if (p.error || q.error) return fallo('No se pudo revisar si el cliente tiene proyectos.');
  if (p.count || q.count) return fallo('Este cliente tiene proyectos o presupuestos: no se puede eliminar.');
  const { error } = await r.db.from('clients').delete().eq('id', r.d);
  if (error) return noSePudo('eliminar-cliente', error, 'No se pudo eliminar el cliente.');
  alDia();
  return { ok: true };
}

/* ── Solicitudes de la web ─────────────────────────────────────────────── */

export async function guardarSolicitud(input: unknown): Promise<ActionResult> {
  const r = await preparar(
    z.object({ id, estado: z.enum(['nueva', 'contactada', 'convertida', 'descartada']), notas: texto }),
    input
  );
  if (!r.ok) return r;
  const { id: solicitudId, ...campos } = r.d;
  const { error } = await r.db.from('leads').update(campos).eq('id', solicitudId);
  if (error) return noSePudo('guardar-solicitud', error, 'No se pudo guardar la solicitud.');
  alDia();
  return { ok: true };
}

/** Crea el cliente (o usa el que ya tiene ese correo) y deja la solicitud ligada. */
export async function convertirSolicitud(solicitudId: string): Promise<ActionResult<{ clienteId: string }>> {
  const r = await preparar(id, solicitudId);
  if (!r.ok) return r;
  const { data: s, error } = await r.db.from('leads').select('name, email, whatsapp, client_id').eq('id', r.d).maybeSingle();
  if (error || !s) return fallo('No encontré la solicitud.');
  let clienteId: string | null = s.client_id;
  if (!clienteId && s.email) {
    const { data } = await r.db.from('clients').select('id').eq('email', s.email).limit(1);
    clienteId = data?.[0]?.id ?? null;
  }
  if (!clienteId) {
    const { data, error: e } = await r.db
      .from('clients')
      .insert({ name: s.name, contact_name: s.name, email: s.email, whatsapp: s.whatsapp })
      .select('id')
      .single();
    if (e) return noSePudo('convertir-solicitud', e, 'No se pudo crear el cliente.');
    clienteId = data.id;
  }
  const { error: e2 } = await r.db.from('leads').update({ estado: 'convertida', client_id: clienteId }).eq('id', r.d);
  if (e2) return noSePudo('convertir-solicitud', e2, 'Se creó el cliente, pero la solicitud no quedó marcada.');
  alDia();
  return { ok: true, clienteId: clienteId! };
}

/* ── Registro de errores ───────────────────────────────────────────────── */

export async function marcarError(input: unknown): Promise<ActionResult> {
  const r = await preparar(z.object({ huella: z.string().regex(/^[0-9a-f]{16,64}$/), resuelto: z.boolean() }), input);
  if (!r.ok) return r;
  const { error } = await r.db.from('errores').update({ resuelto: r.d.resuelto }).eq('huella', r.d.huella);
  if (error) return fallo('No se pudo actualizar.');
  alDia();
  return { ok: true };
}

/* ── Mensajes a clientes ───────────────────────────────────────────────── */

const tipoMensaje = z.enum(['recordatorio_pago', 'recordatorio_mantencion', 'avance', 'libre']);

/** El mensaje que propone el panel, con a quien va y el enlace de seguimiento. */
export async function borradorMensaje(
  input: unknown
): Promise<ActionResult<{ para: string; whatsapp: string; asunto: string; mensaje: string; enlace: string; ultimo: string | null }>> {
  const r = await preparar(z.object({ projectId: id, tipo: tipoMensaje }), input);
  if (!r.ok) return r;
  const p = await cargarProyecto(r.d.projectId);
  if (!p.ok || !p.data) return fallo('No encontré el proyecto.');
  const { proyecto, avisos } = p.data;
  return {
    ok: true,
    para: proyecto.client?.email ?? '',
    whatsapp: proyecto.client?.whatsapp ?? '',
    ...borradorDeAviso(r.d.tipo, proyecto),
    enlace: `${SITE_URL}/seguimiento/${proyecto.id}`,
    ultimo: avisos[0] ? `${avisos[0].asunto} (${fechaCorta(diaEnChile(avisos[0].created_at))})` : null,
  };
}

export async function enviarMensaje(input: unknown): Promise<ActionResult> {
  const r = await preparar(
    z.object({
      projectId: id,
      tipo: tipoMensaje,
      para: z.string().trim().email('El correo del cliente no es válido'),
      asunto: z.string().trim().min(3, 'Escribe un asunto').max(200),
      mensaje: z.string().trim().min(5, 'Escribe el mensaje').max(5000),
    }),
    input
  );
  if (!r.ok) return r;
  const p = await cargarProyecto(r.d.projectId);
  if (!p.ok || !p.data) return fallo('No encontré el proyecto.');
  try {
    await enviarAvisoDeProyecto({ ...r.d, proyecto: p.data.proyecto });
  } catch (e) {
    if ((e as Error).message.includes('configurar')) return fallo((e as Error).message);
    return noSePudo('enviar-mensaje', e as Error, 'El servidor de correo no aceptó el envío. Revisa la dirección y vuelve a intentar.');
  }
  alDia();
  return { ok: true };
}
