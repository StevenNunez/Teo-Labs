import { MANTENCION_CUBRE, PRECIOS, conIva, neto } from '@/lib/precios';
import type { TipoCotizacion } from '@/lib/cotizacion';
import { CIUDADES } from '@/lib/site-url';

/**
 * Una pagina por servicio (/servicios/<slug>).
 *
 * Quien busca "tienda online La Serena" o "CRM a medida" caia en una portada
 * que habla de todo, y Google no tenia una pagina que mostrarle. Los textos no
 * prometen nada que la portada no prometa ya.
 */
export type Servicio = {
  slug: string;
  /** Con que parte contestado el formulario al apretar "Cotizar". */
  cotiza: TipoCotizacion;
  nombre: string;
  /** <title>, sin la marca (la agrega el layout). */
  titulo: string;
  descripcion: string;
  h1: string;
  lead: string;
  /** Situaciones en que sirve, en palabras del cliente. */
  sirveSi: string[];
  incluye: { titulo: string; detalle: string }[];
  /** Sin precio = se cotiza. */
  precio?: { valor: number; desde?: boolean; nota: string };
  /** Que planes muestra (PLANES_WEB o PLANES_TIENDA de lib/precios). */
  planes?: 'web' | 'tienda';
  /** ids de lib/projects que lo respaldan. */
  proyectos: string[];
  preguntas: { q: string; a: string }[];
};

const MANTENCION = {
  q: '¿Qué pasa después de la entrega?',
  a: `Seguimos contigo con la mantención anual: ${neto(PRECIOS.mantencion)} al año (${conIva(PRECIOS.mantencion)} en total). Cubre ${MANTENCION_CUBRE}. El dominio va incluido el primer año y después lo pagas tú.`,
};
// En un sistema a medida no corre el precio de lista de un sitio.
const MANTENCION_SISTEMA = {
  q: '¿Qué pasa después de la entrega?',
  a: 'Seguimos contigo. La mantención y el soporte dependen del sistema, y quedan con su precio en la propuesta.',
};
const COTIZA = {
  q: '¿Cómo sé cuánto me va a costar?',
  a: 'Partimos con un diagnóstico corto y te entregamos el alcance y el precio por escrito, con el IVA indicado, antes de escribir una línea de código.',
};

