import 'server-only';

import { supabaseAdmin } from '@/lib/supabase-admin';
import { correoConfigurado, enviarCorreo } from '@/lib/correo';
import { correoTeoLabs, TEO_LABS } from '@/lib/correo-plantilla';
import { SITE_URL } from '@/lib/site-url';
import { fechaCorta, pesos } from '@/lib/presupuestos';

/**
 * Los correos que Teo Labs le manda a sus clientes, y su registro (tabla
 * `avisos`). Toda copia va a hola@teolabs.app, asi queda la constancia en la
 * casilla ademas del panel.
 */

export type TipoAviso =
  | 'presupuesto'
  | 'recordatorio_pago'
  | 'recordatorio_mantencion'
  | 'avance'
  | 'libre'
  | 'vencimiento';

export const TIPO_AVISO: Record<TipoAviso, string> = {
  presupuesto: 'Presupuesto',
  recordatorio_pago: 'Recordatorio de pago',
  recordatorio_mantencion: 'Mantención por vencer',
  avance: 'Avance del proyecto',
  libre: 'Mensaje',
  vencimiento: 'Aviso automático de vencimiento',
};

const COPIA = () => process.env.AVISO_ERRORES_A?.trim() || TEO_LABS.correo;

export async function registrarAviso(a: {
  client_id?: string | null;
  project_id?: string | null;
  presupuesto_id?: string | null;
  tipo: TipoAviso;
  automatico?: boolean;
  para: string;
  asunto: string;
  clave?: string | null;
}) {
  if (!supabaseAdmin) return;
  const { error } = await supabaseAdmin.from('avisos').insert({ automatico: false, ...a });
  if (error) console.error('[avisos] no se pudo registrar:', error.message);
}

/* ── Recordatorio manual desde el panel ─────────────────────────────────── */

export interface ProyectoParaAviso {
  id: string;
  name: string;
  progress: number;
  current_step: string | null;
  next_milestone: string | null;
  maintenance_until: string | null;
  amount_clp: number | null;
  payment: 'pending' | 'partial' | 'paid';
  client: { id: string; name: string; contact_name: string | null; email: string | null } | null;
}

const saludo = (p: ProyectoParaAviso) => `Hola${p.client?.contact_name ? ` ${p.client.contact_name.split(' ')[0]}` : ''},`;

/** El texto que propone el panel para cada tipo; la persona lo puede editar antes de enviar. */
export function borradorDeAviso(tipo: Exclude<TipoAviso, 'presupuesto' | 'vencimiento'>, p: ProyectoParaAviso) {
  switch (tipo) {
    case 'recordatorio_pago':
      return {
        asunto: `Recordatorio de pago · ${p.name}`,
        mensaje: `${saludo(p)}\n\nTe escribimos para recordarte que el pago de "${p.name}"${p.amount_clp ? ` (${pesos(p.amount_clp)})` : ''} se encuentra ${p.payment === 'partial' ? 'con un saldo pendiente' : 'pendiente'}.\n\nSi ya lo realizaste, por favor responde este correo con el comprobante y lo dejamos registrado. ¡Gracias!`,
      };
    case 'recordatorio_mantencion':
      return {
        asunto: `Tu mantención de ${p.name} vence el ${fechaCorta(p.maintenance_until)}`,
        mensaje: `${saludo(p)}\n\nLa mantención anual de "${p.name}" vence el ${fechaCorta(p.maintenance_until)}. La mantención cubre las actualizaciones de seguridad, el respaldo y el soporte ante fallas, para que tu sitio siga funcionando sin sorpresas.\n\nResponde este correo y te enviamos los datos para renovarla.`,
      };
    case 'avance':
      return {
        asunto: `Avance de ${p.name}: ${p.progress}%`,
        mensaje: `${saludo(p)}\n\nTe contamos cómo va "${p.name}": llevamos un ${p.progress}% de avance${p.current_step ? `, y en este momento estamos en "${p.current_step}"` : ''}.${p.next_milestone ? `\n\nLo que viene: ${p.next_milestone}.` : ''}\n\nPuedes ver el detalle de cada etapa en tu página de seguimiento.`,
      };
    default:
      return { asunto: `${p.name} · Teo Labs`, mensaje: `${saludo(p)}\n\n` };
  }
}

