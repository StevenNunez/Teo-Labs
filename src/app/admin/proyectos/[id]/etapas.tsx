'use client';

import { useState, useTransition } from 'react';
import { ArrowDown, ArrowUp, Check, Pencil, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Caja, inputCls } from '@/components/panel/ui';
import { useAvisoSinGuardar } from '@/components/panel/formularios';
import { avanceDeEtapas, ESTADO_ETAPA, type ProjectStep, type StepStatus } from '@/lib/admin-types';
import { cn } from '@/lib/utils';
import { guardarEtapas } from '../../actions';

type Etapa = { clave: string; name: string; description: string; status: StepStatus };

const SIGUIENTE: Record<StepStatus, StepStatus> = { pending: 'in_progress', in_progress: 'completed', completed: 'pending' };

/**
 * La ruta de trabajo que ve el cliente. Cambiar el estado se guarda al toque;
 * editar nombres, orden o cantidad va en un modo aparte, con su boton.
 */
export default function Etapas({ projectId, iniciales }: { projectId: string; iniciales: ProjectStep[] }) {
  const { toast } = useToast();
  const [pendiente, iniciar] = useTransition();
  const deBase = () =>
    iniciales.map((e) => ({ clave: e.id, name: e.name, description: e.description ?? '', status: e.status }));
  const [etapas, setEtapas] = useState<Etapa[]>(deBase);
  const [editando, setEditando] = useState(iniciales.length === 0);
  useAvisoSinGuardar(editando && JSON.stringify(etapas) !== JSON.stringify(deBase()));

  const guardar = (xs: Etapa[], aviso: string) => {
    const antes = etapas;
    setEtapas(xs);
    iniciar(async () => {
      const r = await guardarEtapas({ projectId, etapas: xs.map(({ clave: _c, ...e }) => e) });
      if (!r.ok) {
        // Vuelve a como estaba: dejarlo movido mentiria sobre lo guardado.
        setEtapas(antes);
        toast({ variant: 'destructive', title: 'No se guardó', description: r.message });
        return;
      }
      setEditando(false);
      toast({ title: aviso, description: `Avance: ${avanceDeEtapas(xs)}%. El cliente ya lo ve.` });
    });
  };

  const cambiar = (i: number, c: Partial<Etapa>) => setEtapas((xs) => xs.map((x, k) => (k === i ? { ...x, ...c } : x)));
  const mover = (i: number, d: number) =>
    setEtapas((xs) => {
      const ys = [...xs];
      [ys[i], ys[i + d]] = [ys[i + d], ys[i]];
      return ys;
    });

  const avance = avanceDeEtapas(etapas);
  return (
    <Caja
      titulo="Etapas"
      bajada={editando ? 'Cambia nombres, orden o agrega las que falten.' : 'Toca el estado para avanzar. El cliente lo ve al instante.'}
      accion={
        !editando && (
          <Button variant="ghost" className="rounded-xl" onClick={() => setEditando(true)}>
            <Pencil /> Editar
          </Button>
        )
      }
    >
      {!editando ? (
        <>
          <div className="mb-4 flex items-center gap-3">
            <Progress value={avance} className="h-2" aria-label="Avance según las etapas" />
            <span className="text-sm font-semibold tabular-nums">{avance}%</span>
          </div>
          <ol className="space-y-1">
            {etapas.map((e, i) => (
              <li key={e.clave} className="flex items-center gap-3">
                <span
                  className={cn(
                    'flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold',
                    e.status === 'completed' ? 'bg-green-600 text-white' : e.status === 'in_progress' ? 'bg-primary text-white' : 'bg-muted text-muted-foreground'
                  )}
                >
                  {e.status === 'completed' ? <Check className="h-4 w-4" /> : i + 1}
                </span>
                <span className={cn('min-w-0 flex-1 py-2 text-sm leading-snug', e.status === 'in_progress' && 'font-semibold')}>{e.name}</span>
                <button
                  type="button"
                  disabled={pendiente}
                  title={`Pasar a «${ESTADO_ETAPA[SIGUIENTE[e.status]]}»`}
                  onClick={() => guardar(etapas.map((x, k) => (k === i ? { ...x, status: SIGUIENTE[x.status] } : x)), `${e.name}: ${ESTADO_ETAPA[SIGUIENTE[e.status]].toLowerCase()}`)}
                  className={cn(
                    'h-10 w-24 shrink-0 rounded-xl border text-xs font-medium transition-colors disabled:opacity-60',
                    e.status === 'completed'
                      ? 'border-green-600/30 text-green-700 dark:text-green-400'
                      : e.status === 'in_progress'
                        ? 'border-primary/40 text-primary'
                        : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {ESTADO_ETAPA[e.status]}
                </button>
              </li>
            ))}
          </ol>
        </>
      ) : (
        <div className="space-y-3">
          {etapas.map((e, i) => (
            <div key={e.clave} className="space-y-2 rounded-2xl border p-3">
              <div className="flex gap-1">
                <Input
                  aria-label={`Nombre de la etapa ${i + 1}`}
                  className={cn(inputCls, 'font-medium')}
                  placeholder="Nombre de la etapa"
                  value={e.name}
                  onChange={(ev) => cambiar(i, { name: ev.target.value })}
                />
                <Button variant="ghost" size="icon" className="h-11 rounded-xl" aria-label="Subir" disabled={i === 0} onClick={() => mover(i, -1)}>
                  <ArrowUp />
                </Button>
                <Button variant="ghost" size="icon" className="h-11 rounded-xl" aria-label="Bajar" disabled={i === etapas.length - 1} onClick={() => mover(i, 1)}>
                  <ArrowDown />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-11 rounded-xl text-red-600"
                  aria-label="Quitar la etapa"
                  disabled={etapas.length === 1}
                  onClick={() => setEtapas((xs) => xs.filter((_, k) => k !== i))}
                >
                  <Trash2 />
                </Button>
              </div>
              <Textarea
                aria-label={`Descripción de la etapa ${i + 1}`}
                className="min-h-[60px] rounded-xl"
                placeholder="Qué se hace (lo ve el cliente)"
                value={e.description}
                onChange={(ev) => cambiar(i, { description: ev.target.value })}
              />
            </div>
          ))}
          <Button
            variant="outline"
            className="h-11 w-full rounded-xl border-dashed"
            onClick={() => setEtapas((xs) => [...xs, { clave: crypto.randomUUID(), name: '', description: '', status: 'pending' }])}
          >
            <Plus /> Agregar etapa
          </Button>
          <div className="flex justify-end gap-2 pt-1">
            {iniciales.length > 0 && (
              <Button
                variant="ghost"
                className="h-11 rounded-xl"
                disabled={pendiente}
                onClick={() => {
                  setEtapas(deBase());
                  setEditando(false);
                }}
              >
                Cancelar
              </Button>
            )}
            <Button className="h-11 rounded-xl" disabled={pendiente || !etapas.length} onClick={() => guardar(etapas, 'Etapas guardadas')}>
              {pendiente ? 'Guardando…' : 'Guardar etapas'}
            </Button>
          </div>
        </div>
      )}
    </Caja>
  );
}
