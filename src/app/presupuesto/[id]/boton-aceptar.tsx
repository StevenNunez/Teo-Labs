'use client';

import { useState, useTransition } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { aceptarPresupuesto } from './actions';

export default function BotonAceptar({ id, token, version }: { id: string; token: string; version: string }) {
  const [pendiente, iniciar] = useTransition();
  const [confirmar, setConfirmar] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!confirmar) {
    return (
      <Button size="lg" className="rounded-xl" onClick={() => setConfirmar(true)}>
        <CheckCircle2 className="h-5 w-5 mr-2" /> Aceptar presupuesto
      </Button>
    );
  }
  return (
    <div className="flex flex-col items-end gap-2">
      <p className="text-sm text-muted-foreground text-right max-w-xs">
        Al aceptar, le avisamos a Teo Labs para coordinar el primer pago y seguir con el trabajo.
      </p>
      <div className="flex gap-2">
        <Button variant="outline" className="rounded-xl" onClick={() => setConfirmar(false)} disabled={pendiente}>
          Volver
        </Button>
        <Button
          className="rounded-xl"
          disabled={pendiente}
          onClick={() =>
            iniciar(async () => {
              setError(null);
              const r = await aceptarPresupuesto({ id, token, version });
              if (!r.ok) setError(r.message);
            })
          }
        >
          {pendiente ? 'Confirmando…' : 'Sí, lo acepto'}
        </Button>
      </div>
      {error && <p role="alert" className="max-w-xs text-right text-sm text-red-600 dark:text-red-400">{error}</p>}
    </div>
  );
}
