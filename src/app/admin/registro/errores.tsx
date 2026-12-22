'use client';

import { useTransition } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Caja } from '@/components/panel/ui';
import { fechaCorta } from '@/lib/fechas';
import type { ErrorRegistrado } from '@/lib/admin-types';
import { cn } from '@/lib/utils';
import { marcarError } from '../actions';

export default function ListaErrores({ errores }: { errores: ErrorRegistrado[] }) {
  const { toast } = useToast();
  const [pendiente, iniciar] = useTransition();
  return (
    <Caja
      titulo={<span id="errores" className="scroll-mt-24">Errores del sitio</span>}
      bajada="Si uno resuelto vuelve a pasar, se abre solo y te llega un correo."
      sinMargen
    >
      {!errores.length ? (
        <p className="flex items-center gap-2 p-4 text-sm text-muted-foreground md:px-5">
          <CheckCircle2 className="h-4 w-4 text-green-600" /> No hay errores registrados.
        </p>
      ) : (
        <ul className="divide-y">
          {errores.map((e) => (
            <li key={e.huella} className={cn('px-4 py-3 text-sm md:px-5', e.resuelto && 'text-muted-foreground')}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="break-words font-medium leading-snug">{e.mensaje}</p>
                  <p className="mt-1 break-words text-xs text-muted-foreground">
                    {e.donde} · {e.veces} {e.veces === 1 ? 'vez' : 'veces'} · última {fechaCorta(e.ultima_vez)}
                  </p>
                </div>
                <Button
                  variant="outline"
                  className="shrink-0 rounded-xl"
                  disabled={pendiente}
                  onClick={() =>
                    iniciar(async () => {
                      const r = await marcarError({ huella: e.huella, resuelto: !e.resuelto });
                      if (!r.ok) toast({ variant: 'destructive', title: 'No se guardó', description: r.message });
                    })
                  }
                >
                  {e.resuelto ? 'Reabrir' : 'Resuelto'}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Caja>
  );
}
