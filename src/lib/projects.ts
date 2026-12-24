/**
 * Fuente unica de verdad del portafolio.
 *
 * Antes cada proyecto estaba escrito dos veces (en la seccion de la home y en
 * /portafolio-web) y las descripciones no coincidian entre si: el mismo sitio
 * aparecia como "ERP de inventario para retail industrial" en un lado y como
 * "ERP de inventarios y logistica" en el otro, cuando en realidad es un
 * software de control de obra. Ahora los dos leen de aca.
 *
 * Las descripciones salen de lo que cada sitio declara de si mismo en su
 * propia metadata, no de suposiciones.
 */

export type ProjectKind = 'producto' | 'cliente';

export type Project = {
  id: string;
  name: string;
  description: string;
  url: string;
  /**
   * Captura real en /public/proyectos (webp de 960x600, de la portada publica). Si falta, la tarjeta cae en un panel de
   * marca en vez de una foto de stock: preferimos no tener imagen antes que
   * simular uuna que no es del proyecto.
   */
  image?: string;
  /**
   * Logo de la empresa/producto, en /public/logos. Se muestra sobre el nombre
   * tanto en el indice de la home como en la tarjeta del portafolio. Es
   * opcional: si falta, queda solo el nombre y nada se rompe.
   *
   * Convencion para agregar uno nuevo: PNG de 640x320 (2:1), con el fondo de la
   * marca cubriendo todo el lienzo y el logo centrado ocupando ~40% del area.
   * No es capricho — se renderizan como placas del mismo tamano, asi que el
   * margen que trae el archivo ES el tamano que se ve en pantalla. Los que
   * llegaron como captura de pantalla (marca al 26% del lienzo) se veian a un
   * tercio del resto hasta que se reencuadraron. Nombre en kebab-case y en
   * minusculas: el deploy corre sobre un filesystem sensible a mayusculas.
   */
  logo?: string;
  /**
   * Version en un solo color del logo, en /public/logos/mono, para la franja de
   * clientes. Ahi los logos van juntos y con sus fondos de marca (blanco, negro,
   * azul marino) la fila se veia desordenada; en monocromo se lee como un muro
   * de marcas parejo y se adapta al tema con `dark:invert`. Es PNG transparente
   * de 640x320 con la marca centrada en la misma caja optica (62% x 46%).
   */
  logoMono?: string;
  tags: string[];
  kind: ProjectKind;
  /**
   * Empresa real que opera con este software, cuando el proyecto es un producto
   * nuestro pero corre dentro de una compania concreta. La franja de "empresas
   * que ya trabajan con nuestro software" se arma con esto: FerroActiva es una
   * constructora que usa Control de Obra, y ahi tiene que aparecer con su
   * nombre y su logo, no con el del producto.
   */
  company?: string;
  /**
   * El dato verificable del proyecto, en una linea. Lo da el usuario; nunca se
   * inventa una cifra. Se muestra en la grilla de la home y en el portafolio.
   */
  fact?: string;
  /** Aparece en la seccion de la home (las 6 mas fuertes). */
  featured?: boolean;
};

