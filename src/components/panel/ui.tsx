import Link from 'next/link';
import { ArrowLeft, Database, TriangleAlert } from 'lucide-react';
import { cn } from '@/lib/utils';

/** Piezas comunes de las pantallas del panel: mismas medidas en todas. */

export const selectCls =
  'flex h-11 w-full rounded-xl border border-input bg-background px-3 text-base ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60 md:text-sm';
export const inputCls = 'h-11 rounded-xl';

export function Encabezado({
  titulo,
  bajada,
  volver,
  children,
}: {
  titulo: React.ReactNode;
  bajada?: React.ReactNode;
  volver?: { href: string; texto: string };
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-6">
      {volver && (
        <Link
          href={volver.href}
          className="mb-1 inline-flex h-10 items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> {volver.texto}
        </Link>
      )}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <h1 className="font-headline text-2xl font-bold md:text-3xl">{titulo}</h1>
          {bajada && <div className="mt-1 text-sm text-muted-foreground md:text-base">{bajada}</div>}
        </div>
        {children && <div className="flex flex-wrap gap-2 md:shrink-0">{children}</div>}
      </div>
    </div>
  );
}

export function Caja({
  titulo,
  bajada,
  accion,
  className,
  sinMargen,
  children,
}: {
  titulo?: React.ReactNode;
  bajada?: React.ReactNode;
  accion?: React.ReactNode;
  className?: string;
  /** Para listas y tablas que llegan de borde a borde. */
  sinMargen?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className={cn('overflow-hidden rounded-2xl border bg-card', className)}>
      {titulo && (
        <div className="flex items-center justify-between gap-3 border-b px-4 py-3.5 md:px-5">
          <div className="min-w-0">
            <h2 className="font-headline text-base font-semibold">{titulo}</h2>
            {bajada && <p className="mt-0.5 text-sm text-muted-foreground">{bajada}</p>}
          </div>
          {accion}
        </div>
      )}
      <div className={sinMargen ? undefined : 'p-4 md:p-5'}>{children}</div>
    </div>
  );
}

export function Campo({
  etiqueta,
  ayuda,
  className,
  children,
}: {
  etiqueta: string;
  ayuda?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <label className={cn('block space-y-1.5', className)}>
      <span className="text-sm font-medium">{etiqueta}</span>
      {children}
      {ayuda && <span className="block text-xs text-muted-foreground">{ayuda}</span>}
    </label>
  );
}

export function Vacio({
  icono: Icono,
  titulo,
  children,
}: {
  icono: React.ComponentType<{ className?: string }>;
  titulo: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
      <Icono className="h-9 w-9 text-muted-foreground/40" />
      <p className="font-semibold">{titulo}</p>
      {children && <div className="max-w-sm space-y-4 text-sm text-muted-foreground">{children}</div>}
    </div>
  );
}

/** La base no respondio o le falta una migracion. Distinto de "no hay nada". */
export function NoSePudoLeer({ falta, message }: { falta: boolean; message: string }) {
  return (
    <Caja>
      <div className="flex gap-4">
        {falta ? <Database className="h-6 w-6 shrink-0 text-primary" /> : <TriangleAlert className="h-6 w-6 shrink-0 text-amber-600" />}
        <div className="min-w-0 space-y-2 text-sm">
          <p className="text-base font-semibold">{falta ? 'Falta actualizar la base de datos' : 'No se pudo leer la base de datos'}</p>
          <p className="text-muted-foreground">
            {falta
              ? 'El panel es más nuevo que la base. Aplica en Supabase, desde el SQL Editor, la última migración del panel y recarga esta página. Tus datos siguen intactos.'
              : 'Tus datos no cambiaron. Recarga en un momento; si sigue igual, revisa que el proyecto de Supabase esté activo.'}
          </p>
          <p className="break-words rounded-xl bg-muted p-3 font-mono text-xs">{message}</p>
        </div>
      </div>
    </Caja>
  );
}
