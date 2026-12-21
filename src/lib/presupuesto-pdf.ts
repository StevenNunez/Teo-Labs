import 'server-only';

import {
  PDFDocument,
  PDFString,
  StandardFonts,
  TextRenderingMode,
  beginText,
  endText,
  moveText,
  popGraphicsState,
  pushGraphicsState,
  rgb,
  setFontAndSize,
  setTextRenderingMode,
  showText,
  type PDFFont,
  type PDFPage,
} from 'pdf-lib';
import {
  IMPUESTO_TEXTO,
  calcularTotales,
  fechaCorta,
  numeroPresupuesto,
  type PresupuestoCompleto,
} from '@/lib/presupuestos';
import { TEO_LABS } from '@/lib/correo-plantilla';

/**
 * El PDF del presupuesto, armado en el servidor para que salga igual desde el
 * computador y desde el celular, y para poder adjuntarlo al correo.
 *
 * Fuentes estandar del PDF (Helvetica): nada que embeber, pesa pocos KB. Solo
 * saben latin basico; lo que no cabe se reemplaza en `limpio()`.
 */

const A4 = { ancho: 595.28, alto: 841.89 };
const MARGEN = 46;
const TINTA = rgb(0.07, 0.09, 0.15);
const SUAVE = rgb(0.37, 0.42, 0.48);
const LINEA = rgb(0.86, 0.88, 0.93);
const COBALTO = rgb(0x2f / 255, 0x4b / 255, 1);
const NEBULOSA = rgb(0x8a / 255, 0x5c / 255, 1);
const VERDE = rgb(0x22 / 255, 0xc5 / 255, 0x5e / 255);
const FONDO = rgb(0.95, 0.96, 0.99);

/* Degradado de la firma (InteractiveLogo): azul → morado → verde, sin rediseñar. */
const DEGRADADO: [number, number, number][] = [
  [0x25, 0x63, 0xeb],
  [0xa8, 0x55, 0xf7],
  [0x22, 0xc5, 0x5e],
];
function colorDelDegradado(t: number) {
  const tramo = t < 0.5 ? 0 : 1;
  const u = t < 0.5 ? t / 0.5 : (t - 0.5) / 0.5;
  const [a, b] = [DEGRADADO[tramo], DEGRADADO[tramo + 1]];
  const c = (i: number) => (a[i] + (b[i] - a[i]) * u) / 255;
  return rgb(c(0), c(1), c(2));
}

const pesos = (n: number) => `$ ${Math.round(n).toLocaleString('es-CL')}`;

/**
 * El isotipo de Teo Labs (la Θ con la Θ pequeña en orbita), con los trazos del
 * SVG maestro (`Marca Teo Labs/logo/isotipo.svg`, viewBox 2.16 4.71 93.13).
 * El anillo grande va en cobalto→nebulosa por tramos; la Θ pequeña, en verde.
 */
function isotipo(p: PDFPage, x: number, yArriba: number, lado: number) {
  const k = lado / 93.13;
  const X = (vx: number) => x + (vx - 2.16) * k;
  const Y = (vy: number) => yArriba - (vy - 4.71) * k;
  // Anillo grande en 48 arcos cortos, cada uno con su color del degradado.
  const segmentos = 48;
  for (let i = 0; i < segmentos; i++) {
    const a0 = (i / segmentos) * Math.PI * 2;
    const a1 = ((i + 1.15) / segmentos) * Math.PI * 2;
    const t = (Math.sin(a0 - Math.PI / 4) + 1) / 2;
    const color = rgb(
      (0x2f + (0x8a - 0x2f) * t) / 255,
      (0x4b + (0x5c - 0x4b) * t) / 255,
      1,
    );
    p.drawLine({
      start: { x: X(46 + 35 * Math.cos(a0)), y: Y(54 + 35 * Math.sin(a0)) },
      end: { x: X(46 + 35 * Math.cos(a1)), y: Y(54 + 35 * Math.sin(a1)) },
      thickness: 6.5 * k,
      color,
    });
  }
  p.drawLine({ start: { x: X(12.46), y: Y(44) }, end: { x: X(79.54), y: Y(44) }, thickness: 6.5 * k, color: COBALTO });
  p.drawLine({ start: { x: X(46), y: Y(44) }, end: { x: X(46), y: Y(89) }, thickness: 6.5 * k, color: NEBULOSA });
  p.drawCircle({ x: X(81), y: Y(19), size: 7.2 * k, borderColor: VERDE, borderWidth: 3 * k });
  p.drawLine({ start: { x: X(73.8), y: Y(19) }, end: { x: X(88.2), y: Y(19) }, thickness: 3 * k, color: VERDE });
}