export const PROJECTS: Project[] = [
  // --- Productos propios de Teo Labs ---------------------------------------
  {
    id: 'pagnol',
    name: 'PAGNOL',
    description:
      'ERP chileno de gestión de activos para faenas mineras y de construcción: pañol digital con QR y biometría, inventario en tiempo real, mantenimiento de equipos y reportes de terreno.',
    url: 'https://www.pagnol.cl/',
    image: '/proyectos/pagnol.webp',
    logo: '/logos/pagnol.png',
    tags: ['ERP', 'Minería', 'Biometría'],
    kind: 'producto',
    fact: 'Recién lanzado: en marcha blanca',
    featured: true,
  },
  {
    id: 'gestion-de-obras',
    name: 'Gestión de Obras',
    description:
      'Software de control operativo para constructoras y contratistas: bodega de materiales, compras, avance físico con EDT y Carta Gantt, estados de pago, prevención de riesgos y asistencia.',
    url: 'https://www.gestiondeobras.app/',
    image: '/proyectos/gestion-de-obras.webp',
    logo: '/logos/gestion-de-obras.png',
    tags: ['SaaS', 'Construcción', 'Carta Gantt'],
    kind: 'producto',
    featured: true,
  },
  {
    id: 'fruto',
    name: 'Fruto',
    description:
      'E-commerce de frutas y verduras con delivery el mismo día en La Serena, Coquimbo y Las Compañías, con pagos por Mercado Pago y transferencia.',
    url: 'https://www.fruto.app/',
    image: '/proyectos/fruto.webp',
    logo: '/logos/fruto.png',
    tags: ['E-commerce', 'Delivery', 'Mercado Pago'],
    kind: 'producto',
    // Lo dice su propia portada (24-12-2026). Al abrir, borrar esta linea.
    fact: 'Por abrir: aún no recibe pedidos',
    featured: true,
  },
  {
    id: 'hungry-ape',
    name: 'Hungry Ape',
    description:
      'Plataforma SaaS para food trucks: menú digital por QR, pedidos en tiempo real y control de stock e inventario.',
    url: 'https://ape.teolabs.app/',
    image: '/proyectos/hungry-ape.webp',
    logo: '/logos/hungry-ape.png',
    tags: ['SaaS', 'QR', 'Gastronomía'],
    kind: 'producto',
    featured: true,
  },
  {
    id: 'control-de-obra',
    name: 'Control de Obra',
    description:
      'Gestión y control de obra en tiempo real para constructoras, contratistas e inmobiliarias, potenciada con un asistente de IA.',
    url: 'https://ferroactiva.teolabs.app/',
    image: '/proyectos/control-de-obra.webp',
    logo: '/logos/ferroactiva.png',
    logoMono: '/logos/mono/ferroactiva.png',
    tags: ['Control de obra', 'IA', 'Tiempo real'],
    kind: 'producto',
    company: 'FerroActiva',
    // Dato del usuario (2026-10-10): fue el primer proyecto de Teo Labs.
    fact: 'Nuestro primer proyecto: 2 obras ya terminadas con el sistema',
    featured: true,
  },
  {
    id: 'monty',
    name: 'Monty',
    description:
      'App para conductores de aplicación: registro de ingresos diarios, control de gastos y metas financieras mensuales.',
    url: 'https://monty.teolabs.app/',
    logo: '/logos/monty.png',
    tags: ['App', 'Finanzas personales'],
    kind: 'producto',
  },
  {
    id: 'habii',
    name: 'Habii',
    description: 'Sistema personal de seguimiento de hábitos y rutinas diarias.',
    url: 'https://habii.teolabs.app/',
    image: '/proyectos/habii.webp',
    tags: ['App', 'Producto propio'],
    kind: 'producto',
  },

  // --- Sitios de clientes ---------------------------------------------------
  {
    id: 'grupo-valar',
    name: 'Valar',
    description:
      'Sitio corporativo de Servicios y Proyectos Valar SpA (Antofagasta): obras civiles, movimiento de tierra, mantenimiento industrial e ingeniería 3D. Contratista de SQM, Copec, Coca-Cola Andina y Puerto Mejillones.',
    url: 'https://www.grupovalar.cl/',
    image: '/proyectos/grupo-valar.webp',
    logo: '/logos/grupo-valar.png',
    logoMono: '/logos/mono/grupo-valar.png',
    tags: ['Corporativo', 'Industrial', 'SEO Pro'],
    kind: 'cliente',
    featured: true,
  },
  {
    id: 'plumber-servicios',
    name: 'Plumber Servicios',
    description:
      'Sitio corporativo para especialistas en ingeniería hidráulica, alcantarillado, redes de incendio y gasfitería industrial en Los Ángeles, Región del Biobío.',
    url: 'https://www.plumberservicios.cl/',
    image: '/proyectos/plumber-servicios.webp',
    logo: '/logos/plumber-servicios.png',
    logoMono: '/logos/mono/plumber-servicios.png',
    tags: ['Corporativo', 'Hidráulica', 'SEO local'],
    kind: 'cliente',
  },
  {
    id: 'constructora-recarp',
    name: 'Constructora Recarp',
    description:
      'Sitio corporativo de Constructora Recarp SpA: terminaciones finas y construcción especializada en la Región de Coquimbo, con obras de hormigón armado y estructuras metálicas.',
    url: 'https://www.constructorarecarp.cl/',
    image: '/proyectos/constructora-recarp.webp',
    logo: '/logos/constructora-recarp.png',
    logoMono: '/logos/mono/constructora-recarp.png',
    tags: ['Corporativo', 'Construcción', 'SEO'],
    kind: 'cliente',
  },
  {
    id: 'irarrazaval',
    name: 'Irarrázaval Servicios',
    description:
      'Sitio corporativo de Irarrázaval Servicios SpA, especialistas en ingeniería eléctrica y construcción civil.',
    url: 'https://www.irarrazavalservicios.cl/',
    image: '/proyectos/irarrazaval.webp',
    logo: '/logos/irarrazaval.png',
    logoMono: '/logos/mono/irarrazaval.png',
    tags: ['Corporativo', 'Ingeniería', 'Eléctrica'],
    kind: 'cliente',
  },
];

export const FEATURED_PROJECTS = PROJECTS.filter((p) => p.featured);

/**
 * Empresas que operan con software nuestro: los sitios corporativos que
 * entregamos mas las que corren un producto nuestro puertas adentro
 * (FerroActiva con Control de Obra).
 *
 * Vive aca y no en cada seccion porque la franja de clientes y la cifra
 * "Empresas cliente" de Nosotros estan a 400px una de otra: si cada una cuenta
 * con su propio criterio, el visitante ve "4" arriba de cinco logos.
 */
export const CLIENT_COMPANIES = PROJECTS.filter((p) => p.kind === 'cliente' || p.company);
