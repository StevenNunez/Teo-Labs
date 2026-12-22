'use client';

import { useState } from 'react';
import Link from 'next/link';
import { FolderKanban } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Caja, Vacio } from '@/components/panel/ui';
import { coincide, Filtro } from '@/components/panel/filtro';
import { cuandoEs, diasEntre, fechaCorta, hoyEnChile } from '@/lib/fechas';
import { pesos } from '@/lib/presupuestos';
import {
  ESTILO_PROYECTO,
  PAYMENT_STATUS_LABELS,
  PROJECT_STATUS_LABELS,
  saldoDe,
  type ProjectStatus,
  type ProjectWithClient,
} from '@/lib/admin-types';
import { cn } from '@/lib/utils';

const COLUMNAS = 'lg:grid lg:grid-cols-[minmax(0,2.2fr)_120px_minmax(0,1.3fr)_minmax(0,1.1fr)_minmax(0,1fr)] lg:items-center lg:gap-5';

function Pago({ p }: { p: ProjectWithClient }) {
  const saldo = saldoDe(p);
  if (p.amount_clp === null) return <span className="text-muted-foreground">Sin valor</span>;
  if (p.amount_clp === 0) return <span className="text-muted-foreground">Sin costo</span>;
  return (
    <span className="tabular-nums">
      <span className={cn('font-medium', saldo === 0 ? 'text-green-700 dark:text-green-400' : saldo ? 'text-foreground' : 'text-amber-700 dark:text-amber-400')}>
        {saldo === 0 ? 'Pagado' : saldo ? `Debe ${pesos(saldo)}` : `${PAYMENT_STATUS_LABELS[p.payment]} sin registrar`}
      </span>
      <span className="block text-xs text-muted-foreground">de {pesos(p.amount_clp)}</span>
    </span>
  );
}

function Mantencion({ p }: { p: ProjectWithClient }) {
  if (!p.maintenance_until) return <span className="text-muted-foreground">Sin fecha</span>;
  const dias = diasEntre(hoyEnChile(), p.maintenance_until);
  return (
    <span className="tabular-nums">
      <span className={cn('font-medium', dias < 0 ? 'text-red-600 dark:text-red-400' : dias <= 30 && 'text-amber-700 dark:text-amber-400')}>
        {fechaCorta(p.maintenance_until)}
      </span>
      {dias <= 30 && (
        <span className="block text-xs text-muted-foreground">
          {dias < 0 ? 'Venció' : 'Vence'} {cuandoEs(p.maintenance_until)}
        </span>
      )}
    </span>
  );
}

export default function ListaProyectos({ proyectos }: { proyectos: ProjectWithClient[] }) {
  const [busqueda, setBusqueda] = useState('');
  const [estado, setEstado] = useState<ProjectStatus | 'todos'>('todos');

  if (!proyectos.length) {
    return (
      <Caja>
        <Vacio icono={FolderKanban} titulo="Todavía no hay proyectos">
          Crea el primero y el cliente podrá seguir su avance desde un enlace privado.
        </Vacio>
      </Caja>
    );
  }

  const cuantos = (e: ProjectStatus) => proyectos.filter((p) => p.status === e).length;
  const visibles = proyectos.filter(
    (p) => (estado === 'todos' || p.status === estado) && coincide(busqueda, p.name, p.type, p.client?.name, p.client?.contact_name)
  );

  return (
    <>
      <Filtro
        busqueda={busqueda}
        onBusqueda={setBusqueda}
        placeholder="Buscar proyecto o cliente"
        elegida={estado}
        onElegir={setEstado}
        opciones={[
          { valor: 'todos' as const, texto: 'Todos', cuantos: proyectos.length },
          ...(Object.keys(PROJECT_STATUS_LABELS) as ProjectStatus[])
            .filter(cuantos)
            .map((e) => ({ valor: e, texto: PROJECT_STATUS_LABELS[e], cuantos: cuantos(e) })),
        ]}
      />
      <Caja sinMargen>
        <div className={cn('hidden border-b px-5 py-3 text-xs font-medium text-muted-foreground', COLUMNAS)}>
          <span>Proyecto</span>
          <span>Estado</span>
          <span>Avance</span>
          <span>Pago</span>
          <span>Mantención</span>
        </div>
        {visibles.length === 0 && <p className="p-6 text-center text-sm text-muted-foreground">Ningún proyecto calza con la búsqueda.</p>}
        <ul className="divide-y">
          {visibles.map((p) => (
            <li key={p.id}>
              <Link href={`/admin/proyectos/${p.id}`} className={cn('block px-4 py-4 transition-colors hover:bg-muted/50 lg:px-5', COLUMNAS)}>
                <div className="flex items-start justify-between gap-3 lg:contents">
                  <div className="min-w-0">
                    <div className="font-semibold leading-snug">{p.name}</div>
                    <div className="mt-0.5 truncate text-sm text-muted-foreground">
                      {p.client?.name ?? 'Sin cliente'} · {p.type}
                    </div>
                  </div>
                  <div className="shrink-0">
                    <Badge className={ESTILO_PROYECTO[p.status]}>{PROJECT_STATUS_LABELS[p.status]}</Badge>
                  </div>
                </div>
                <div className="mt-3 lg:mt-0">
                  <div className="mb-1.5 flex justify-between gap-2 text-xs">
                    <span className="truncate text-muted-foreground">{p.current_step ?? 'Sin etapa'}</span>
                    <span className="font-semibold tabular-nums">{p.progress}%</span>
                  </div>
                  <Progress value={p.progress} className="h-1.5" aria-label="Avance" />
                </div>
                <div className="mt-3 grid grid-cols-2 gap-3 text-sm lg:mt-0 lg:contents">
                  <div>
                    <div className="mb-0.5 text-xs text-muted-foreground lg:hidden">Pago</div>
                    <Pago p={p} />
                  </div>
                  <div>
                    <div className="mb-0.5 text-xs text-muted-foreground lg:hidden">Mantención</div>
                    <Mantencion p={p} />
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </Caja>
    </>
  );
}