export async function enviarAvisoDeProyecto(d: {
  tipo: Exclude<TipoAviso, 'presupuesto' | 'vencimiento'>;
  proyecto: ProyectoParaAviso;
  para: string;
  asunto: string;
  mensaje: string;
}) {
  if (!correoConfigurado()) throw new Error('Falta configurar el correo (EMAIL_USER y EMAIL_PASS).');
  const p = d.proyecto;
  const destacado =
    d.tipo === 'recordatorio_pago' && p.amount_clp
      ? { rotulo: p.payment === 'partial' ? 'Valor del proyecto (con abono)' : 'Monto pendiente', valor: pesos(p.amount_clp) }
      : d.tipo === 'recordatorio_mantencion' && p.maintenance_until
        ? { rotulo: 'La mantención vence el', valor: fechaCorta(p.maintenance_until) }
        : d.tipo === 'avance'
          ? { rotulo: 'Avance', valor: `${p.progress}%` }
          : undefined;
  const datos: [string, string][] = [];
  if (d.tipo === 'avance' && p.current_step) datos.push(['Etapa actual', p.current_step]);
  if (d.tipo === 'avance' && p.next_milestone) datos.push(['Lo que viene', p.next_milestone]);

  const { html, texto } = correoTeoLabs({
    previa: d.asunto,
    etiqueta: TIPO_AVISO[d.tipo],
    titulo: p.name,
    subtitulo: p.client?.name ? `Para ${p.client.name}` : undefined,
    destacado,
    datos,
    mensaje: d.mensaje,
    firma: 'Steven Núñez · Teo Labs',
    boton: { texto: 'Ver el seguimiento del proyecto', url: `${SITE_URL}/seguimiento/${p.id}` },
  });
  await enviarCorreo({ para: d.para, cc: [COPIA()], asunto: d.asunto, texto, html });
  await registrarAviso({
    client_id: p.client?.id,
    project_id: p.id,
    tipo: d.tipo,
    para: d.para,
    asunto: d.asunto,
  });
}

/* ── Avisos automaticos de vencimiento (tarea diaria) ───────────────────── */

/** Dias antes del vencimiento en que sale el aviso. 0 = el mismo dia. */
export const DIAS_DE_AVISO = [30, 7, 0] as const;

const hoyEnChile = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Santiago' }).format(new Date());

const diasEntre = (desde: string, hasta: string) =>
  Math.round((Date.parse(`${hasta}T00:00:00Z`) - Date.parse(`${desde}T00:00:00Z`)) / 86_400_000);

export interface ResultadoAvisos {
  revisados: number;
  enviados: { proyecto: string; para: string; dias: number }[];
  omitidos: { proyecto: string; motivo: string }[];
}

/**
 * Revisa las mantenciones y avisa al cliente 30 y 7 dias antes y el dia del
 * vencimiento. Cada aviso tiene una clave unica (proyecto + fecha + dias): si
 * la tarea corre dos veces, el segundo intento choca con la clave y no repite.
 * Al final manda a Teo Labs un resumen con lo enviado y lo que no se pudo.
 */
