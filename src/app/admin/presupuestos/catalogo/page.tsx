import type { Metadata } from 'next';
import { NoSePudoLeer } from '@/components/panel/ui';
import { exigirSesion } from '@/lib/admin-guard';
import { listarCatalogo } from '@/lib/presupuestos-datos';
import ListaCatalogo from './lista';

export const metadata: Metadata = { title: 'Catálogo de funciones', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function PaginaCatalogo() {
  await exigirSesion();
  const r = await listarCatalogo();
  return r.ok ? (
    <ListaCatalogo funciones={r.funciones} />
  ) : (
    <NoSePudoLeer falta={/schema cache|does not exist/.test(r.message)} message={r.message} />
  );
}
