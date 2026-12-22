'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { claveCorrecta, COOKIE_PANEL, crearSesion, DIAS_DE_SESION } from '@/lib/admin-auth';
import { ipDelPedido, tomarTurno } from '@/lib/freno';

/** Solo rutas del panel: un enlace no puede usar el ingreso para mandar a otro sitio. */
const destinoSeguro = (ir: unknown) =>
  typeof ir === 'string' && /^\/admin(\/[\w\-/]*)?(\?[\w\-=&%]*)?$/.test(ir) ? ir : '/admin';

export async function entrar(_previo: { error: string } | null, form: FormData): Promise<{ error: string }> {
  // 10 intentos cada 15 minutos por conexion.
  if (!(await tomarTurno(`panel:${await ipDelPedido()}`, 10, 900))) {
    return { error: 'Demasiados intentos. Espera 15 minutos y vuelve a probar.' };
  }
  const clave = form.get('clave');
  if (typeof clave !== 'string' || clave.length > 200 || !(await claveCorrecta(clave))) {
    return { error: 'La clave no es correcta.' };
  }
  (await cookies()).set(COOKIE_PANEL, await crearSesion(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    // En todo el sitio y no solo en /admin: asi el presupuesto publico sabe que
    // quien lo abre es Teo Labs y no lo cuenta como visita del cliente.
    path: '/',
    maxAge: DIAS_DE_SESION * 86_400,
  });
  redirect(destinoSeguro(form.get('ir')));
}

export async function salir() {
  (await cookies()).delete(COOKIE_PANEL);
  redirect('/admin/entrar');
}
