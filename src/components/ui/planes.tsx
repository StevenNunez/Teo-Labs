import { ArrowRight, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import CotizarLink from '@/components/ui/cotizar-link';
import { conIva, pesos, type Plan } from '@/lib/precios';
import { cn } from '@/lib/utils';

/** Tarjetas de planes con precio. Los planes salen de lib/precios. */
export default function Planes({ planes, tipo, className }: { planes: Plan[]; tipo: 'web' | 'tienda'; className?: string }) {
  return (
    <div className={cn('grid gap-6', planes.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3', className)}>
      {planes.map((p) => (
        <div key={p.title} className="flex min-w-0 flex-col rounded-panel border border-border bg-card p-7">
          <h3 className="text-lg font-bold">{p.title}</h3>
          {p.para && <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{p.para}</p>}
          <p className="mt-5 font-headline text-4xl font-bold tracking-tight">
            {p.desde && <span className="block text-base font-semibold tracking-normal">Desde</span>}
            {pesos(p.precio)} <span className="text-base font-semibold">+ IVA</span>
          </p>
          <p className="mt-1 text-sm text-muted-foreground">{conIva(p.precio)} con IVA</p>
          <ul className="mb-6 mt-6">
            {p.features.map((f) => (
              <li key={f} className="flex gap-3 border-t border-border py-3 text-[15px]">
                <Check className="mt-1 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                {f}
              </li>
            ))}
          </ul>
          <Button asChild className="mt-auto h-12 rounded-2xl text-base font-bold">
            <CotizarLink tipo={tipo} plan={p.title}>
              Cotizar este plan <ArrowRight className="ml-2 h-4 w-4" />
            </CotizarLink>
          </Button>
        </div>
      ))}
    </div>
  );
}
