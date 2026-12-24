'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * Monta lo de adentro recien cuando el visitante se acerca.
 *
 * Los tres dibujos en WebGL de la portada (la red de Agentes, el nombre liquido
 * y el humo del pie) se preparaban todos al cargar, aunque estan a varias
 * pantallas: en un celular eso trababa la pagina justo al abrirla.
 */
export default function AlAcercarse({
  children,
  className,
  margen = '600px',
}: {
  children: React.ReactNode;
  /** Reserva el espacio mientras no llega. */
  className?: string;
  margen?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [cerca, setCerca] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || cerca) return;
    const observador = new IntersectionObserver(([e]) => e.isIntersecting && setCerca(true), { rootMargin: margen });
    observador.observe(el);
    return () => observador.disconnect();
  }, [cerca, margen]);

  return (
    <div ref={ref} className={className}>
      {cerca && children}
    </div>
  );
}
