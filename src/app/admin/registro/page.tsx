import type { Metadata } from 'next';
import { Caja, Encabezado, NoSePudoLeer } from '@/components/panel/ui';
import { ListaAvisos } from '@/components/panel/listas';
import { exigirSesion } from '@/lib/admin-guard';
import { listarAvisos, listarErrores } from '@/lib/admin-data';
import ListaErrores from './errores';

export const metadata: Metadata = { title: 'Registro', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function PaginaRegistro() {
  await exigirSesion();
  const [avisos, errores] = await Promise.all([listarAvisos(), listarErrores()]);
  return (
    <>
      <Encabezado titulo="Registro" bajada="Lo que el sistema les envió a tus clientes y lo que falló en el sitio." />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        {avisos.ok ? (
          <Caja titulo="Correos a clientes" sinMargen>
            <ListaAvisos avisos={avisos.data} />
          </Caja>
        ) : (
          <NoSePudoLeer {...avisos} />
        )}
        {errores.ok ? <ListaErrores errores={errores.data} /> : <NoSePudoLeer {...errores} />}
      </div>
    </>
  );
}
