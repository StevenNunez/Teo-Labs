import 'server-only';

import { supabaseAdmin } from '@/lib/supabase-admin';
import { correoConfigurado, enviarCorreo } from '@/lib/correo';
import { correoTeoLabs, TEO_LABS } from '@/lib/correo-plantilla';
import { TIPO_AVISO, type TipoAviso } from '@/lib/avisos-tipos';
import { SITE_URL } from '@/lib/site-url';
import { diasEntre, fechaCorta, hoyEnChile } from '@/lib/fechas';
import { MANTENCION_CUBRE } from '@/lib/precios';
import { pesos } from '@/lib/presupuestos';
import { saldoDe, type ProjectWithClient } from '@/lib/admin-types';

/**
 * Los correos que Teo Labs le manda a sus clientes, y su registro (tabla
 * `avisos`). Toda copia va a hola@teolabs.app, asi queda la constancia en la
 * casilla ademas del panel.
 */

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

export type ProyectoParaAviso = Pick<
  ProjectWithClient,
  'id' | 'name' | 'progress' | 'current_step' | 'next_milestone' | 'maintenance_until' | 'amount_clp' | 'payment' | 'pagado' | 'client'
>;

export type TipoManual = Exclude<TipoAviso, 'presupuesto' | 'vencimiento'>;

const saludo = (p: Pick<ProyectoParaAviso, 'client'>) =>
  `Hola${p.client?.contact_name ? ` ${p.client.contact_name.split(' ')[0]}` : ''},`;

