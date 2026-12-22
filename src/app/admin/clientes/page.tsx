import type { Metadata } from 'next';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Encabezado, NoSePudoLeer } from '@/components/panel/ui';
import { exigirSesion } from '@/lib/admin-guard';
import { listarClientesConResumen } from '@/lib/admin-data';
import ListaClientes from './lista';

export const metadata: Metadata = { title: 'Clientes', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function PaginaClientes() {
  await exigirSesion();
  const r = await listarClientesConResumen();
  return (
    <>
      <Encabezado titulo="Clientes" bajada="Sus datos salen en los presupuestos y sirven para avisarles.">
        <Button asChild className="h-11 rounded-xl">
          <Link href="/admin/clientes/nuevo">
            <Plus /> Nuevo cliente
          </Link>
        </Button>
      </Encabezado>
      {r.ok ? <ListaClientes clientes={r.data} /> : <NoSePudoLeer {...r} />}
    </>
  );
}
