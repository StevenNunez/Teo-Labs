import 'server-only';

import { escapar, teoLabsDegradado } from '@/lib/correo';
import { SITE_URL } from '@/lib/site-url';

/**
 * Los correos que Teo Labs le manda a SUS clientes (presupuestos,
 * recordatorios, avisos de vencimiento).
 *
 * A proposito NO se parecen a las notificaciones que mandan las apps que
 * construimos (cabecera oscura con el logo del cliente y una tarjeta): esos
 * correos llevan la cara del cliente. Estos llevan la de Teo Labs, la del
 * creador: sobre "noche" (#0B1026) de punta a punta, marca centrada con la Θ,
 * tarjeta blanca con el filo cobalto → nebulosa, la cifra importante en
 * grande, firma de una persona y el lema de la portada al pie.
 *
 * Tablas y estilos en linea: Gmail y Outlook ignoran <style>, flex y SVG. Los
 * degradados llevan un color de respaldo para Outlook. Si el cliente bloquea
 * imagenes, "Teo Labs" queda escrito igual.
 */

export const TEO_LABS = {
  razonSocial: 'TEO LABS SpA',
  rut: '78.518.165-4',
  ciudad: 'La Serena, Chile',
  correo: 'hola@teolabs.app',
  whatsapp: '+56 9 3093 8222',
  whatsappLink: 'https://wa.me/56930938222',
  sitio: 'https://www.teolabs.app',
  /** Isotipo con fondo transparente (128 px), para mostrarse sobre noche y sobre blanco. */
  logo: `${SITE_URL}/correo/isotipo.png`,
  lema: 'Desde tu página web hasta el sistema que ordena tu empresa.',
  noche: '#0B1026',
  nocheClara: '#151C3B',
  cobalto: '#2F4BFF',
  nebulosa: '#8A5CFF',
  verde: '#16A34A',
  tinta: '#0F1530',
  suave: '#5B6585',
  papel: '#F5F6FB',
  lavanda: '#EEF0FF',
  estrella: '#9AA6E0',
};

export type Plantilla = {
  /** Texto oculto que muestran las bandejas junto al asunto. */
  previa: string;
  /** Rotulo de la pildora sobre el titulo: "Presupuesto", "Recordatorio". */
  etiqueta: string;
  titulo: string;
  subtitulo?: string;
  /** La cifra que importa, en grande (saldo, fecha de vencimiento). */
  destacado?: { rotulo: string; valor: string; color?: string };
  /** Datos secundarios bajo la cifra: [rotulo, valor]. Hasta 3. */
  datos?: [string, string][];
  /** Lista corta de lo que se cotiza: [titulo, valor, pagado]. */
  lineas?: [string, string, boolean?][];
  /** Lo que escribio Teo Labs. Parrafos separados por linea en blanco. */
  mensaje: string;
  boton?: { texto: string; url: string };
  nota?: string;
  /** Quien firma. Por defecto, el equipo. */
  firma?: string;
};

const T = TEO_LABS;
const FUENTE = "font-family:'Helvetica Neue',Helvetica,Arial,sans-serif";

/** "Teo Labs" en la cabecera: cada letra en su tono de cobalto → nebulosa, sobre noche. */
function marcaEnLetras() {
  const letras = [...'Teo Labs'];
  const a = [0x6b, 0x82, 0xff]; // cobalto aclarado, para leerse sobre noche
  const b = [0xb3, 0x96, 0xff]; // nebulosa aclarada
  return letras
    .map((ch, i) => {
      if (ch === ' ') return '&nbsp;';
      const u = i / (letras.length - 1);
      const c = a.map((v, k) => Math.round(v + (b[k] - v) * u));
      return `<span style="color:rgb(${c.join(',')})">${escapar(ch)}</span>`;
    })
    .join('');
}

