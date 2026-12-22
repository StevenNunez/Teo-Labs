'use client';

import { useEffect, useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Plus, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { CATEGORIAS_CATALOGO, agruparCatalogo, pesos, type FuncionCatalogo } from '@/lib/presupuestos';
import { guardarFuncion } from './actions';

/** Sin tildes ni mayusculas, para que "app ios" encuentre "App descargable para iOS". */
const normalizar = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

export type BorradorFuncion = {
  id: string | null;
  categoria: string;
  titulo: string;
  detalle: string;
  monto: string;
};

export const funcionVacia = (categoria = CATEGORIAS_CATALOGO[0]): BorradorFuncion => ({
  id: null,
  categoria,
  titulo: '',
  detalle: '',
  monto: '',
});

/** Crear o editar una funcion del catalogo. */
export function DialogoFuncion({
  borrador,
  categorias,
  onCerrar,
  onGuardada,
}: {
  borrador: BorradorFuncion | null;
  categorias: string[];
  onCerrar: () => void;
  onGuardada?: () => void;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [pendiente, iniciar] = useTransition();
  const [f, setF] = useState<BorradorFuncion>(borrador ?? funcionVacia());

  useEffect(() => {
    if (borrador) setF(borrador);
  }, [borrador]);

  const guardar = () =>
    iniciar(async () => {
      const r = await guardarFuncion({ ...f, monto: Number(f.monto) || 0 });
      if (!r.ok) {
        toast({ variant: 'destructive', title: 'No se guardó', description: r.message });
        return;
      }
      toast({ title: f.id ? 'Función actualizada' : 'Agregada al catálogo', description: f.titulo });
      router.refresh();
      onGuardada?.();
      onCerrar();
    });

  return (
    <Dialog open={borrador !== null} onOpenChange={(abierto) => !abierto && onCerrar()}>
      <DialogContent className="sm:max-w-lg rounded-2xl">
        <DialogHeader>
          <DialogTitle>{f.id ? 'Editar función del catálogo' : 'Nueva función en el catálogo'}</DialogTitle>
          <DialogDescription>
            Queda lista para agregarla a cualquier presupuesto con un clic. El valor es una sugerencia: en cada
            presupuesto lo puedes cambiar.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">Categoría</span>
            <Input
              className="rounded-xl"
              list="categorias-catalogo"
              value={f.categoria}
              onChange={(e) => setF({ ...f, categoria: e.target.value })}
            />
            <datalist id="categorias-catalogo">
              {categorias.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </label>
          <div className="grid gap-3 sm:grid-cols-[1fr_150px]">
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">Título</span>
              <Input
                className="rounded-xl"
                placeholder="Ej: App descargable para iOS y Android"
                value={f.titulo}
                onChange={(e) => setF({ ...f, titulo: e.target.value })}
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">Valor sugerido</span>
              <Input
                className="rounded-xl text-right font-bold"
                inputMode="numeric"
                placeholder="$ 0"
                value={f.monto}
                onChange={(e) => setF({ ...f, monto: e.target.value.replace(/[^\d]/g, '') })}
              />
            </label>
          </div>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">Qué incluye</span>
            <Textarea
              className="rounded-xl min-h-[150px] text-sm"
              placeholder="Lo que el cliente recibe, en concreto: qué ve, qué puede hacer y qué queda fuera."
              value={f.detalle}
              onChange={(e) => setF({ ...f, detalle: e.target.value })}
            />
          </label>
        </div>
        <DialogFooter>
          <Button variant="outline" className="rounded-xl" onClick={onCerrar}>
            Cancelar
          </Button>
          <Button className="rounded-xl" disabled={pendiente || f.titulo.trim().length < 2} onClick={guardar}>
            {pendiente ? 'Guardando…' : f.id ? 'Guardar cambios' : 'Guardar en catálogo'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Elegir una o varias funciones del catalogo para sumarlas al presupuesto. */
export function SelectorDeCatalogo({
  abierto,
  funciones,
  titulosUsados,
  onCerrar,
  onAgregar,
}: {
  abierto: boolean;
  funciones: FuncionCatalogo[];
  titulosUsados: string[];
  onCerrar: () => void;
  onAgregar: (elegidas: FuncionCatalogo[]) => void;
}) {
  const [busqueda, setBusqueda] = useState('');
  const [categoria, setCategoria] = useState<string | null>(null);
  const [elegidas, setElegidas] = useState<string[]>([]);

  useEffect(() => {
    if (abierto) {
      setBusqueda('');
      setCategoria(null);
      setElegidas([]);
    }
  }, [abierto]);

  const usados = useMemo(() => new Set(titulosUsados.map(normalizar)), [titulosUsados]);
  const grupos = useMemo(() => agruparCatalogo(funciones), [funciones]);
  const visibles = useMemo(() => {
    const q = normalizar(busqueda.trim());
    return grupos
      .filter(([c]) => !categoria || c === categoria)
      .map(([c, fs]) => [c, fs.filter((f) => !q || normalizar(`${f.titulo} ${f.detalle ?? ''}`).includes(q))] as const)
      .filter(([, fs]) => fs.length > 0);
  }, [grupos, busqueda, categoria]);

  const alternar = (id: string) =>
    setElegidas((xs) => (xs.includes(id) ? xs.filter((x) => x !== id) : [...xs, id]));
  const total = funciones.filter((f) => elegidas.includes(f.id)).reduce((t, f) => t + f.monto, 0);

  return (
    <Dialog open={abierto} onOpenChange={(a) => !a && onCerrar()}>
      <DialogContent className="sm:max-w-2xl rounded-2xl max-h-[88vh] flex flex-col gap-4">
        <DialogHeader>
          <DialogTitle>Agregar desde el catálogo</DialogTitle>
          <DialogDescription>
            Elige una o varias. Entran con su título, su detalle y el valor sugerido, y después las ajustas.
          </DialogDescription>
        </DialogHeader>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            autoFocus
            className="rounded-xl pl-9"
            placeholder="Buscar: PWA, app, Mercado Pago, reservas…"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[null, ...grupos.map(([c]) => c)].map((c) => (
            <button
              key={c ?? 'todas'}
              type="button"
              onClick={() => setCategoria(c)}
              className={cn(
                'rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                categoria === c ? 'border-primary bg-primary text-primary-foreground' : 'hover:bg-muted',
              )}
            >
              {c ?? 'Todas'}
            </button>
          ))}
        </div>

        <div className="-mx-1 flex-1 overflow-y-auto px-1 space-y-5 min-h-[200px]">
          {funciones.length === 0 && (
            <p className="py-10 text-center text-sm text-muted-foreground">
              El catálogo está vacío. Guarda ítems desde un presupuesto o créalos en la página del catálogo.
            </p>
          )}
          {funciones.length > 0 && visibles.length === 0 && (
            <p className="py-10 text-center text-sm text-muted-foreground">Nada coincide con «{busqueda}».</p>
          )}
          {visibles.map(([c, fs]) => (
            <div key={c} className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{c}</p>
              {fs.map((f) => {
                const sel = elegidas.includes(f.id);
                const ya = usados.has(normalizar(f.titulo));
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => alternar(f.id)}
                    className={cn(
                      'w-full rounded-2xl border p-3 text-left transition-colors',
                      sel ? 'border-primary bg-primary/5 ring-1 ring-primary' : 'hover:bg-muted/60',
                    )}
                  >
                    <div className="flex items-start gap-3">
                      <span
                        className={cn(
                          'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border',
                          sel && 'border-primary bg-primary text-primary-foreground',
                        )}
                      >
                        {sel && <Check className="h-3.5 w-3.5" />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-3">
                          <span className="font-semibold">
                            {f.titulo}
                            {ya && (
                              <span className="ml-2 rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                                ya está en este presupuesto
                              </span>
                            )}
                          </span>
                          <span className="shrink-0 font-bold">{pesos(f.monto)}</span>
                        </div>
                        {f.detalle && <p className="mt-1 text-xs text-muted-foreground line-clamp-2">{f.detalle}</p>}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        <DialogFooter className="items-center gap-2 sm:justify-between">
          <span className="text-sm text-muted-foreground">
            {elegidas.length ? `${elegidas.length} elegida${elegidas.length > 1 ? 's' : ''} · ${pesos(total)}` : ''}
          </span>
          <div className="flex gap-2">
            <Button variant="outline" className="rounded-xl" onClick={onCerrar}>
              Cancelar
            </Button>
            <Button
              className="rounded-xl"
              disabled={elegidas.length === 0}
              onClick={() => {
                // En el orden del catalogo, no en el orden en que se marcaron.
                onAgregar(grupos.flatMap(([, fs]) => fs).filter((f) => elegidas.includes(f.id)));
                onCerrar();
              }}
            >
              <Plus className="h-4 w-4 mr-2" /> Agregar{elegidas.length > 1 ? ` ${elegidas.length}` : ''}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
