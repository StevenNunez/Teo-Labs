import type { Metadata } from 'next';
import { Encabezado, NoSePudoLeer } from '@/components/panel/ui';
import { exigirSesion } from '@/lib/admin-guard';
import { listarSolicitudes } from '@/lib/admin-data';
import ListaSolicitudes from './lista';

export const metadata: Metadata = { title: 'Solicitudes', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function PaginaSolicitudes() {
  await exigirSesion();
  const r = await listarSolicitudes();
  return (
    <>
      <Encabezado titulo="Solicitudes" bajada="Quienes pidieron cotizar desde teolabs.app." />
      {r.ok ? <ListaSolicitudes solicitudes={r.data} /> : <NoSePudoLeer {...r} />}
    </>
  );
}
