import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { TIPO_AVISO, type TipoAviso } from '@/lib/avisos-tipos';
import { fechaCorta } from '@/lib/fechas';
import { COLOR_ESTADO, ESTADO_PRESUPUESTO, numeroPresupuesto, pesos, type EstadoPresupuesto, type Totales } from '@/lib/presupuestos';
import type { AvisoEnviado } from '@/lib/admin-types';

/** Listas cortas que se repiten en las fichas de proyecto y de cliente. */

export function ListaPresupuestos({
  presupuestos,
}: {
  presupuestos: { id: string; numero: number; titulo: string; estado: EstadoPresupuesto; totales: Totales }[];
}) {
  return (
    <ul className="divide-y">
      {presupuestos.map((p) => (
        <li key={p.id}>
          <Link href={`/admin/presupuestos/${p.id}`} className="block px-4 py-3 text-sm hover:bg-muted/50 md:px-5">
            <span className="flex items-center justify-between gap-2">
              <span className="text-xs text-muted-foreground">{numeroPresupuesto(p.numero)}</span>
              <Badge className={COLOR_ESTADO[p.estado]}>{ESTADO_PRESUPUESTO[p.estado]}</Badge>
            </span>
            <span className="mt-1 flex items-baseline justify-between gap-3">
              <span className="font-medium leading-snug">{p.titulo}</span>
              <span className="shrink-0 font-semibold tabular-nums">{pesos(p.totales.aPagar)}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function ListaAvisos({ avisos }: { avisos: (AvisoEnviado & { client?: { name: string } | null })[] }) {
  if (!avisos.length) return <p className="p-4 text-sm text-muted-foreground md:px-5">Todavía no se le ha enviado ningún correo.</p>;
  return (
    <ul className="divide-y">
      {avisos.map((a) => (
        <li key={a.id} className="px-4 py-3 text-sm md:px-5">
          <span className="flex justify-between gap-3 text-xs text-muted-foreground">
            <span>
              {TIPO_AVISO[a.tipo as TipoAviso] ?? a.tipo}
              {a.automatico && a.tipo !== 'vencimiento' ? ' (automático)' : ''}
            </span>
            <span className="shrink-0 tabular-nums">{fechaCorta(a.created_at)}</span>
          </span>
          <span className="mt-0.5 block font-medium leading-snug">{a.asunto}</span>
          <span className="block break-all text-xs text-muted-foreground">
            {a.client?.name ? `${a.client.name} · ` : ''}
            {a.para}
          </span>
        </li>
      ))}
    </ul>
  );
}
