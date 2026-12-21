import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { after } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { cargarPresupuesto, tokenValido } from '@/lib/presupuestos-datos';
import VistaPresupuesto from '@/components/presupuesto/vista-presupuesto';
import BotonAceptar from './boton-aceptar';

/**
 * El presupuesto que abre el cliente desde su correo o WhatsApp. Publica, pero
 * sin el token del enlace responde 404, igual que si no existiera.
 */

export const metadata: Metadata = {
  title: 'Presupuesto · Teo Labs',
  robots: { index: false, follow: false },
};
export const dynamic = 'force-dynamic';

export default async function PresupuestoPublico({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ t?: string }>;
}) {
  const [{ id }, { t }] = await Promise.all([params, searchParams]);
  const pr = await cargarPresupuesto(id);
  if (!pr || !tokenValido(t, pr.token_hash)) notFound();

  // La primera vez que lo abre queda anotado, para saber que lo vio.
  if (!pr.visto_at && supabaseAdmin) {
    after(async () => {
      await supabaseAdmin!.from('presupuestos').update({ visto_at: new Date().toISOString() }).eq('id', id).is('visto_at', null);
    });
  }

  const { token_hash: _omitido, ...publico } = pr;
  return (
    <main className="min-h-screen bg-muted/30 px-4 py-10 md:py-16">
      <VistaPresupuesto
        pr={publico}
        urlPdf={`/presupuesto/${id}/pdf?t=${encodeURIComponent(t!)}`}
        accion={pr.estado === 'rechazado' ? null : <BotonAceptar id={id} token={t!} />}
      />
    </main>
  );
}
