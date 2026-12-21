import { cargarPresupuesto, tokenValido } from '@/lib/presupuestos-datos';
import { pdfDePresupuesto } from '@/lib/presupuesto-pdf';

/** El PDF del presupuesto para el cliente: exige el mismo token que la pagina. */
export const dynamic = 'force-dynamic';

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const token = new URL(req.url).searchParams.get('t');
  const pr = await cargarPresupuesto(id);
  if (!pr || !tokenValido(token, pr.token_hash)) return new Response('No encontrado', { status: 404 });
  const pdf = await pdfDePresupuesto(pr);
  return new Response(Buffer.from(pdf), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="Presupuesto-${String(pr.numero).padStart(4, '0')}-Teo-Labs.pdf"`,
      'Cache-Control': 'private, no-store',
      'X-Robots-Tag': 'noindex',
    },
  });
}
