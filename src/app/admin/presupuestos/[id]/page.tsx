import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { exigirSesion } from '@/lib/admin-guard';
import { hoyEnChile, sumarDias } from '@/lib/fechas';
import { cargarPresupuesto, listarCatalogo, opcionesDelEditor } from '@/lib/presupuestos-datos';
import Editor from './editor';

export const metadata: Metadata = { title: 'Presupuesto', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function PaginaPresupuesto({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ cliente?: string; proyecto?: string }>;
}) {
  await exigirSesion();
  const [{ id }, q] = await Promise.all([params, searchParams]);
  const nuevo = id === 'nuevo';
  const [pr, opciones, catalogo] = await Promise.all([
    nuevo ? null : cargarPresupuesto(id),
    opcionesDelEditor(),
    listarCatalogo(),
  ]);
  if (!nuevo && !pr) notFound();

  const { token_hash, ...presupuesto } = pr ?? { token_hash: null };

  return (
    <div className="mx-auto max-w-5xl">
      <Link
        href="/admin/presupuestos"
        className="mb-1 inline-flex h-10 items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> Presupuestos
      </Link>
      <Editor
        key={id}
        inicial={pr ? (presupuesto as NonNullable<typeof pr>) : null}
        tieneEnlace={Boolean(token_hash)}
        clientes={opciones.clientes}
        proyectos={opciones.proyectos}
        // Vigencia por defecto de un presupuesto nuevo: 15 dias.
        vigenciaPorDefecto={sumarDias(hoyEnChile(), 15)}
        catalogo={catalogo.ok ? catalogo.funciones : []}
        clienteInicial={opciones.clientes.find((c) => c.id === q.cliente)?.id}
        proyectoInicial={opciones.proyectos.find((p) => p.id === q.proyecto && p.client_id === q.cliente)?.id}
      />
    </div>
  );
}
