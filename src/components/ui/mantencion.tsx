import { Check } from 'lucide-react';
import { MANTENCION_INCLUYE, MANTENCION_NO_INCLUYE, PRECIOS, conIva, pesos } from '@/lib/precios';

/**
 * Que es la mantencion anual y que trae.
 *
 * Antes solo se nombraba con su precio, y se podia leer como otro plan de
 * pagina web, mas barato que los demas. Por eso parte diciendo que es y que se
 * paga aparte.
 */
export default function Mantencion({ className = '' }: { className?: string }) {
  return (
    <div className={`rounded-panel border border-border bg-card p-6 sm:p-8 md:p-10 ${className}`}>
      <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
        <div className="min-w-0">
          <h3 className="font-headline text-2xl font-bold tracking-tight md:text-3xl">Mantención anual</h3>
          <p className="mt-3 leading-relaxed text-muted-foreground">
            Es el cuidado de tu página o tienda después de publicada. Se paga una vez al año, aparte del desarrollo.
          </p>
          <p className="mt-6 font-headline text-4xl font-bold tracking-tight">
            {pesos(PRECIOS.mantencion)} <span className="whitespace-nowrap text-base font-semibold">+ IVA al año</span>
          </p>
          <p className="mt-1 text-sm text-muted-foreground">{conIva(PRECIOS.mantencion)} con IVA</p>
        </div>
        <div className="min-w-0">
          <ul>
            {MANTENCION_INCLUYE.map((i) => (
              <li key={i.titulo} className="flex gap-3 border-t border-border py-3.5">
                <Check className="mt-1 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                <span>
                  <span className="block font-bold">{i.titulo}</span>
                  <span className="block text-muted-foreground">{i.detalle}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="border-t border-border pt-3.5 text-sm text-muted-foreground">{MANTENCION_NO_INCLUYE}</p>
        </div>
      </div>
    </div>
  );
}
