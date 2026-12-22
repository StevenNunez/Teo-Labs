import type { Metadata } from 'next';
import Link from 'next/link';
import { BookMarked, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Encabezado, NoSePudoLeer } from '@/components/panel/ui';
import { exigirSesion } from '@/lib/admin-guard';
import { listarPresupuestos } from '@/lib/presupuestos-datos';
import ListaDePresupuestos from './lista';

export const metadata: Metadata = { title: 'Presupuestos', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function PaginaPresupuestos() {
  await exigirSesion();
  const r = await listarPresupuestos();
  return (
    <>
      <Encabezado titulo="Presupuestos" bajada="Arma, envía y sigue cada uno hasta que el cliente lo acepta.">
        <Button asChild variant="outline" className="h-11 rounded-xl bg-card">
          <Link href="/admin/presupuestos/catalogo">
            <BookMarked /> Catálogo
          </Link>
        </Button>
        <Button asChild className="h-11 rounded-xl">
          <Link href="/admin/presupuestos/nuevo">
            <Plus /> Nuevo presupuesto
          </Link>
        </Button>
      </Encabezado>
      {r.ok ? (
        <ListaDePresupuestos presupuestos={r.presupuestos} />
      ) : (
        <NoSePudoLeer falta={/schema cache|does not exist/.test(r.message)} message={r.message} />
      )}
    </>
  );
}
