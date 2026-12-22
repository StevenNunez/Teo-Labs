/**
 * Fechas en hora de Chile, para servidor y navegador.
 *
 * El servidor de Vercel corre en UTC: despues de las 21:00 (20:00 en invierno)
 * alla ya es manana. Todo "hoy" y toda fecha con hora pasa por aca.
 */

const DIA_CHILE = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Santiago' });

/** Hoy en Chile, como 'YYYY-MM-DD'. */
export const hoyEnChile = () => DIA_CHILE.format(new Date());

/** El dia en Chile de una fecha con hora; una fecha sola ('YYYY-MM-DD') queda igual. */
export const diaEnChile = (iso: string) => (iso.length <= 10 ? iso : DIA_CHILE.format(new Date(iso)));

/** '21-12-2026'. */
export const fechaCorta = (iso: string | null | undefined) =>
  iso ? diaEnChile(iso).split('-').reverse().join('-') : '—';

/** Dias de calendario entre dos fechas 'YYYY-MM-DD'. Negativo si `hasta` ya paso. */
export const diasEntre = (desde: string, hasta: string) =>
  Math.round((Date.parse(`${hasta}T00:00:00Z`) - Date.parse(`${desde}T00:00:00Z`)) / 86_400_000);

export const sumarDias = (dia: string, n: number) =>
  new Date(Date.parse(`${dia}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

/** 'hoy', 'mañana', 'en 12 días', 'hace 3 días'. */
export function cuandoEs(dia: string, hoy = hoyEnChile()) {
  const d = diasEntre(hoy, dia);
  if (d === 0) return 'hoy';
  if (d === 1) return 'mañana';
  if (d === -1) return 'ayer';
  return d > 0 ? `en ${d} días` : `hace ${-d} días`;
}
