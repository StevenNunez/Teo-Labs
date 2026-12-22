import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import Header from '@/components/layout/header';
import Footer from '@/components/layout/footer';
import { cargarPresupuesto, listarCatalogo, opcionesDelEditor } from '@/lib/presupuestos-datos';
import Editor from './editor';

export const metadata: Metadata = { title: 'Presupuesto', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

/** Vigencia por defecto de un presupuesto nuevo: 15 dias. */
function en15Dias() {
  const d = new Date(Date.now() + 15 * 86_400_000);
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Santiago' }).format(d);
}

export default async function PaginaPresupuesto({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const nuevo = id === 'nuevo';
  const [pr, opciones, catalogo] = await Promise.all([
    nuevo ? null : cargarPresupuesto(id),
    opcionesDelEditor(),
    listarCatalogo(),
  ]);
  if (!nuevo && !pr) notFound();

  const { token_hash, ...presupuesto } = pr ?? { token_hash: null };

  return (
    <div className="flex flex-col min-h-screen bg-muted/20">
      <Header />
      <main className="flex-1 container pt-32 pb-10 px-4 md:px-8 max-w-5xl mx-auto">
        <Link
          href="/admin/presupuestos"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Presupuestos
        </Link>
        <Editor
          inicial={pr ? (presupuesto as NonNullable<typeof pr>) : null}
          tieneEnlace={Boolean(token_hash)}
          clientes={opciones.clientes}
          proyectos={opciones.proyectos}
          vigenciaPorDefecto={en15Dias()}
          catalogo={catalogo.ok ? catalogo.funciones : []}
        />
      </main>
      <Footer />
    </div>
  );
}
