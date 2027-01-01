'use client';

import React from 'react';
import Link from 'next/link';
import { elegirCotizacion, type TipoCotizacion } from '@/lib/cotizacion';

/** Enlace al formulario que ademas le cuenta que se quiere cotizar. */
const CotizarLink = React.forwardRef<
  HTMLAnchorElement,
  Omit<React.ComponentProps<typeof Link>, 'href'> & { tipo: TipoCotizacion; plan?: string }
>(function CotizarLink({ tipo, plan, onClick, ...props }, ref) {
  return (
    <Link
      ref={ref}
      href="/#cotizar"
      {...props}
      onClick={(e) => {
        elegirCotizacion(tipo, plan);
        onClick?.(e);
      }}
    />
  );
});

export default CotizarLink;