export async function revisarVencimientos({ enviar }: { enviar: boolean }): Promise<ResultadoAvisos> {
  const r: ResultadoAvisos = { revisados: 0, enviados: [], omitidos: [] };
  if (!supabaseAdmin) return r;

  const hoy = hoyEnChile();
  const { data, error } = await supabaseAdmin
    .from('projects')
    .select('id, name, progress, current_step, next_milestone, maintenance_until, amount_clp, payment, avisos_automaticos, client:clients(id, name, contact_name, email)')
    .not('maintenance_until', 'is', null);
  if (error) throw new Error(error.message);

  for (const fila of (data ?? []) as unknown as (ProyectoParaAviso & { avisos_automaticos: boolean })[]) {
    r.revisados++;
    const dias = diasEntre(hoy, fila.maintenance_until!);
    if (!(DIAS_DE_AVISO as readonly number[]).includes(dias)) continue;
    if (!fila.avisos_automaticos) {
      r.omitidos.push({ proyecto: fila.name, motivo: 'avisos automáticos apagados' });
      continue;
    }
    if (!fila.client?.email) {
      r.omitidos.push({ proyecto: fila.name, motivo: 'el cliente no tiene correo' });
      continue;
    }
    const clave = `vencimiento:${fila.id}:${fila.maintenance_until}:${dias}`;
    if (!enviar) {
      r.enviados.push({ proyecto: fila.name, para: fila.client.email, dias });
      continue;
    }
    // Primero se reserva la clave: si ya existe, este aviso ya salio.
    const { error: dup } = await supabaseAdmin.from('avisos').insert({
      client_id: fila.client.id,
      project_id: fila.id,
      tipo: 'vencimiento',
      automatico: true,
      para: fila.client.email,
      asunto: '(enviando)',
      clave,
    });
    if (dup) continue;

    const cuando = dias === 0 ? 'vence hoy' : `vence en ${dias} días`;
    const asunto = `Tu mantención de ${fila.name} ${cuando}`;
    const mensaje = `${saludo(fila)}\n\nTe avisamos que la mantención anual de "${fila.name}" ${cuando}, el ${fechaCorta(fila.maintenance_until)}.\n\nLa mantención cubre las actualizaciones de seguridad, el respaldo y el soporte ante fallas. Responde este correo y te enviamos los datos para renovarla.`;
    const { html, texto } = correoTeoLabs({
      previa: asunto,
      etiqueta: 'Aviso de vencimiento',
      titulo: fila.name,
      subtitulo: fila.client.name ? `Para ${fila.client.name}` : undefined,
      destacado: { rotulo: dias === 0 ? 'Vence hoy' : `Faltan ${dias} días`, valor: fechaCorta(fila.maintenance_until) },
      mensaje,
      boton: { texto: 'Ver el proyecto', url: `${SITE_URL}/seguimiento/${fila.id}` },
    });
    try {
      await enviarCorreo({ para: fila.client.email, cc: [COPIA()], asunto, texto, html });
      await supabaseAdmin.from('avisos').update({ asunto }).eq('clave', clave);
      r.enviados.push({ proyecto: fila.name, para: fila.client.email, dias });
    } catch (e) {
      // Se libera la clave para que mañana se intente de nuevo.
      await supabaseAdmin.from('avisos').delete().eq('clave', clave);
      r.omitidos.push({ proyecto: fila.name, motivo: `falló el envío: ${(e as Error).message}` });
    }
  }

  if (enviar && (r.enviados.length || r.omitidos.length) && correoConfigurado()) {
    const lineas = [
      ...r.enviados.map((e) => `• Enviado a ${e.para}: ${e.proyecto} (${e.dias === 0 ? 'vence hoy' : `faltan ${e.dias} días`})`),
      ...r.omitidos.map((o) => `• No enviado: ${o.proyecto} — ${o.motivo}`),
    ];
    const { html, texto } = correoTeoLabs({
      previa: `${r.enviados.length} avisos de vencimiento enviados hoy`,
      etiqueta: 'Resumen diario',
      titulo: 'Avisos de vencimiento de hoy',
      destacado: { rotulo: 'Avisos enviados hoy', valor: String(r.enviados.length) },
      datos: [['Sin enviar', String(r.omitidos.length)]],
      mensaje: lineas.join('\n'),
      boton: { texto: 'Abrir el panel', url: `${SITE_URL}/admin` },
    });
    await enviarCorreo({ para: COPIA(), asunto: `Avisos de vencimiento · ${fechaCorta(hoy)}`, texto, html }).catch((e) =>
      console.error('[avisos] no salió el resumen:', e),
    );
  }
  return r;
}
