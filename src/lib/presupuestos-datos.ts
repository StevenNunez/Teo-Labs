import 'server-only';

import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { SITE_URL } from '@/lib/site-url';
import type { ClienteDePresupuesto, FuncionCatalogo, Presupuesto, PresupuestoCompleto } from '@/lib/presupuestos';

/**
 * Lectura de presupuestos, solo servidor (service_role).
 *
 * El enlace que recibe el cliente lleva un token al azar; en la base se guarda
 * solo su huella. Quien no tiene el enlace no puede ver el presupuesto aunque
 * sepa el id.
 */

const COLUMNAS =
  'id, numero, client_id, project_id, titulo, introduccion, estado, impuesto, valido_hasta, ' +
  'plazo, forma_pago, condiciones, enviado_at, visto_at, aceptado_at, created_at, updated_at';

export const nuevoToken = () => randomBytes(24).toString('base64url');
export const huella = (token: string) => createHash('sha256').update(token).digest('hex');

export function tokenValido(token: string | null | undefined, hash: string | null | undefined) {
  if (!token || !hash) return false;
  const a = Buffer.from(huella(token), 'hex');
  const b = Buffer.from(hash, 'hex');
  return a.length === b.length && timingSafeEqual(a, b);
}

export const enlacePublico = (id: string, token: string) =>
  `${SITE_URL}/presupuesto/${id}?t=${encodeURIComponent(token)}`;

export async function listarPresupuestos(): Promise<
  { ok: true; presupuestos: (Presupuesto & { cliente: string | null; total: number })[] } | { ok: false; message: string }
> {
  if (!supabaseAdmin) return { ok: false, message: 'La base de datos no está configurada.' };
  const { data, error } = await supabaseAdmin
    .from('presupuestos')
    .select(`${COLUMNAS}, clients(name), presupuesto_items(monto)`)
    .order('numero', { ascending: false });
  if (error) return { ok: false, message: error.message };
  return {
    ok: true,
    presupuestos: (data ?? []).map((fila) => {
      const { clients, presupuesto_items, ...p } = fila as unknown as Presupuesto & {
        clients: { name: string } | null;
        presupuesto_items: { monto: number }[];
      };
      return { ...p, cliente: clients?.name ?? null, total: presupuesto_items.reduce((t, i) => t + i.monto, 0) };
    }),
  };
}

/** El presupuesto con sus items y su cliente. `null` si no existe. */
export async function cargarPresupuesto(
  id: string,
): Promise<(PresupuestoCompleto & { token_hash: string | null }) | null> {
  if (!supabaseAdmin || !/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data, error } = await supabaseAdmin
    .from('presupuestos')
    .select(`${COLUMNAS}, token_hash, clients(id, name, contact_name, email, whatsapp), presupuesto_items(id, posicion, titulo, detalle, monto, pagado)`)
    .eq('id', id)
    .maybeSingle();
  if (error || !data) return null;
  const { clients, presupuesto_items, ...p } = data as unknown as Presupuesto & {
    token_hash: string | null;
    clients: ClienteDePresupuesto | null;
    presupuesto_items: PresupuestoCompleto['items'];
  };
  return {
    ...p,
    cliente: clients,
    items: [...presupuesto_items].sort((a, b) => a.posicion - b.posicion),
  };
}

/** Clientes y proyectos para los selectores del editor. */
export async function opcionesDelEditor() {
  if (!supabaseAdmin) return { clientes: [], proyectos: [] };
  const [c, p] = await Promise.all([
    supabaseAdmin.from('clients').select('id, name, contact_name, email, whatsapp').order('name'),
    supabaseAdmin.from('projects').select('id, name, client_id').order('created_at', { ascending: false }),
  ]);
  return {
    clientes: (c.data ?? []) as ClienteDePresupuesto[],
    proyectos: (p.data ?? []) as { id: string; name: string; client_id: string }[],
  };
}

/** El catalogo de funciones. Si la tabla aun no existe, avisa sin romper el editor. */
export async function listarCatalogo(): Promise<{ ok: true; funciones: FuncionCatalogo[] } | { ok: false; message: string }> {
  if (!supabaseAdmin) return { ok: false, message: 'La base de datos no está configurada.' };
  const { data, error } = await supabaseAdmin
    .from('catalogo_funciones')
    .select('id, categoria, titulo, detalle, monto, posicion')
    .order('posicion')
    .order('titulo');
  if (error) return { ok: false, message: error.message };
  return { ok: true, funciones: (data ?? []) as FuncionCatalogo[] };
}
