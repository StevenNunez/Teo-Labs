'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { cargarPresupuesto, tokenValido, versionDe } from '@/lib/presupuestos-datos';
import { correoConfigurado, enviarCorreo } from '@/lib/correo';
import { correoTeoLabs, TEO_LABS } from '@/lib/correo-plantilla';
import { calcularTotales, numeroPresupuesto, pesos } from '@/lib/presupuestos';
import { anotarError } from '@/lib/errores-servidor';
import { SITE_URL } from '@/lib/site-url';

/** El cliente acepta desde su enlace. Sin el token correcto, no pasa nada. */
export async function aceptarPresupuesto(input: unknown): Promise<{ ok: true } | { ok: false; message: string }> {
  const d = z.object({ id: z.string().uuid(), token: z.string().min(10).max(200), version: z.string().max(64) }).safeParse(input);
  if (!d.success || !supabaseAdmin) return { ok: false, message: 'Enlace inválido.' };

  const pr = await cargarPresupuesto(d.data.id);
  if (!pr || !tokenValido(d.data.token, pr.token_hash)) return { ok: false, message: 'Enlace inválido o vencido.' };
  if (pr.estado !== 'aceptado' && versionDe(pr) !== d.data.version) {
    return { ok: false, message: 'Este presupuesto se actualizó mientras lo leías. Recarga la página para ver la última versión.' };
  }

  // La base revisa enlace, estado y vigencia, y guarda una copia de lo aceptado.
  const { data: resultado, error } = await supabaseAdmin.rpc('aceptar_presupuesto', {
    p_id: pr.id,
    p_origen: 'cliente',
    p_token_hash: pr.token_hash,
  });
  if (error) {
    await anotarError({ origen: 'servidor', donde: 'presupuesto/aceptar', error });
    return { ok: false, message: 'No pudimos registrar la aceptación. Intenta de nuevo.' };
  }
  if (resultado === 'ya_aceptado') {
    revalidatePath(`/presupuesto/${pr.id}`);
    return { ok: true };
  }
  if (resultado === 'vencido') return { ok: false, message: 'Este presupuesto ya venció. Escríbenos y te enviamos uno actualizado.' };
  if (resultado !== 'ok') return { ok: false, message: 'Este presupuesto ya no está vigente.' };

  // Aviso a Teo Labs. Si el correo falla, la aceptacion igual queda registrada.
  if (correoConfigurado()) {
    const t = calcularTotales(pr.items, pr.impuesto);
    const { html, texto } = correoTeoLabs({
      previa: `${pr.cliente?.name ?? 'El cliente'} aceptó el presupuesto ${numeroPresupuesto(pr.numero)}`,
      etiqueta: 'Presupuesto aceptado',
      titulo: pr.titulo,
      subtitulo: `${numeroPresupuesto(pr.numero)} · ${pr.cliente?.name ?? 'Sin cliente'}`,
      destacado: { rotulo: t.pagado ? 'Saldo por pagar' : 'Total', valor: pesos(t.aPagar), color: '#16A34A' },
      mensaje: `${pr.cliente?.name ?? 'El cliente'} aceptó el presupuesto desde su enlace. Toca coordinar el pago y seguir con el trabajo.`,
      boton: { texto: 'Abrir en el panel', url: `${SITE_URL}/admin/presupuestos/${pr.id}` },
    });
    await enviarCorreo({
      para: TEO_LABS.correo,
      asunto: `✅ Aceptado: ${numeroPresupuesto(pr.numero)} · ${pr.titulo}`,
      texto,
      html,
    }).catch((e) => console.error('[presupuesto] no salió el aviso de aceptación:', e));
  }

  revalidatePath(`/presupuesto/${pr.id}`);
  return { ok: true };
}
