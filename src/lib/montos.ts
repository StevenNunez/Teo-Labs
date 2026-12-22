/**
 * Montos en pesos escritos por una persona: "850000", "850.000" y "$ 850.000"
 * son lo mismo. Lo que no se entiende devuelve `undefined`, para avisar en vez
 * de guardar otra cosa ("850.000" llego a guardarse como 850).
 */
export function leerMonto(valor: unknown): number | null | undefined {
  if (valor === null || valor === undefined) return null;
  const s = String(valor).replace(/[\s$\u00a0]/g, '');
  if (s === '') return null;
  if (!/^-?(\d+|\d{1,3}(\.\d{3})+)$/.test(s)) return undefined;
  const n = Number(s.replace(/\./g, ''));
  return Math.abs(n) <= 2_000_000_000 ? n : undefined;
}

/** Agrega los puntos de miles mientras se escribe. */
export function conPuntos(valor: string, negativo = false): string {
  const signo = negativo && valor.trim().startsWith('-') ? '-' : '';
  const digitos = valor.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
  return signo + digitos.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/** El numero de WhatsApp para wa.me. El formulario web guarda solo los 8 digitos. */
export function telefonoWhatsapp(valor: string | null | undefined): string {
  const d = (valor ?? '').replace(/\D/g, '');
  if (d.length === 8) return `569${d}`;
  if (d.length === 9 && d.startsWith('9')) return `56${d}`;
  return d;
}

export const enlaceWhatsapp = (telefono: string | null | undefined, texto: string) =>
  `https://wa.me/${telefonoWhatsapp(telefono)}?text=${encodeURIComponent(texto)}`;