export function correoTeoLabs(p: Plantilla): { html: string; texto: string } {
  const parrafos = p.mensaje
    .trim()
    .split(/\n{2,}/)
    .map((x) => `<p style="margin:0 0 14px">${escapar(x).replace(/\n/g, '<br>')}</p>`)
    .join('');

  const datos = (p.datos ?? []).slice(0, 3);
  const firma = p.firma ?? 'El equipo de Teo Labs';

  const bloqueCifra =
    p.destacado || datos.length
      ? `
        <tr><td style="padding:22px 32px 0">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${T.papel};border-radius:16px">
            ${
              p.destacado
                ? `<tr><td style="padding:22px 24px ${datos.length ? '6px' : '22px'}">
              <div style="${FUENTE};font-size:11px;font-weight:bold;letter-spacing:1.6px;text-transform:uppercase;color:${T.suave}">${escapar(p.destacado.rotulo)}</div>
              <div style="${FUENTE};margin-top:6px;font-size:36px;line-height:1.1;font-weight:bold;letter-spacing:-1px;color:${p.destacado.color ?? T.cobalto}">${escapar(p.destacado.valor)}</div>
            </td></tr>`
                : ''
            }
            ${
              datos.length
                ? `<tr><td style="padding:${p.destacado ? '10px' : '18px'} 24px 20px">
              <table role="presentation" cellpadding="0" cellspacing="0"><tr>
                ${datos
                  .map(
                    ([r, v], i) => `<td valign="top" style="padding-right:26px;${i ? `border-left:1px solid #DDE1F0;padding-left:18px;` : ''}">
                  <div style="${FUENTE};font-size:10px;font-weight:bold;letter-spacing:1.3px;text-transform:uppercase;color:${T.suave}">${escapar(r)}</div>
                  <div style="${FUENTE};margin-top:3px;font-size:15px;font-weight:bold;color:${T.tinta}">${escapar(v)}</div>
                </td>`,
                  )
                  .join('')}
              </tr></table>
            </td></tr>`
                : ''
            }
          </table>
        </td></tr>`
      : '';

  const bloqueLineas = p.lineas?.length
    ? `
        <tr><td style="padding:22px 32px 0">
          <div style="${FUENTE};font-size:11px;font-weight:bold;letter-spacing:1.6px;text-transform:uppercase;color:${T.suave};padding-bottom:8px">Qué incluye</div>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
            ${p.lineas
              .map(
                ([titulo, valor, pagado], i) => `<tr>
              <td valign="top" style="${FUENTE};padding:9px 0;${i ? 'border-top:1px solid #ECEEF6;' : ''}font-size:14px;color:${T.tinta}">
                <span style="color:${pagado ? T.verde : T.cobalto};font-weight:bold">${pagado ? '&#10003;' : '&#9675;'}</span>&nbsp;&nbsp;${escapar(titulo)}${pagado ? ` <span style="font-size:11px;font-weight:bold;color:${T.verde}">PAGADO</span>` : ''}
              </td>
              <td valign="top" align="right" style="${FUENTE};padding:9px 0;${i ? 'border-top:1px solid #ECEEF6;' : ''}font-size:14px;font-weight:bold;white-space:nowrap;color:${pagado ? T.suave : T.tinta}">${escapar(valor)}</td>
            </tr>`,
              )
              .join('')}
          </table>
        </td></tr>`
    : '';

  const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark">
<title>${escapar(p.titulo)}</title>
</head>
<body style="margin:0;padding:0;background:${T.noche}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${escapar(p.previa)}&nbsp;&#847;&nbsp;&#847;&nbsp;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${T.noche}" bgcolor="${T.noche}">
  <tr><td align="center" style="padding:36px 14px 40px">
    <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px">

      <!-- Marca -->
      <tr><td align="center" style="padding:0 0 26px">
        <a href="${T.sitio}" target="_blank" style="text-decoration:none">
          <img src="${T.logo}" width="52" height="52" alt="" style="display:block;border:0;margin:0 auto 12px">
          <div style="${FUENTE};font-size:28px;line-height:1;font-weight:bold;letter-spacing:-1.2px">${marcaEnLetras()}</div>
        </a>
        <div style="${FUENTE};margin-top:10px;font-size:10px;letter-spacing:3px;text-transform:uppercase;color:${T.estrella}">Software a medida &nbsp;·&nbsp; La Serena</div>
      </td></tr>

      <!-- Tarjeta -->
      <tr><td style="background:#ffffff;border-radius:22px;overflow:hidden">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
          <tr><td height="5" style="height:5px;line-height:5px;font-size:0;background:${T.cobalto};background-image:linear-gradient(90deg,${T.cobalto},${T.nebulosa});border-radius:22px 22px 0 0">&nbsp;</td></tr>

          <tr><td style="padding:30px 32px 0">
            <span style="${FUENTE};display:inline-block;padding:6px 12px;border-radius:999px;background:${T.lavanda};font-size:11px;font-weight:bold;letter-spacing:1.4px;text-transform:uppercase;color:${T.cobalto}">${escapar(p.etiqueta)}</span>
            <div style="${FUENTE};margin-top:16px;font-size:26px;line-height:1.2;font-weight:bold;letter-spacing:-0.6px;color:${T.tinta}">${escapar(p.titulo)}</div>
            ${p.subtitulo ? `<div style="${FUENTE};margin-top:8px;font-size:14px;color:${T.suave}">${escapar(p.subtitulo)}</div>` : ''}
          </td></tr>
          ${bloqueCifra}
          ${bloqueLineas}

          <tr><td style="${FUENTE};padding:24px 32px 0;font-size:15px;line-height:1.65;color:${T.tinta}">${parrafos}</td></tr>

          ${
            p.boton
              ? `<tr><td style="padding:8px 32px 0">
            <table role="presentation" cellpadding="0" cellspacing="0"><tr>
              <td style="border-radius:999px;background:${T.cobalto};background-image:linear-gradient(90deg,${T.cobalto},${T.nebulosa})" bgcolor="${T.cobalto}">
                <a href="${escapar(p.boton.url)}" target="_blank" style="${FUENTE};display:inline-block;padding:15px 30px;font-size:15px;font-weight:bold;color:#ffffff;text-decoration:none">${escapar(p.boton.texto)} &rarr;</a>
              </td>
            </tr></table>
            ${p.nota ? `<div style="${FUENTE};margin-top:12px;font-size:12px;line-height:1.5;color:${T.suave}">${escapar(p.nota)}</div>` : ''}
          </td></tr>`
              : p.nota
                ? `<tr><td style="${FUENTE};padding:4px 32px 0;font-size:12px;color:${T.suave}">${escapar(p.nota)}</td></tr>`
                : ''
          }

          <!-- Firma -->
          <tr><td style="padding:28px 32px 30px">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #ECEEF6">
              <tr><td style="padding-top:20px">
                <table role="presentation" cellpadding="0" cellspacing="0"><tr>
                  <td valign="middle" style="padding-right:14px"><img src="${T.logo}" width="36" height="36" alt="" style="display:block;border:0"></td>
                  <td valign="middle" style="${FUENTE}">
                    <div style="font-size:15px;font-weight:bold;color:${T.tinta}">${escapar(firma)}</div>
                    <div style="margin-top:3px;font-size:13px;color:${T.suave}">
                      <a href="${T.whatsappLink}" target="_blank" style="color:${T.cobalto};text-decoration:none;font-weight:bold">WhatsApp ${T.whatsapp}</a>
                      &nbsp;·&nbsp; <a href="mailto:${T.correo}" style="color:${T.suave};text-decoration:none">${T.correo}</a>
                    </div>
                  </td>
                </tr></table>
              </td></tr>
            </table>
          </td></tr>
        </table>
      </td></tr>

      ${
        p.boton
          ? `<tr><td style="${FUENTE};padding:16px 20px 0;font-size:11px;line-height:1.5;color:${T.estrella};text-align:center">Si el botón no funciona, copia este enlace:<br><span style="word-break:break-all;color:#C9D0F2">${escapar(p.boton.url)}</span></td></tr>`
          : ''
      }

      <!-- Pie -->
      <tr><td align="center" style="${FUENTE};padding:30px 20px 0">
        <div style="font-size:15px;line-height:1.4;font-style:italic;color:#DCE1FA">${escapar(T.lema)}</div>
        <div style="margin-top:18px;font-size:12px;line-height:1.8;color:${T.estrella}">
          <strong style="color:#ffffff">${T.razonSocial}</strong> · RUT ${T.rut} · ${T.ciudad}<br>
          <a href="${T.sitio}" target="_blank" style="color:#ffffff;font-weight:bold;text-decoration:none">www.teolabs.app</a>
        </div>
        <div style="margin-top:18px;font-size:11px;color:${T.estrella}">
          Desarrollado por <a href="https://www.teolabs.app" target="_blank" rel="noopener noreferrer" style="text-decoration:none">${teoLabsDegradado()}</a> &reg;
        </div>
      </td></tr>
    </table>
  </td></tr>
</table>
</body>
</html>`;

  const texto = [
    `TEO LABS · ${p.etiqueta.toUpperCase()}`,
    '',
    p.titulo,
    p.subtitulo ?? '',
    p.destacado ? `${p.destacado.rotulo}: ${p.destacado.valor}` : '',
    ...(p.datos ?? []).map(([k, v]) => `${k}: ${v}`),
    '',
    ...(p.lineas ?? []).map(([t, v, pagado]) => `- ${t}: ${v}${pagado ? ' (pagado)' : ''}`),
    '',
    p.mensaje.trim(),
    '',
    p.boton ? `${p.boton.texto}: ${p.boton.url}` : '',
    p.nota ?? '',
    '',
    firma,
    `WhatsApp ${T.whatsapp} · ${T.correo}`,
    '',
    '—',
    T.lema,
    `${T.razonSocial} · RUT ${T.rut} · ${T.ciudad}`,
    'www.teolabs.app',
    'Desarrollado por Teo Labs ®',
  ]
    .filter((l, i, a) => !(l === '' && a[i - 1] === ''))
    .join('\n');

  return { html, texto };
}
