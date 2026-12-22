import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import BrandMark from '@/components/ui/brand-mark';
import { isAdminRequest } from '@/lib/admin-guard';
import FormularioEntrar from './formulario';

export const metadata: Metadata = { title: 'Entrar al panel', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function PaginaEntrar({ searchParams }: { searchParams: Promise<{ ir?: string }> }) {
  if (await isAdminRequest()) redirect('/admin');
  const { ir } = await searchParams;
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#0B1026] px-4 py-10">
      <div className="mb-8 flex items-center gap-3 text-white">
        <BrandMark className="h-12 w-12" title="" />
        <div>
          <div className="font-wordmark tracking-wordmark text-2xl font-bold">Teo Labs</div>
          <div className="text-sm text-white/60">Panel interno</div>
        </div>
      </div>
      <div className="w-full max-w-sm overflow-hidden rounded-2xl bg-card shadow-2xl">
        <div className="h-1 bg-brand-gradient" />
        <div className="space-y-6 p-6 sm:p-8">
          <h1 className="font-headline text-2xl font-bold">Entrar</h1>
          <FormularioEntrar ir={typeof ir === 'string' ? ir : ''} />
        </div>
      </div>
      <Link href="/" className="mt-6 text-sm text-white/60 hover:text-white">
        Volver a teolabs.app
      </Link>
    </main>
  );
}
