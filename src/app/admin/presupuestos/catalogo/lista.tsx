'use client';

import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { BookMarked, Pencil, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { agruparCatalogo, pesos, type FuncionCatalogo } from '@/lib/presupuestos';
import { eliminarFuncion } from '../actions';
import { DialogoFuncion, funcionVacia, type BorradorFuncion } from '../catalogo-ui';

export default function ListaCatalogo({ funciones }: { funciones: FuncionCatalogo[] }) {
  const router = useRouter();
  const { toast } = useToast();
  const [pendiente, iniciar] = useTransition();
  const [borrador, setBorrador] = useState<BorradorFuncion | null>(null);
  const [porQuitar, setPorQuitar] = useState<string | null>(null);

  const grupos = useMemo(() => agruparCatalogo(funciones), [funciones]);
  const categorias = grupos.map(([c]) => c);

  const quitar = (f: FuncionCatalogo) =>
    iniciar(async () => {
      const r = await eliminarFuncion(f.id);
      setPorQuitar(null);
      if (!r.ok) toast({ variant: 'destructive', title: 'Error', description: r.message });
      else {
        toast({ title: 'Quitada del catálogo', description: `${f.titulo}. Los presupuestos que ya la tienen no cambian.` });
        router.refresh();
      }
    });

  return (
    <div className="mt-3 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold font-headline tracking-tight">Catálogo de funciones</h1>
          <p className="text-muted-foreground mt-1 max-w-2xl">
            Todo lo que Teo Labs ofrece, con el detalle de lo que se hace y un valor sugerido. Al armar un presupuesto
            las agregas con un clic y ajustas el valor para ese cliente.
          </p>
        </div>
        <Button className="rounded-xl" onClick={() => setBorrador(funcionVacia(categorias[0]))}>
          <Plus className="h-4 w-4 mr-2" /> Nueva función
        </Button>
      </div>

      {grupos.length === 0 && (
        <div className="flex flex-col items-center gap-3 rounded-2xl border bg-background py-16 text-center px-6">
          <BookMarked className="h-10 w-10 text-muted-foreground/40" />
          <p className="font-bold">El catálogo está vacío</p>
          <p className="text-sm text-muted-foreground max-w-sm">
            Crea la primera función, o guarda un ítem desde cualquier presupuesto.
          </p>
        </div>
      )}

      {grupos.map(([categoria, fs]) => (
        <Card key={categoria} className="rounded-2xl border-border/50 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg font-headline">{categoria}</CardTitle>
            <span className="text-xs text-muted-foreground">
              {fs.length} función{fs.length === 1 ? '' : 'es'}
            </span>
          </CardHeader>
          <CardContent className="divide-y">
            {fs.map((f) => (
              <div key={f.id} className="flex flex-col gap-2 py-4 first:pt-0 last:pb-0 sm:flex-row sm:gap-6">
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="font-semibold">{f.titulo}</p>
                    <p className="shrink-0 font-bold sm:hidden">{pesos(f.monto)}</p>
                  </div>
                  {f.detalle && <p className="mt-1 text-sm text-muted-foreground leading-relaxed">{f.detalle}</p>}
                </div>
                <div className="flex shrink-0 items-start gap-1 sm:flex-col sm:items-end">
                  <p className="hidden font-bold sm:block">{pesos(f.monto)}</p>
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="rounded-xl"
                      title="Editar"
                      onClick={() =>
                        setBorrador({
                          id: f.id,
                          categoria: f.categoria,
                          titulo: f.titulo,
                          detalle: f.detalle ?? '',
                          monto: String(f.monto),
                        })
                      }
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    {porQuitar === f.id ? (
                      <Button
                        variant="destructive"
                        size="sm"
                        className="rounded-xl"
                        disabled={pendiente}
                        onClick={() => quitar(f)}
                        onBlur={() => setPorQuitar(null)}
                      >
                        ¿Quitar?
                      </Button>
                    ) : (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="rounded-xl text-red-500"
                        title="Quitar del catálogo"
                        onClick={() => setPorQuitar(f.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      ))}

      <DialogoFuncion borrador={borrador} categorias={categorias} onCerrar={() => setBorrador(null)} />
    </div>
  );
}
