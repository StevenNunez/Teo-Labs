'use client';

import { useActionState, useState } from 'react';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { entrar } from './actions';

export default function FormularioEntrar({ ir }: { ir: string }) {
  const [estado, accion, pendiente] = useActionState(entrar, null);
  const [ver, setVer] = useState(false);
  return (
    <form action={accion} className="space-y-4">
      <input type="hidden" name="ir" value={ir} />
      {/* Para que el navegador guarde la clave con un nombre de usuario. */}
      <input type="text" name="usuario" autoComplete="username" value="Teo Labs" readOnly hidden />
      <div className="space-y-1.5">
        <label htmlFor="clave" className="text-sm font-medium">
          Clave
        </label>
        <div className="relative">
          <Input
            id="clave"
            name="clave"
            type={ver ? 'text' : 'password'}
            autoComplete="current-password"
            autoFocus
            required
            aria-invalid={Boolean(estado?.error)}
            aria-describedby={estado?.error ? 'error-clave' : undefined}
            className="h-12 rounded-xl pr-12 text-base"
          />
          <button
            type="button"
            onClick={() => setVer(!ver)}
            aria-label={ver ? 'Ocultar la clave' : 'Mostrar la clave'}
            className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-muted-foreground hover:text-foreground"
          >
            {ver ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        {estado?.error && (
          <p id="error-clave" role="alert" className="text-sm text-red-600 dark:text-red-400">
            {estado.error}
          </p>
        )}
      </div>
      <Button type="submit" size="lg" className="h-12 w-full rounded-xl text-base" disabled={pendiente}>
        {pendiente ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Entrar'}
      </Button>
    </form>
  );
}
