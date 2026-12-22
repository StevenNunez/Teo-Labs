import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cargarPresupuesto, datosBancarios } from '@/lib/presupuestos-datos';
import { exigirSesion } from '@/lib/admin-guard';
import VistaPresupuesto from '@/components/presupuesto/vista-presupuesto';

/** Vista previa desde el panel: igual a la del cliente, sin gastar su enlace. */
export const metadata: Metadata = { title: 'Vista del cliente', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function VistaPrevia({ params }: { params: Promise<{ id: string }> }) {
  await exigirSesion();
  const { id } = await params;
  const pr = await cargarPresupuesto(id);
  if (!pr) notFound();
  const { token_hash: _omitido, ...publico } = pr;
  return (
    <main className="min-h-screen bg-muted/30 px-4 py-10 md:py-16">
      <p className="mx-auto mb-4 max-w-3xl rounded-xl bg-amber-500/10 px-4 py-2 text-center text-sm text-amber-700">
        Vista previa del panel: así lo ve el cliente. El botón de aceptar solo funciona desde su enlace.
      </p>
      <VistaPresupuesto
        banco={await datosBancarios()}
        pr={publico}
        urlPdf={`/admin/presupuestos/${id}/pdf`}
        accion={<span className="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground opacity-60">Aceptar presupuesto</span>}
      />
    </main>
  );
}
