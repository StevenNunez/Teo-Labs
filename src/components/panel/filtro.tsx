'use client';

import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

/** Sin tildes ni mayusculas: "ampliacion" encuentra "Ampliación". */
export const normalizar = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

export const coincide = (busqueda: string, ...campos: (string | null | undefined)[]) => {
  const texto = normalizar(campos.filter(Boolean).join(' '));
  return normalizar(busqueda)
    .split(/\s+/)
    .every((palabra) => texto.includes(palabra));
};

export function Filtro<T extends string>({
  busqueda,
  onBusqueda,
  placeholder,
  opciones,
  elegida,
  onElegir,
}: {
  busqueda: string;
  onBusqueda: (v: string) => void;
  placeholder: string;
  opciones?: { valor: T; texto: string; cuantos: number }[];
  elegida?: T;
  onElegir?: (v: T) => void;
}) {
  return (
    <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center">
      <div className="relative md:w-72">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          aria-label={placeholder}
          placeholder={placeholder}
          className="h-11 rounded-xl bg-card pl-10"
          value={busqueda}
          onChange={(e) => onBusqueda(e.target.value)}
        />
      </div>
      {opciones && (
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0 md:pb-0">
          {opciones.map((o) => (
            <button
              key={o.valor}
              type="button"
              aria-pressed={elegida === o.valor}
              onClick={() => onElegir?.(o.valor)}
              className={cn(
                'h-10 shrink-0 rounded-full border px-4 text-sm font-medium transition-colors',
                elegida === o.valor ? 'border-primary bg-primary text-white' : 'bg-card text-muted-foreground hover:text-foreground'
              )}
            >
              {o.texto} <span className="tabular-nums opacity-70">{o.cuantos}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