/** El texto que propone el panel para cada tipo; la persona lo puede editar antes de enviar. */
export function borradorDeAviso(tipo: TipoManual, p: ProyectoParaAviso) {
  switch (tipo) {
    case 'recordatorio_pago': {
      const saldo = saldoDe(p);
      const cuanto =
        saldo && p.pagado
          ? `quedan ${pesos(saldo)} por pagar de "${p.name}" (valor total ${pesos(p.amount_clp!)}, ya recibimos ${pesos(p.pagado)})`
          : saldo
            ? `el pago de "${p.name}", por ${pesos(saldo)}, está pendiente`
            : `hay un pago pendiente de "${p.name}"`;
      return {
        asunto: `Recordatorio de pago · ${p.name}`,
        mensaje: `${saludo(p)}\n\nTe escribimos para recordarte que ${cuanto}.\n\nSi ya lo realizaste, por favor responde este mensaje con el comprobante y lo dejamos registrado. ¡Gracias!`,
      };
    }
    case 'recordatorio_mantencion': {
      const hasta = p.maintenance_until;
      const vence = !hasta
        ? 'está por renovarse'
        : hasta < hoyEnChile()
          ? `venció el ${fechaCorta(hasta)}`
          : `vence el ${fechaCorta(hasta)}`;
      return {
        asunto: `Tu mantención de ${p.name} ${vence}`,
        mensaje: `${saludo(p)}\n\nLa mantención anual de "${p.name}" ${vence}. La mantención cubre ${MANTENCION_CUBRE}, para que tu sitio siga funcionando sin sorpresas. La renovación del dominio se paga aparte.\n\nResponde este mensaje y te enviamos los datos para renovarla.`,
      };
    }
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
  tipo: TipoManual;
  proyecto: ProyectoParaAviso;
  para: string;
  asunto: string;
  mensaje: string;
}) {
  if (!correoConfigurado()) throw new Error('Falta configurar el correo (EMAIL_USER y EMAIL_PASS).');
  const p = d.proyecto;
  const saldo = saldoDe(p);
  const destacado =
    d.tipo === 'recordatorio_pago' && saldo
      ? { rotulo: 'Saldo por pagar', valor: pesos(saldo) }
      : d.tipo === 'recordatorio_mantencion' && p.maintenance_until
        ? { rotulo: p.maintenance_until < hoyEnChile() ? 'La mantención venció el' : 'La mantención vence el', valor: fechaCorta(p.maintenance_until) }
        : d.tipo === 'avance'
          ? { rotulo: 'Avance', valor: `${p.progress}%` }
          : undefined;
  const datos: [string, string][] = [];
  if (d.tipo === 'recordatorio_pago' && saldo && p.pagado) {
    datos.push(['Valor total', pesos(p.amount_clp!)], ['Ya pagado', pesos(p.pagado)]);
  }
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

/**
 * Que aviso le toca a una mantencion a la que le quedan `dias`: el de 30, el de
 * 7 o el del vencimiento. Son tramos y no dias exactos: si un envio falla (o la
 * tarea no corre un dia), al dia siguiente se intenta de nuevo. Una semana
 * despues de vencer ya no insiste; queda en la lista de pendientes del panel.
 */
export function tramoDeAviso(dias: number): 30 | 7 | 0 | null {
  if (dias > 30 || dias < -7) return null;
  return dias > 7 ? 30 : dias > 0 ? 7 : 0;
}

export interface ResultadoAvisos {
  revisados: number;
  enviados: { proyecto: string; para: string; dias: number }[];
  omitidos: { proyecto: string; motivo: string }[];
}

/**
 * Revisa las mantenciones y avisa al cliente un mes antes, una semana antes y
 * al vencer. Cada aviso tiene una clave unica (proyecto + fecha + tramo): una
 * vez enviado, los dias siguientes del mismo tramo chocan con la clave.
 * Al final manda a Teo Labs un resumen con lo enviado y lo que no se pudo.
 */
export async function revisarVencimientos({ enviar }: { enviar: boolean }): Promise<ResultadoAvisos> {
  const r: ResultadoAvisos = { revisados: 0, enviados: [], omitidos: [] };
  if (!supabaseAdmin) return r;

  // Una reserva que quedo a medias (la tarea se corto antes de enviar) dejaria
  // ese aviso bloqueado para siempre.
  if (enviar) {
    await supabaseAdmin
      .from('avisos')
      .delete()
      .eq('automatico', true)
      .eq('asunto', '(enviando)')
      .lt('created_at', new Date(Date.now() - 3_600_000).toISOString());
  }

  const hoy = hoyEnChile();
  const { data, error } = await supabaseAdmin
    .from('projects')
    .select('id, name, maintenance_until, avisos_automaticos, client:clients(id, name, contact_name, email)')
    .not('maintenance_until', 'is', null);
  if (error) throw new Error(error.message);

  for (const fila of (data ?? []) as unknown as Pick<ProjectWithClient, 'id' | 'name' | 'maintenance_until' | 'avisos_automaticos' | 'client'>[]) {
    r.revisados++;
    const dias = diasEntre(hoy, fila.maintenance_until!);
    const tramo = tramoDeAviso(dias);
    if (tramo === null) continue;
    // Lo que no se puede enviar se informa un dia por tramo, no todos los dias.
    const primerDia = dias === tramo;
    if (!fila.avisos_automaticos) {
      if (primerDia) r.omitidos.push({ proyecto: fila.name, motivo: 'avisos automáticos apagados' });
      continue;
    }
    if (!fila.client?.email) {
      if (primerDia) r.omitidos.push({ proyecto: fila.name, motivo: 'el cliente no tiene correo' });
      continue;
    }
    const clave = `vencimiento:${fila.id}:${fila.maintenance_until}:${tramo}`;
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
    if (dup) {
      if (dup.code !== '23505') r.omitidos.push({ proyecto: fila.name, motivo: `no se pudo registrar: ${dup.message}` });
      continue;
    }

    const cuando =
      dias < 0 ? 'ya venció' : dias === 0 ? 'vence hoy' : dias === 1 ? 'vence mañana' : `vence en ${dias} días`;
    const asunto = `Tu mantención de ${fila.name} ${cuando}`;
    const mensaje = `${saludo(fila)}\n\nTe avisamos que la mantención anual de "${fila.name}" ${cuando}, el ${fechaCorta(fila.maintenance_until)}.\n\nLa mantención cubre ${MANTENCION_CUBRE}. La renovación del dominio se paga aparte. Responde este correo y te enviamos los datos para renovarla.`;
    const { html, texto } = correoTeoLabs({
      previa: asunto,
      etiqueta: 'Aviso de vencimiento',
      titulo: fila.name,
      subtitulo: fila.client.name ? `Para ${fila.client.name}` : undefined,
      destacado: { rotulo: dias < 0 ? 'Venció el' : dias === 0 ? 'Vence hoy' : `Falta${dias === 1 ? '' : 'n'} ${dias} día${dias === 1 ? '' : 's'}`, valor: fechaCorta(fila.maintenance_until) },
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
      ...r.enviados.map((e) => `• Enviado a ${e.para}: ${e.proyecto} (${e.dias < 0 ? 'ya venció' : e.dias === 0 ? 'vence hoy' : `faltan ${e.dias} días`})`),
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
