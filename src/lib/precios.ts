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
  /** Los dos planes de pagina web parten desde aca; el final va en la propuesta. */
  webBasica: 80000,
  webCorporativa: 120000,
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
 * Que trae la mantencion anual. El dominio NO va: desde el segundo año lo paga
 * el cliente (regla del 31-12-2026). Es la misma definicion de "Mantención anual" en
 * el catalogo de presupuestos: si cambia una, cambia la otra.
 */
export const MANTENCION_INCLUYE = [
  { titulo: 'Hosting al día', detalle: 'Lo renovamos nosotros, para que tu sitio siga en línea.' },
  { titulo: 'Actualizaciones de seguridad', detalle: 'Mantenemos al día el código con que funciona tu sitio.' },
  { titulo: 'Respaldos', detalle: 'Guardamos copias para recuperarlo si algo falla.' },
  { titulo: 'Soporte ante fallas', detalle: 'Si algo deja de funcionar, nos escribes y lo revisamos.' },
  { titulo: 'Cambios menores', detalle: 'Un texto, una foto, un precio, un horario o un teléfono.' },
];
export const MANTENCION_NO_INCLUYE = 'No incluye el dominio, que se renueva cada año y lo paga el cliente. Las secciones o funciones nuevas y los rediseños se cotizan aparte.';
/** La misma lista en una frase, para correos, presupuestos y el agente. */
export const MANTENCION_CUBRE =
  'hosting al día, actualizaciones de seguridad, respaldos, soporte ante fallas y cambios menores de contenido';

export type Plan = { title: string; precio: number; desde?: boolean; para?: string; features: string[] };

/**
 * Antes habia un solo plan, "web corporativa", a $80.000: servia igual para un
 * gasfiter que para una constructora. La Basica es una sola pagina; la
 * Corporativa, un sitio con varias.
 */
export const PLANES_WEB: Plan[] = [
  {
    title: 'Página web básica',
    precio: PRECIOS.webBasica,
    desde: true,
    para: 'Para profesionales, emprendedores y negocios que parten en internet, o para promocionar un solo servicio.',
    features: [
      'Una página con lo esencial: quién eres, qué haces y cómo contactarte',
      'Botón de WhatsApp y formulario de contacto',
      'Diseño adaptado a celular',
      'Dominio .cl el primer año',
      '2 correos con el nombre de tu empresa',
      'Hosting y conexión segura (SSL) el primer año',
    ],
  },
  {
    title: 'Página web corporativa',
    precio: PRECIOS.webCorporativa,
    desde: true,
    para: 'Para empresas que tienen que mostrar sus servicios y trabajos antes de que les pidan una cotización.',
    features: [
      'Todo lo de la página básica',
      'Varias páginas: inicio, servicios, nosotros, proyectos y contacto',
      'Cada servicio explicado en su propio espacio',
      'Diseño con los colores y el estilo de tu marca',
      'Formulario para recibir solicitudes de cotización',
    ],
  },
];

export const PLANES_TIENDA: Plan[] = [
  {
    title: 'Básico',
    precio: PRECIOS.tiendaBasica,
    para: 'Para empezar a vender con tu propio catálogo.',
    features: [
      'Catálogo de productos con categorías',
      'Carrito y medios de pago online',
      'Gestión de productos, stock y pedidos',
      'Botón de WhatsApp y formulario de contacto',
      'Dominio .cl el primer año y 5 correos corporativos',
      'Hosting y conexión segura (SSL) el primer año',
    ],
  },
  {
    title: 'Intermedio',
    precio: PRECIOS.tiendaIntermedia,
    features: ['Todo lo del plan Básico', 'Gestión de stock avanzada', 'SEO optimizado', 'Reportes de ventas'],
    para: 'Para tiendas con más productos y ventas todas las semanas.',
  },
  {
    title: 'Full',
    precio: PRECIOS.tiendaFull,
    // Decia "Soporte 24/7", y todo el sitio promete respuesta en 48 horas.
    features: ['Todo lo del plan Intermedio', 'Varios vendedores en la misma tienda', 'Chat en vivo', 'App instalable (PWA)'],
    para: 'Para vender en equipo o reunir a varios vendedores.',
  },
];
