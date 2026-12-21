import { NextResponse } from 'next/server';
import { timingSafeEqual } from 'node:crypto';
import { revisarVencimientos } from '@/lib/avisos';
import { anotarError } from '@/lib/errores-servidor';

/**
 * Tarea diaria de avisos de vencimiento. La llama Vercel Schedules (ver
 * vercel.json) a las 9:00 de Chile.
 *
 * Es una ruta publica, asi que exige `Authorization: Bearer <CRON_SECRET>`.
 * Solo manda correos desde produccion: en local o en preview responde lo que
 * HABRIA enviado, sin escribirle a ningun cliente.
 */

export const dynamic = 'force-dynamic';

function autorizado(req: Request) {
  const secreto = process.env.CRON_SECRET?.trim();
  if (!secreto) return false;
  const a = Buffer.from(req.headers.get('authorization') ?? '');
  const b = Buffer.from(`Bearer ${secreto}`);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function GET(req: Request) {
  if (!autorizado(req)) return new NextResponse('No autorizado', { status: 401 });
  const enviar = process.env.VERCEL_ENV === 'production';
  try {
    const r = await revisarVencimientos({ enviar });
    return NextResponse.json({ enviar, ...r });
  } catch (e) {
    await anotarError({ origen: 'servidor', donde: 'tarea /api/avisos', error: e });
    return NextResponse.json({ error: 'No se pudo revisar los vencimientos.' }, { status: 500 });
  }
}