export const SERVICIOS: Servicio[] = [
  {
    slug: 'paginas-web',
    cotiza: 'web',
    nombre: 'Páginas web',
    titulo: `Páginas web para pymes en Chile desde ${neto(PRECIOS.webBasica)}`,
    descripcion: `Página web básica desde ${neto(PRECIOS.webBasica)} y corporativa desde ${neto(PRECIOS.webCorporativa)}, con dominio .cl y hosting el primer año, 2 correos corporativos y diseño adaptado a celular.`,
    h1: 'Tu empresa en internet, con todo resuelto',
    lead: 'Una página clara, rápida y con tu marca, para que quien te busca entienda qué haces y te escriba. Correos, y dominio y hosting del primer año, van incluidos en los dos planes.',
    sirveSi: [
      'Te buscan en Google y no apareces, o aparece algo antiguo.',
      'Mandas cotizaciones desde un correo gratuito y quieres uno con tu marca.',
      'Tienes una página que en el celular se ve mal o no se actualiza.',
    ],
    incluye: [
      { titulo: 'Dominio .cl', detalle: 'Incluido el primer año.' },
      { titulo: '2 correos corporativos', detalle: 'Con el nombre de tu empresa.' },
      { titulo: 'Hosting', detalle: 'Incluido el primer año, con conexión segura.' },
      { titulo: 'Diseño adaptado a celular', detalle: 'Se ve bien en cualquier pantalla.' },
      { titulo: 'WhatsApp y formulario', detalle: 'Quien te visita te escribe con un toque.' },
      { titulo: 'SEO base', detalle: 'La dejamos lista para que Google la lea.' },
    ],
    precio: { valor: PRECIOS.webBasica, desde: true, nota: `La página corporativa parte en ${neto(PRECIOS.webCorporativa)}.` },
    planes: 'web',
    proyectos: ['grupo-valar', 'plumber-servicios', 'constructora-recarp', 'irarrazaval'],
    preguntas: [
      {
        q: '¿El precio incluye IVA?',
        a: `No: son valores netos. Con IVA, la página básica parte en ${conIva(PRECIOS.webBasica)} y la corporativa en ${conIva(PRECIOS.webCorporativa)}.`,
      },
      {
        q: '¿Por qué dice "desde"?',
        a: 'Porque depende de cuántas páginas y contenidos necesitas. Antes de empezar recibes el alcance y el precio final por escrito.',
      },
      {
        q: '¿Me sirve la básica o necesito la corporativa?',
        a: 'Si lo tuyo se explica en una página, o quieres promocionar un solo servicio en Google o Instagram, basta la básica. Si tienes varios servicios, trabajos que mostrar o te piden información antes de cotizar, conviene la corporativa.',
      },
      {
        q: '¿En qué ciudades trabajan?',
        a: `Estamos en ${CIUDADES} y trabajamos con empresas de todo Chile: hoy tenemos clientes en Antofagasta, Los Ángeles y la Región de Coquimbo.`,
      },
      MANTENCION,
    ],
  },
  {
    slug: 'tiendas-online',
    cotiza: 'tienda',
    nombre: 'Tiendas online',
    titulo: `Tiendas online en Chile desde ${neto(PRECIOS.tiendaBasica)}`,
    descripcion: `Tienda online con carrito, pagos y panel de administración desde ${neto(PRECIOS.tiendaBasica)}. Tres planes, con todo lo que incluye cada uno.`,
    h1: 'Una tienda que vende y que tú manejas',
    lead: 'Tus productos con carrito y pagos online, y un panel para cambiar precios, fotos y stock sin depender de nadie.',
    sirveSi: [
      'Vendes por Instagram o WhatsApp y pierdes pedidos entre los mensajes.',
      'Quieres que te paguen al momento de comprar.',
      'Necesitas saber qué queda en stock sin revisar una planilla.',
    ],
    incluye: [
      { titulo: 'Catálogo con categorías', detalle: 'Cada producto con sus fotos, precio y descripción.' },
      { titulo: 'Carrito y pagos online', detalle: 'El cliente elige y paga sin tener que escribirte.' },
      { titulo: 'Panel de administración', detalle: 'Productos, precios y pedidos en un solo lugar.' },
      { titulo: 'Gestión de productos y stock', detalle: 'La gestión avanzada de stock parte en el plan Intermedio.' },
      { titulo: 'Dominio, correos y hosting', detalle: 'Dominio .cl y hosting el primer año, y 5 correos corporativos.' },
    ],
    planes: 'tienda',
    proyectos: ['fruto', 'hungry-ape'],
    preguntas: [
      {
        q: '¿Los precios incluyen IVA?',
        a: `No: son valores netos. Con IVA, el plan Básico queda en ${conIva(PRECIOS.tiendaBasica)}, el Intermedio en ${conIva(PRECIOS.tiendaIntermedia)} y el Full en ${conIva(PRECIOS.tiendaFull)}.`,
      },
      {
        q: '¿Quién cobra la comisión de los pagos?',
        a: 'La cobra el medio de pago que elijas, no Teo Labs. Depende de la tarifa que tengas con ellos.',
      },
      MANTENCION,
    ],
  },
  {
    slug: 'agentes-de-ia',
    cotiza: 'agente',
    nombre: 'Agentes de IA',
    titulo: 'Agentes de IA para WhatsApp y web en Chile',
    descripcion:
      'Agentes de IA a medida que atienden por WhatsApp, correo y web con la información de tu empresa, y derivan a una persona cuando hace falta.',
    h1: 'Un agente que contesta mientras tu equipo trabaja',
    lead: 'Responde con los precios, productos y reglas de tu negocio, a cualquier hora. Cuando no sabe, deriva a una persona.',
    sirveSi: [
      'Te preguntan lo mismo todo el día: precio, horario, stock.',
      'Los mensajes de la noche se contestan al otro día, cuando ya compraron en otra parte.',
      'Alguien de tu equipo digita a mano correos, facturas o planillas.',
    ],
    incluye: [
      { titulo: 'Agente de atención', detalle: 'Precios, horarios, stock y estado de pedidos por WhatsApp o en tu web.' },
      { titulo: 'Agente de ventas', detalle: 'Entiende qué necesita quien escribe, toma sus datos y agenda la reunión.' },
      { titulo: 'Asistente interno', detalle: 'Tu equipo pregunta por obras, inventario o documentos y recibe la respuesta.' },
      { titulo: 'Back-office automático', detalle: 'Lee correos, facturas y planillas y los pasa a tu sistema.' },
    ],
    proyectos: ['control-de-obra'],
    preguntas: [
      COTIZA,
      {
        q: '¿Hay costos aparte del desarrollo?',
        a: 'Puede haberlos: WhatsApp y el modelo de IA cobran por uso. En la propuesta te decimos cuáles aplican a tu caso, para que no aparezcan después.',
      },
      {
        q: '¿Puedo probar uno antes?',
        a: 'Sí. En la portada de este sitio hay un agente funcionando que conoce nuestros servicios y precios.',
      },
    ],
  },
  {
    slug: 'crm-a-medida',
    cotiza: 'crm',
    nombre: 'CRM a medida',
    titulo: 'CRM a medida para pymes en Chile',
    descripcion:
      'CRM a medida con tus etapas de venta, historial por cliente, recordatorios de seguimiento y reportes, conectado a tu WhatsApp y correo.',
    h1: 'Tus clientes en orden, a tu manera de vender',
    lead: 'Un CRM con tus etapas, tus campos y tus reportes. Tu equipo no se adapta al sistema: el sistema se arma como ya trabajan.',
    sirveSi: [
      'Los clientes están repartidos entre el WhatsApp de cada vendedor y una planilla.',
      'Mandas cotizaciones y nadie recuerda hacer el seguimiento.',
      'No sabes cuánto tienes por cerrar este mes.',
    ],
    incluye: [
      { titulo: 'Embudo de ventas', detalle: 'Con las etapas que tú usas.' },
      { titulo: 'Historial por cliente', detalle: 'WhatsApp, correo y llamadas en una ficha.' },
      { titulo: 'Recordatorios', detalle: 'Para que ningún seguimiento se olvide.' },
      { titulo: 'Reportes', detalle: 'Ventas por vendedor y por período.' },
    ],
    proyectos: [],
    preguntas: [
      COTIZA,
      {
        q: '¿Necesito un CRM o me basta con Excel?',
        a: 'Si vende una sola persona y son pocos clientes, una planilla ordenada puede bastar. El CRM empieza a valer la pena cuando son varios vendiendo o cuando se te escapan seguimientos.',
      },
      MANTENCION_SISTEMA,
    ],
  },
  {
    slug: 'erp-y-sistemas',
    cotiza: 'erp',
    nombre: 'ERP y sistemas a medida',
    titulo: 'ERP y software a medida para empresas en Chile',
    descripcion:
      'ERP, sistemas de gestión y apps web a medida: inventario, activos, obras, compras y estados de pago. Con alcance y precio por escrito.',
    h1: 'Cuando la planilla ya no da abasto',
    lead: 'Sistemas propios para inventario, activos, obras, compras y estados de pago, hechos con las reglas de tu operación.',
    sirveSi: [
      'La operación depende de planillas que solo una persona entiende.',
      'Se pierden herramientas o materiales y nadie sabe quién los tenía.',
      'Probaste un sistema de estantería y terminaste trabajando para él.',
    ],
    incluye: [
      { titulo: 'Sistemas de gestión', detalle: 'Inventario, activos, obras, compras y estados de pago.' },
      { titulo: 'Apps web a medida', detalle: 'Para oficina y terreno, desde el navegador.' },
      { titulo: 'Trazabilidad', detalle: 'Cada movimiento queda registrado: quién, qué y cuándo.' },
      { titulo: 'Seguimiento en línea', detalle: 'Un enlace privado para ver el avance de tu proyecto.' },
    ],
    proyectos: ['control-de-obra', 'pagnol', 'gestion-de-obras'],
    preguntas: [
      COTIZA,
      {
        q: '¿Ya han hecho sistemas así?',
        a: 'Sí. Control de Obra lo usa la constructora FerroActiva, con 2 obras ya terminadas. También desarrollamos PAGNOL, hoy en marcha blanca, y Gestión de Obras. Puedes abrirlos.',
      },
      MANTENCION_SISTEMA,
    ],
  },
];

export const servicioPorSlug = (slug: string) => SERVICIOS.find((s) => s.slug === slug);
