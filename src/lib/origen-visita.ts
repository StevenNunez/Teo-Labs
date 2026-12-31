/**
 * De que red llego la visita, para saber cual trae clientes.
 *
 * Se guarda solo el nombre de la red ("Instagram"), en la sesion del navegador,
 * y solo sale de ahi si la persona envia el formulario. El enlace de cada red
 * lleva `?utm_source=`, porque las apps de Instagram y Facebook muchas veces no
 * dicen de donde viene la visita.
 */
const CLAVE = 'teolabs-origen';

const FUENTES: [RegExp, string][] = [
  [/^(instagram|ig)$|(^|\.)instagram\.com$/, 'Instagram'],
  [/^(facebook|fb)$|(^|\.)(facebook\.com|fb\.me)$/, 'Facebook'],
  [/^linkedin$|(^|\.)(linkedin\.com|lnkd\.in)$/, 'LinkedIn'],
  [/^tiktok$|(^|\.)tiktok\.com$/, 'TikTok'],
  [/^whatsapp$|(^|\.)whatsapp\.com$/, 'WhatsApp'],
  [/^google-maps$/, 'Ficha de Google'],
  [/^google$|(^|\.)google\.(com|cl)$/, 'Google'],
];

/** Lo que no esta en la lista no se guarda: el valor lo escribe cualquiera en la URL. */
export function reconocerOrigen(busqueda: string, referencia: string): string | null {
  const nombre = (v: string) => FUENTES.find(([r]) => r.test(v.toLowerCase()))?.[1] ?? null;
  const utm = new URLSearchParams(busqueda).get('utm_source');
  if (utm) return nombre(utm);
  try {
    return nombre(new URL(referencia).hostname);
  } catch {
    return null;
  }
}

export function anotarOrigen() {
  try {
    const origen = reconocerOrigen(window.location.search, document.referrer);
    if (origen) sessionStorage.setItem(CLAVE, origen);
  } catch {
    // Navegador sin almacenamiento: la solicitud llega igual, sin origen.
  }
}

export function leerOrigen(): string | undefined {
  try {
    return sessionStorage.getItem(CLAVE) ?? undefined;
  } catch {
    return undefined;
  }
}
