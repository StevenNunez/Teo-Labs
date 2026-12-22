import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import Header from '@/components/layout/header';
import Footer from '@/components/layout/footer';
import { listarCatalogo } from '@/lib/presupuestos-datos';
import ListaCatalogo from './lista';

export const metadata: Metadata = { title: 'Catálogo de funciones', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function PaginaCatalogo() {
  const r = await listarCatalogo();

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
        {r.ok ? (
          <ListaCatalogo funciones={r.funciones} />
        ) : (
          <p className="mt-6 rounded-2xl border border-red-200 bg-red-500/5 p-6 text-sm text-red-600">
            No se pudo leer el catálogo: {r.message}. Si dice que falta la tabla, hay que aplicar la migración del
            catálogo en Supabase.
          </p>
        )}
      </main>
      <Footer />
    </div>
  );
}