export async function pdfDePresupuesto(pr: PresupuestoCompleto): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(`Presupuesto ${numeroPresupuesto(pr.numero)} · ${pr.titulo}`);
  doc.setAuthor(TEO_LABS.razonSocial);
  doc.setCreator('Panel de Teo Labs');

  const normal = await doc.embedFont(StandardFonts.Helvetica);
  const negrita = await doc.embedFont(StandardFonts.HelveticaBold);
  const permitidos = new Set(normal.getCharacterSet());
  const limpio = (t: string | null | undefined) =>
    [...(t ?? '')
      .replace(/[″“”]/g, '"')
      .replace(/[′‘’]/g, "'")
      .replace(/[–—]/g, '-')
      .replace(/→/g, '->')
      .replace(/·/g, '·')]
      .map((c) => (c === '\n' || permitidos.has(c.codePointAt(0)!) ? c : '?'))
      .join('');

  let pagina = doc.addPage([A4.ancho, A4.alto]);
  let y = A4.alto - MARGEN;
  const derecha = A4.ancho - MARGEN;
  const ancho = derecha - MARGEN;

  const texto = (
    t: string,
    x: number,
    yy: number,
    { tam = 9.5, fuente = normal, color = TINTA, alinear = 'izq' as 'izq' | 'der' | 'centro' } = {},
  ) => {
    const s = limpio(t).replace(/\s+/g, ' ');
    const w = fuente.widthOfTextAtSize(s, tam);
    const xx = alinear === 'der' ? x - w : alinear === 'centro' ? x - w / 2 : x;
    pagina.drawText(s, { x: xx, y: yy, size: tam, font: fuente, color });
  };
  const raya = (yy: number, grosor = 0.6, color = LINEA, x1 = MARGEN, x2 = derecha) =>
    pagina.drawLine({ start: { x: x1, y: yy }, end: { x: x2, y: yy }, thickness: grosor, color });

  /** Corta en lineas que caben en `max`, respetando los saltos que escribio la persona. */
  const partir = (t: string | null | undefined, max: number, fuente: PDFFont, tam: number) =>
    limpio(t)
      .split(/\r?\n/)
      .flatMap((renglon) => {
        const palabras = renglon.split(/\s+/).filter(Boolean);
        const lineas: string[] = [];
        let actual = '';
        for (const w of palabras) {
          const prueba = actual ? `${actual} ${w}` : w;
          if (fuente.widthOfTextAtSize(prueba, tam) <= max) actual = prueba;
          else {
            if (actual) lineas.push(actual);
            actual = w;
          }
        }
        if (actual) lineas.push(actual);
        return lineas.length ? lineas : [''];
      });

  const asegurar = (alto: number) => {
    if (y - alto > MARGEN + 34) return;
    pie(pagina);
    pagina = doc.addPage([A4.ancho, A4.alto]);
    y = A4.alto - MARGEN;
    texto(`Teo Labs · Presupuesto ${numeroPresupuesto(pr.numero)} (continuación)`, MARGEN, y - 8, { tam: 8, color: SUAVE });
    y -= 30;
  };

  /* ── Encabezado ──────────────────────────────────────────────────────── */
  isotipo(pagina, MARGEN, y + 4, 40);
  texto('Teo Labs', MARGEN + 50, y - 14, { tam: 18, fuente: negrita });
  texto(`${TEO_LABS.razonSocial} · RUT ${TEO_LABS.rut}`, MARGEN + 50, y - 28, { tam: 8.5, color: SUAVE });
  texto('PRESUPUESTO', derecha, y - 12, { tam: 16, fuente: negrita, alinear: 'der' });
  texto(numeroPresupuesto(pr.numero), derecha, y - 28, { tam: 11, fuente: negrita, color: COBALTO, alinear: 'der' });
  y -= 44;
  // Franja de marca, cobalto → nebulosa.
  const franjas = 40;
  for (let i = 0; i < franjas; i++) {
    const t = i / (franjas - 1);
    pagina.drawRectangle({
      x: MARGEN + (ancho * i) / franjas,
      y,
      width: ancho / franjas + 0.3,
      height: 2.4,
      color: rgb((0x2f + (0x8a - 0x2f) * t) / 255, (0x4b + (0x5c - 0x4b) * t) / 255, 1),
    });
  }
  y -= 24;

  /* ── Para / De ───────────────────────────────────────────────────────── */
  const mitad = (ancho - 24) / 2;
  const bloque = (titulo: string, x: number, filas: [string, string | null | undefined][]) => {
    let yy = y;
    texto(titulo.toUpperCase(), x, yy, { tam: 7.5, fuente: negrita, color: SUAVE });
    yy -= 14;
    for (const [etiqueta, valor] of filas) {
      if (!valor) continue;
      texto(etiqueta, x, yy, { tam: 8.5, color: SUAVE });
      const lineas = partir(valor, mitad - 62, normal, 9);
      lineas.forEach((l, i) => texto(l, x + 62, yy - i * 11.5, { tam: 9 }));
      yy -= 11.5 * lineas.length + 2;
    }
    return yy;
  };
  const c = pr.cliente;
  const finPara = bloque('Para', MARGEN, [
    ['Cliente', c?.name ?? '—'],
    ['Contacto', c?.contact_name],
    ['Correo', c?.email],
    ['WhatsApp', c?.whatsapp],
  ]);
  const finDe = bloque('Emite', MARGEN + mitad + 24, [
    ['Fecha', fechaCorta((pr.enviado_at ?? pr.updated_at).slice(0, 10))],
    ['Válido hasta', pr.valido_hasta ? fechaCorta(pr.valido_hasta) : null],
    ['Correo', TEO_LABS.correo],
    ['WhatsApp', TEO_LABS.whatsapp],
  ]);
  y = Math.min(finPara, finDe) - 10;

  /* ── Titulo e introduccion ───────────────────────────────────────────── */
  raya(y);
  y -= 24;
  for (const l of partir(pr.titulo, ancho, negrita, 15)) {
    asegurar(20);
    texto(l, MARGEN, y, { tam: 15, fuente: negrita });
    y -= 19;
  }
  if (pr.introduccion?.trim()) {
    y -= 2;
    for (const l of partir(pr.introduccion, ancho, normal, 9.5)) {
      asegurar(14);
      texto(l, MARGEN, y, { tam: 9.5 });
      y -= 13;
    }
  }
  y -= 12;

  /* ── Items ───────────────────────────────────────────────────────────── */
  const col = { n: MARGEN, desc: MARGEN + 24, estado: derecha - 112, monto: derecha };
  const anchoDesc = col.estado - col.desc - 12;
  const cabecera = () => {
    texto('#', col.n, y, { tam: 7.5, fuente: negrita, color: SUAVE });
    texto('DETALLE', col.desc, y, { tam: 7.5, fuente: negrita, color: SUAVE });
    texto('ESTADO', col.estado, y, { tam: 7.5, fuente: negrita, color: SUAVE });
    texto('VALOR', col.monto, y, { tam: 7.5, fuente: negrita, color: SUAVE, alinear: 'der' });
    y -= 7;
    raya(y, 1.2, TINTA);
    y -= 15;
  };
  asegurar(40);
  cabecera();
  pr.items.forEach((it, n) => {
    const tituloL = partir(it.titulo, anchoDesc, negrita, 9.5);
    const detalleL = it.detalle?.trim() ? partir(it.detalle, anchoDesc, normal, 8.5) : [];
    const alto = tituloL.length * 12 + detalleL.length * 11 + 12;
    if (y - alto <= MARGEN + 34) {
      asegurar(alto + 30);
      cabecera();
    }
    texto(String(n + 1), col.n, y, { tam: 9.5, fuente: negrita, color: SUAVE });
    tituloL.forEach((l, i) => texto(l, col.desc, y - i * 12, { tam: 9.5, fuente: negrita }));
    detalleL.forEach((l, i) => texto(l, col.desc, y - tituloL.length * 12 - i * 11, { tam: 8.5, color: SUAVE }));
    texto(it.pagado ? 'Pagado' : it.monto < 0 ? 'Descuento' : 'Por pagar', col.estado, y, {
      tam: 8.5,
      fuente: negrita,
      color: it.pagado ? VERDE : it.monto < 0 ? NEBULOSA : COBALTO,
    });
    texto(it.monto < 0 ? `-${pesos(-it.monto)}` : pesos(it.monto), col.monto, y, { tam: 9.5, fuente: negrita, alinear: 'der' });
    y -= alto - 4;
    raya(y + 4, 0.4);
    y -= 8;
  });

  /* ── Totales ─────────────────────────────────────────────────────────── */
  const t = calcularTotales(pr.items, pr.impuesto);
  const filas: [string, string, boolean?][] = [['Valor total del proyecto', pesos(t.total)]];
  if (t.pagado) filas.push(['Ya pagado', `-${pesos(t.pagado)}`]);
  if (pr.impuesto === 'mas_iva') {
    filas.push(['Saldo neto', pesos(t.saldo)]);
    filas.push(['IVA 19 %', pesos(t.iva)]);
  }
  asegurar(filas.length * 16 + 60);
  const xEt = derecha - 230;
  y -= 4;
  for (const [et, val] of filas) {
    texto(et, xEt, y, { tam: 9.5, color: SUAVE });
    texto(val, derecha, y, { tam: 9.5, alinear: 'der' });
    y -= 16;
  }
  y -= 8;
  pagina.drawRectangle({ x: xEt - 10, y: y - 10, width: derecha - xEt + 18, height: 26, color: FONDO });
  texto(t.pagado ? 'SALDO POR PAGAR' : 'TOTAL', xEt, y, { tam: 10.5, fuente: negrita });
  texto(pesos(t.aPagar), derecha, y - 1, { tam: 13, fuente: negrita, color: COBALTO, alinear: 'der' });
  y -= 22;
  if (pr.impuesto !== 'ninguno') {
    texto(IMPUESTO_TEXTO[pr.impuesto], derecha, y, { tam: 8, color: SUAVE, alinear: 'der' });
    y -= 12;
  }
  y -= 14;

  /* ── Condiciones ─────────────────────────────────────────────────────── */
  const condiciones: [string, string | null][] = [
    ['Plazo', pr.plazo],
    ['Forma de pago', pr.forma_pago],
    ['Vigencia', pr.valido_hasta ? `Este presupuesto es válido hasta el ${fechaCorta(pr.valido_hasta)}.` : null],
    ['Condiciones', pr.condiciones],
  ];
  const conTexto = condiciones.filter(([, v]) => v?.trim());
  if (conTexto.length) {
    asegurar(40);
    raya(y + 6);
    texto('CONDICIONES', MARGEN, y - 8, { tam: 7.5, fuente: negrita, color: SUAVE });
    y -= 24;
    for (const [et, val] of conTexto) {
      const lineas = partir(val, ancho - 100, normal, 9);
      asegurar(lineas.length * 12 + 6);
      texto(et, MARGEN, y, { tam: 9, fuente: negrita });
      lineas.forEach((l, i) => texto(l, MARGEN + 100, y - i * 12, { tam: 9 }));
      y -= lineas.length * 12 + 6;
    }
  }

  /* ── Aceptacion ──────────────────────────────────────────────────────── */
  asegurar(80);
  y -= 46;
  const colAc = ancho / 2;
  [
    [pr.cliente?.name ?? 'Cliente', 'Acepta'],
    [TEO_LABS.razonSocial, 'Emite'],
  ].forEach(([nombre, rol], i) => {
    const centro = MARGEN + colAc * i + colAc / 2;
    raya(y, 0.8, TINTA, centro - colAc / 2 + 20, centro + colAc / 2 - 20);
    texto(nombre, centro, y - 12, { tam: 9, fuente: negrita, alinear: 'centro' });
    texto(rol, centro, y - 23, { tam: 8, color: SUAVE, alinear: 'centro' });
  });
  if (pr.aceptado_at) {
    texto(`Aceptado en línea el ${fechaCorta(pr.aceptado_at.slice(0, 10))}`, MARGEN + colAc / 2, y + 8, {
      tam: 8.5,
      fuente: negrita,
      color: VERDE,
      alinear: 'centro',
    });
  }

  for (const p of doc.getPages()) pie(p);

  /**
   * "Desarrollado por Teo Labs ®" con el degradado de verdad: cada letra es una
   * mascara de recorte y por detras se pintan franjas finas del degradado.
   */
  function pie(p: PDFPage) {
    if ((p as PDFPage & { __pie?: boolean }).__pie) return;
    (p as PDFPage & { __pie?: boolean }).__pie = true;
    const tam = 9;
    const antes = 'Desarrollado por ';
    const firma = 'Teo Labs';
    const despues = ' ®';
    const anchoFirma = [...firma].reduce((s, ch) => s + (ch === ' ' ? tam * 0.2 : negrita.widthOfTextAtSize(ch, tam)), 0);
    const total = normal.widthOfTextAtSize(antes, tam) + anchoFirma + normal.widthOfTextAtSize(despues, tam);
    let x = (A4.ancho - total) / 2;
    const base = MARGEN - 20;

    p.drawText(`${TEO_LABS.razonSocial} · ${TEO_LABS.ciudad} · www.teolabs.app`, {
      x: (A4.ancho - normal.widthOfTextAtSize(`${TEO_LABS.razonSocial} · ${TEO_LABS.ciudad} · www.teolabs.app`, 7.5)) / 2,
      y: base + 13,
      size: 7.5,
      font: normal,
      color: SUAVE,
    });
    p.drawText(antes, { x, y: base, size: tam, font: normal, color: SUAVE });
    x += normal.widthOfTextAtSize(antes, tam);
    const inicio = x;
    const clave = p.node.newFontDictionary(negrita.name, negrita.ref);
    for (const ch of firma) {
      if (ch === ' ') {
        x += tam * 0.2;
        continue;
      }
      const w = negrita.widthOfTextAtSize(ch, tam);
      p.pushOperators(
        pushGraphicsState(),
        beginText(),
        setFontAndSize(clave, tam),
        setTextRenderingMode(TextRenderingMode.Clip),
        moveText(x, base),
        showText(negrita.encodeText(ch)),
        endText(),
      );
      const n = 14;
      for (let i = 0; i < n; i++) {
        p.drawRectangle({
          x: x + (w * i) / n,
          y: base - tam * 0.3,
          width: w / n + 0.05,
          height: tam * 1.3,
          color: colorDelDegradado((i + 0.5) / n),
        });
      }
      p.pushOperators(popGraphicsState());
      x += w;
    }
    p.drawText(despues, { x, y: base, size: tam, font: normal, color: SUAVE });
    const enlace = doc.context.register(
      doc.context.obj({
        Type: 'Annot',
        Subtype: 'Link',
        Rect: [inicio, base - 3, inicio + anchoFirma, base + tam],
        Border: [0, 0, 0],
        A: { Type: 'Action', S: 'URI', URI: PDFString.of('https://www.teolabs.app') },
      }),
    );
    p.node.addAnnot(enlace);
  }

  return doc.save();
}
