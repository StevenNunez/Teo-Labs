import 'server-only';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { COOKIE_PANEL, sesionValida } from '@/lib/admin-auth';

/**
 * Segunda llave del panel: cada Server Action y cada pagina la revisa antes de
 * tocar la base, aunque el middleware ya lo haya hecho.
 */
export async function isAdminRequest(): Promise<boolean> {
  return sesionValida((await cookies()).get(COOKIE_PANEL)?.value);
}

/** Para paginas: sin sesion, a la pantalla de ingreso. */
export async function exigirSesion(): Promise<void> {
  if (!(await isAdminRequest())) redirect('/admin/entrar');
}

export const NO_AUTORIZADO = 'Tu sesión se cerró. Vuelve a entrar al panel.';
