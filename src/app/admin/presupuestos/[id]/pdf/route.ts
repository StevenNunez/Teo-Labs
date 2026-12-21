import { cargarPresupuesto } from '@/lib/presupuestos-datos';
import { pdfDePresupuesto } from '@/lib/presupuesto-pdf';
import { isAdminRequest } from '@/lib/admin-guard';

/** El PDF desde el panel (lo protege la clave de /admin). Se abre en el navegador. */
export const dynamic = 'force-dynamic';

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdminRequest())) return new Response('No autorizado', { status: 401 });
  const { id } = await params;
  const pr = await cargarPresupuesto(id);
  if (!pr) return new Response('No encontrado', { status: 404 });
  const pdf = await pdfDePresupuesto(pr);
  return new Response(Buffer.from(pdf), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="Presupuesto-${String(pr.numero).padStart(4, '0')}-Teo-Labs.pdf"`,
      'Cache-Control': 'private, no-store',
    },
  });
}
