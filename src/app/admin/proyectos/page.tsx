import type { Metadata } from 'next';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Encabezado, NoSePudoLeer } from '@/components/panel/ui';
import { exigirSesion } from '@/lib/admin-guard';
import { listarProyectos } from '@/lib/admin-data';
import ListaProyectos from './lista';

export const metadata: Metadata = { title: 'Proyectos', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function PaginaProyectos() {
  await exigirSesion();
  const r = await listarProyectos();
  return (
    <>
      <Encabezado titulo="Proyectos" bajada="Avance, pagos y mantención de cada cliente.">
        <Button asChild className="h-11 rounded-xl">
          <Link href="/admin/proyectos/nuevo">
            <Plus /> Nuevo proyecto
          </Link>
        </Button>
      </Encabezado>
      {r.ok ? <ListaProyectos proyectos={r.data} /> : <NoSePudoLeer {...r} />}
    </>
  );
}
