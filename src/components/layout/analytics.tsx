'use client';

import { useEffect, useState } from 'react';
import Script from 'next/script';
import { usePathname } from 'next/navigation';

/**
 * Google Analytics 4, con consentimiento.
 *
 * El sitio no tenia ninguna medicion: no habia forma de saber cuanta gente
 * llega al formulario ni en que paso lo abandona, asi que cualquier mejora de
 * conversion era a ciegas.
 *
 * Dos decisiones deliberadas:
 *
 * 1. Se activa solo si existe NEXT_PUBLIC_GA_ID. Sin la variable no se carga
 *    absolutamente nada, ni un byte: el sitio funciona igual.
 * 2. Se carga solo despues de que el visitante acepta las cookies. Ya hay un
 *    banner pidiendo permiso; cargar GA antes de la respuesta haria que ese
 *    banner fuera decorativo.
 */

const GA_ID = process.env.NEXT_PUBLIC_GA_ID;

/**
 * Paginas privadas: aca no se mide ni se pide permiso. El enlace del
 * presupuesto lleva su llave en la direccion, y Analytics la guardaria entera.
 */
export const esPaginaPrivada = (ruta: string | null) => /^\/(admin|presupuesto|seguimiento)(\/|$)/.test(ruta ?? '');

export const CONSENT_KEY = 'cookie-consent';
export const CONSENT_EVENT = 'teolabs:cookie-consent';

/** Evento de negocio. No hace nada si GA no esta cargado. */
export function track(name: string, params?: Record<string, unknown>) {
  if (typeof window === 'undefined') return;
  const gtag = (window as unknown as { gtag?: (...args: unknown[]) => void }).gtag;
  gtag?.('event', name, params ?? {});
}

export default function Analytics() {
  const [granted, setGranted] = useState(false);
  const privada = esPaginaPrivada(usePathname());

  useEffect(() => {
    const read = () => {
      try {
        setGranted(localStorage.getItem(CONSENT_KEY) === 'true');
      } catch {
        setGranted(false);
      }
    };

    read();
    window.addEventListener(CONSENT_EVENT, read);
    return () => window.removeEventListener(CONSENT_EVENT, read);
  }, []);

  if (!GA_ID || !granted || privada) return null;

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
        strategy="afterInteractive"
      />
      <Script id="ga4-init" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          window.gtag = gtag;
          gtag('js', new Date());
          gtag('config', '${GA_ID}', { anonymize_ip: true });
        `}
      </Script>
    </>
  );
}
