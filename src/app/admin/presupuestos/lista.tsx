'use client';

import { useState } from 'react';
import Link from 'next/link';
import { FileText } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Caja, Vacio } from '@/components/panel/ui';
import { coincide, Filtro } from '@/components/panel/filtro';
import { cuandoEs, diaEnChile } from '@/lib/fechas';
import {
  COLOR_ESTADO,
  ESTADO_PRESUPUESTO,
  estaVencido,
  numeroPresupuesto,
  pesos,
  type EstadoPresupuesto,
  type Presupuesto,
  type Totales,
} from '@/lib/presupuestos';
import { cn } from '@/lib/utils';

type Fila = Presupuesto & { cliente: string | null; proyecto: string | null; totales: Totales };

/** Lo ultimo que paso con el presupuesto, en una frase. */
function situacion(p: Fila): { texto: string; alerta?: boolean } {
  const hace = (iso: string) => cuandoEs(diaEnChile(iso));
  if (p.estado === 'aceptado') return { texto: p.aceptado_at ? `Aceptado ${hace(p.aceptado_at)}` : 'Aceptado' };
  if (p.estado === 'rechazado') return { texto: 'No siguió adelante' };
  if (p.estado === 'enviado') {
    if (estaVencido(p)) return { texto: `Venció ${cuandoEs(p.valido_hasta!)}`, alerta: true };
    if (p.visto_at) return { texto: `Lo abrió ${hace(p.visto_at)}` };
    return { texto: p.enviado_at ? `Enviado ${hace(p.enviado_at)}, sin abrir` : 'Sin abrir' };
  }
  return { texto: `Editado ${hace(p.updated_at)}` };
}

export default function ListaDePresupuestos({ presupuestos }: { presupuestos: Fila[] }) {
  const [busqueda, setBusqueda] = useState('');
  const [estado, setEstado] = useState<EstadoPresupuesto | 'todos'>('todos');

  if (!presupuestos.length) {
    return (
      <Caja>
        <Vacio icono={FileText} titulo="Todavía no hay presupuestos">
          Lo armas por ítems, descargas el PDF y se lo envías al cliente con un enlace para aceptarlo.
        </Vacio>
      </Caja>
    );
  }
  const cuantos = (e: EstadoPresupuesto) => presupuestos.filter((p) => p.estado === e).length;
  const visibles = presupuestos.filter(
    (p) => (estado === 'todos' || p.estado === estado) && coincide(busqueda, numeroPresupuesto(p.numero), p.titulo, p.cliente, p.proyecto)
  );
  return (
    <>
      <Filtro
        busqueda={busqueda}
        onBusqueda={setBusqueda}
        placeholder="Buscar presupuesto"
        elegida={estado}
        onElegir={setEstado}
        opciones={[
          { valor: 'todos' as const, texto: 'Todos', cuantos: presupuestos.length },
          ...(Object.keys(ESTADO_PRESUPUESTO) as EstadoPresupuesto[]).filter(cuantos).map((e) => ({ valor: e, texto: ESTADO_PRESUPUESTO[e], cuantos: cuantos(e) })),
        ]}
      />
      <Caja sinMargen>
        {visibles.length === 0 && <p className="p-6 text-center text-sm text-muted-foreground">Ningún presupuesto calza con la búsqueda.</p>}
        <ul className="divide-y">
          {visibles.map((p) => {
            const s = situacion(p);
            return (
              <li key={p.id}>
                <Link
                  href={`/admin/presupuestos/${p.id}`}
                  className="block px-4 py-4 hover:bg-muted/50 md:grid md:grid-cols-[minmax(0,1fr)_190px_150px] md:items-center md:gap-5 md:px-5"
                >
                  <span className="block min-w-0">
                    <span className="block text-xs text-muted-foreground">
                      {numeroPresupuesto(p.numero)} · {p.cliente ?? 'Sin cliente'}
                    </span>
                    <span className="mt-0.5 block font-semibold leading-snug">{p.titulo}</span>
                  </span>
                  <span className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 md:mt-0 md:block">
                    <Badge className={COLOR_ESTADO[p.estado]}>{ESTADO_PRESUPUESTO[p.estado]}</Badge>
                    <span className={cn('text-xs text-muted-foreground md:mt-1 md:block', s.alerta && 'font-medium text-red-600 dark:text-red-400')}>{s.texto}</span>
                  </span>
                  <span className="mt-2 flex items-baseline justify-between gap-2 md:mt-0 md:block md:text-right">
                    <span className="block text-lg font-bold tabular-nums">{pesos(p.totales.aPagar)}</span>
                    {p.totales.pagado !== 0 && (
                      <span className="block text-xs text-muted-foreground">saldo de {pesos(p.totales.total + p.totales.iva)}</span>
                    )}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </Caja>
    </>
  );
}
