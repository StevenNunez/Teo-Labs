import { after } from 'next/server';
import * as z from 'zod';
import { correoConfigurado, enviarCorreo } from '@/lib/correo';
import { correoTeoLabs, TEO_LABS } from '@/lib/correo-plantilla';
import { celular, celularLegible, esquemaCotizacion, nombreDeTipo, type Cotizacion } from '@/lib/cotizacion';
import { anotarError } from '@/lib/errores-servidor';
import { ipDelPedido, tomarTurno } from '@/lib/freno';
import { SITE_URL } from '@/lib/site-url';
import { supabaseAdmin } from '@/lib/supabase-admin';

/**
 * Recibe "Cotiza tu proyecto": la guarda en `leads` (panel > Solicitudes) y
 * avisa por correo a Teo Labs.
 *
 * Antes las dos cosas salian del navegador del visitante. Si fallaba el correo
 * se le decia "no pudimos enviar" aunque la solicitud ya estaba guardada, y al
 * reintentar quedaba repetida. Ahora:
 *   - basta con que una de las dos funcione para que la solicitud este recibida;
 *   - el id lo pone el navegador, asi que un reintento no la duplica;
 *   - lo que falle queda en el registro de errores.
 */

const extras = z.object({
  id: z.string().uuid(),
  origen: z.string().max(40).optional(),
  /** Campo invisible: una persona no lo llena, un robot si. */
  sitio: z.string().max(500).optional(),
});

const respuesta = (ok: boolean, status: number, mensaje?: string) => Response.json({ ok, mensaje }, { status });

function avisar(d: Cotizacion, origen?: string) {
  const tipo = nombreDeTipo(d.tipo);
  const { html, texto } = correoTeoLabs({
    previa: `${tipo}. ${d.valor}. ${d.plazo}.`,
    etiqueta: 'Solicitud nueva',
    titulo: d.nombre,
    subtitulo: `${celularLegible(d.whatsapp)} · ${d.correo}`,
    datos: [
      ['Necesita', tipo],
      ['Plazo', d.plazo],
      ['Llegó desde', origen || 'Sin dato'],
    ],
    mensaje: `Plan o presupuesto: ${d.valor}\n\n${d.mensaje || 'No dejó un mensaje.'}`,
    boton: { texto: 'Ver en el panel', url: `${SITE_URL}/admin/solicitudes` },
    nota: `Responder este correo le escribe a ${d.nombre}. Por WhatsApp: https://wa.me/569${celular(d.whatsapp)}`,
  });
  return enviarCorreo({
    para: TEO_LABS.correo,
    responderA: d.correo,
    asunto: `Solicitud nueva: ${d.nombre}, ${tipo}`,
    texto,
    html,
  });
}

export async function POST(pedido: Request) {
  let cuerpo: unknown;
  try {
    cuerpo = await pedido.json();
  } catch {
    return respuesta(false, 400, 'No se pudo leer la solicitud.');
  }
  const d = esquemaCotizacion.safeParse(cuerpo);
  const x = extras.safeParse(cuerpo);
  if (!d.success || !x.success) return respuesta(false, 400, d.error?.issues[0]?.message ?? 'Revisa los datos.');
  // Al robot se le dice que si, para que no siga probando.
  if (x.data.sitio) return respuesta(true, 200);

  if (!(await tomarTurno(`solicitud:${await ipDelPedido()}`, 8, 3600))) {
    return respuesta(false, 429, 'Recibimos varias solicitudes desde tu conexión. Escríbenos por WhatsApp.');
  }

  let guardada = false;
  if (supabaseAdmin) {
    const { error } = await supabaseAdmin.from('leads').insert({
      id: x.data.id,
      name: d.data.nombre,
      email: d.data.correo,
      whatsapp: `+569${celular(d.data.whatsapp)}`,
      project_details: {
        type: nombreDeTipo(d.data.tipo),
        budget: d.data.valor,
        timeline: d.data.plazo,
        message: d.data.mensaje || undefined,
        origen: x.data.origen,
      },
    });
    // Es un reintento de algo que ya habia llegado.
    if (error?.code === '23505') return respuesta(true, 200);
    if (error) await anotarError({ origen: 'servidor', donde: 'solicitud/guardar', error });
    guardada = !error;
  }

  const correo = async () => {
    if (!correoConfigurado()) return false;
    try {
      await avisar(d.data, x.data.origen);
      return true;
    } catch (error) {
      await anotarError({ origen: 'servidor', donde: 'solicitud/correo', error });
      return false;
    }
  };

  // Ya esta guardada: el visitante no espera al correo.
  if (guardada) {
    after(correo);
    return respuesta(true, 200);
  }
  return (await correo()) ? respuesta(true, 200) : respuesta(false, 502, 'No pudimos recibir tu solicitud.');
}
