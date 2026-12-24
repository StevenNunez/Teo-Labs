/**
 * Los precios publicados, en un solo lugar y siempre NETOS.
 *
 * De aca leen Servicios, las paginas de cada servicio, Preguntas, el agente de
 * IA, los datos para Google, llms.txt y los textos de un presupuesto nuevo.
 * Antes cada uno tenia su copia y ninguno decia que faltaba el IVA: quien leia
 * "$80.000" recibia una factura por $95.200.
 *
 * Para cambiar un valor se cambia aca y nada mas.
 */
export const IVA = 0.19;

export const PRECIOS = {
  web: 80000,
  tiendaBasica: 290000,
  tiendaIntermedia: 450000,
  tiendaFull: 690000,
  /** Valor anual, desde. */
  mantencion: 60000,
} as const;

/** 80000 -> "$80.000". A mano y no con Intl: el servidor puede no traer es-CL. */
export const pesos = (n: number) => `$${Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;

/** "$80.000 + IVA" */
export const neto = (n: number) => `${pesos(n)} + IVA`;

/** Lo que termina pagando el cliente: "$95.200" */
export const conIva = (n: number) => pesos(n * (1 + IVA));

/**
 * Que trae la mantencion anual. Es la misma definicion de "Mantención anual" en
 * el catalogo de presupuestos: si cambia una, cambia la otra.
 */
export const MANTENCION_INCLUYE = [
  { titulo: 'Dominio y hosting al día', detalle: 'Los renovamos nosotros, para que tu sitio siga en línea.' },
  { titulo: 'Actualizaciones de seguridad', detalle: 'Mantenemos al día el código con que funciona tu sitio.' },
  { titulo: 'Respaldos', detalle: 'Guardamos copias para recuperarlo si algo falla.' },
  { titulo: 'Soporte ante fallas', detalle: 'Si algo deja de funcionar, nos escribes y lo revisamos.' },
  { titulo: 'Cambios menores', detalle: 'Un texto, una foto, un precio, un horario o un teléfono.' },
];
export const MANTENCION_NO_INCLUYE = 'No incluye secciones o funciones nuevas ni rediseños: esos se cotizan aparte.';
/** La misma lista en una frase, para correos, presupuestos y el agente. */
export const MANTENCION_CUBRE =
  'dominio y hosting al día, actualizaciones de seguridad, respaldos, soporte ante fallas y cambios menores de contenido';

export const PLANES_TIENDA = [
  {
    title: 'Básico',
    precio: PRECIOS.tiendaBasica,
    features: ['Dominio .cl incluido', '5 correos corporativos', 'Hosting anual', 'Carrito y pagos online', 'Gestión de productos'],
  },
  {
    title: 'Intermedio',
    precio: PRECIOS.tiendaIntermedia,
    features: ['Todo lo del plan Básico', 'Gestión de stock avanzada', 'SEO optimizado', 'Reportes de ventas', 'WhatsApp integrado'],
  },
  {
    title: 'Full',
    precio: PRECIOS.tiendaFull,
    // Decia "Soporte 24/7", y todo el sitio promete respuesta en 48 horas.
    features: ['Todo lo del plan Intermedio', 'Multivendedor y categorías', 'Chat en vivo', 'App instalable (PWA)'],
  },
];
