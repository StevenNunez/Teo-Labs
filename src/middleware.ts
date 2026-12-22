import { NextResponse, type NextRequest } from 'next/server';
import { COOKIE_PANEL, panelConfigurado, sesionValida } from '@/lib/admin-auth';

/**
 * La puerta del panel interno. Sin sesion, manda a /admin/entrar.
 *
 * Falla cerrado a proposito: si ADMIN_PASSWORD no esta configurada el panel no
 * se sirve. Para datos de clientes es preferible quedarse afuera por un error
 * de configuracion que quedar expuesto por olvido.
 */
export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const sinIndexar = (r: NextResponse) => {
    r.headers.set('X-Robots-Tag', 'noindex, nofollow');
    return r;
  };

  if (!panelConfigurado()) {
    return sinIndexar(
      new NextResponse('Panel deshabilitado: falta configurar la variable de entorno ADMIN_PASSWORD.', {
        status: 503,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      })
    );
  }

  const dentro = await sesionValida(request.cookies.get(COOKIE_PANEL)?.value);
  const enLaPuerta = pathname === '/admin/entrar';

  // Las acciones (POST) pasan solo en la puerta; las demas se verifican solas
  // y responden "tu sesion se cerro" en vez de una redireccion a medias.
  if (dentro || enLaPuerta || (request.method === 'POST' && request.headers.has('next-action'))) {
    return sinIndexar(NextResponse.next());
  }

  const destino = new URL('/admin/entrar', request.url);
  if (pathname !== '/admin') destino.searchParams.set('ir', pathname + search);
  return sinIndexar(NextResponse.redirect(destino));
}

export const config = {
  matcher: ['/admin/:path*'],
};
