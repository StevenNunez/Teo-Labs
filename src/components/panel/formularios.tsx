'use client';

import { useEffect, useState } from 'react';
import { Button, type ButtonProps } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { conPuntos } from '@/lib/montos';
import { cn } from '@/lib/utils';
import { inputCls } from './ui';

/** Un monto en pesos: se escribe como sea y se ve siempre con sus puntos. */
export function MontoInput({
  valor,
  onCambio,
  negativo = false,
  className,
  ...resto
}: Omit<React.ComponentProps<typeof Input>, 'value' | 'onChange'> & {
  valor: string;
  onCambio: (v: string) => void;
  negativo?: boolean;
}) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-muted-foreground">$</span>
      <Input
        {...resto}
        // Con descuentos hace falta el signo menos, que el teclado numerico del iPhone no trae.
        inputMode={negativo ? 'text' : 'numeric'}
        value={conPuntos(valor, negativo)}
        onChange={(e) => onCambio(conPuntos(e.target.value, negativo))}
        className={cn(inputCls, 'pl-7 tabular-nums', className)}
      />
    </div>
  );
}

/** Avisa antes de perder lo escrito: al cerrar, recargar o irse por un enlace. */
export function useAvisoSinGuardar(hayCambios: boolean) {
  useEffect(() => {
    if (!hayCambios) return;
    const alCerrar = (e: BeforeUnloadEvent) => e.preventDefault();
    const alNavegar = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!a || a.target === '_blank' || e.ctrlKey || e.metaKey || a.origin !== location.origin) return;
      if (!window.confirm('Hay cambios sin guardar. ¿Salir y perderlos?')) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener('beforeunload', alCerrar);
    document.addEventListener('click', alNavegar, true);
    return () => {
      window.removeEventListener('beforeunload', alCerrar);
      document.removeEventListener('click', alNavegar, true);
    };
  }, [hayCambios]);
}

/** Lo que no se puede deshacer pide un segundo toque en el mismo boton. */
export function BotonConfirmar({
  pregunta,
  onConfirmar,
  children,
  className,
  ...resto
}: Omit<ButtonProps, 'onClick'> & { pregunta: string; onConfirmar: () => void }) {
  const [armado, setArmado] = useState(false);
  return (
    <Button
      {...resto}
      type="button"
      size={armado ? 'default' : resto.size}
      variant={armado ? 'destructive' : resto.variant}
      className={cn('rounded-xl', className, armado && 'text-white')}
      onBlur={() => setArmado(false)}
      onClick={() => {
        if (!armado) return setArmado(true);
        setArmado(false);
        onConfirmar();
      }}
    >
      {armado ? pregunta : children}
    </Button>
  );
}
