/**
 * La sesion del panel interno (/admin), en un solo lugar.
 *
 * Se entra una vez con ADMIN_PASSWORD en /admin/entrar y queda una cookie
 * firmada, que dura 7 dias. La revisan dos capas:
 *   - src/middleware.ts, la puerta de /admin;
 *   - cada Server Action, pagina y archivo del panel (admin-guard.ts), porque
 *     una accion se puede llamar desde fuera de su pagina.
 *
 * La firma depende de la clave: si se cambia ADMIN_PASSWORD, todas las sesiones
 * abiertas se cierran. Sin imports de Node: el middleware corre en el runtime edge.
 */

export const COOKIE_PANEL = 'teolabs-panel';
export const DIAS_DE_SESION = 7;

const utf8 = new TextEncoder();
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');

async function firmar(texto: string, clave: string) {
  // La service_role como sal: quien consiga una cookie no puede probar claves
  // en su casa sin tener tambien ese secreto.
  const material = utf8.encode(`${clave}\n${process.env.SUPABASE_SERVICE_ROLE_KEY ?? ''}`);
  const k = await crypto.subtle.importKey('raw', material, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', k, utf8.encode(texto)));
}

/** Comparacion en tiempo constante: no filtra nada por cuanto tarda. */
function iguales(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export const panelConfigurado = () => Boolean(process.env.ADMIN_PASSWORD);

/** Compara la clave escrita. Se comparan las firmas, que miden siempre lo mismo. */
export async function claveCorrecta(escrita: string): Promise<boolean> {
  const clave = process.env.ADMIN_PASSWORD;
  if (!clave) return false;
  const [a, b] = await Promise.all([firmar(`clave:${escrita}`, clave), firmar(`clave:${clave}`, clave)]);
  return iguales(a, b);
}

export async function crearSesion(): Promise<string> {
  const clave = process.env.ADMIN_PASSWORD;
  if (!clave) throw new Error('Falta ADMIN_PASSWORD');
  const vence = String(Date.now() + DIAS_DE_SESION * 86_400_000);
  return `${vence}.${await firmar(`sesion:${vence}`, clave)}`;
}

/** Falla cerrado: sin clave configurada no hay sesion valida. */
export async function sesionValida(cookie: string | null | undefined): Promise<boolean> {
  const clave = process.env.ADMIN_PASSWORD;
  if (!clave || !cookie) return false;
  const [vence, firma] = cookie.split('.');
  if (!vence || !firma || !(Number(vence) > Date.now())) return false;
  return iguales(firma, await firmar(`sesion:${vence}`, clave));
}
