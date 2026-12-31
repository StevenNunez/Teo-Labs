/**
 * Tipos y etiquetas de proyectos, clientes y etapas.
 *
 * Este archivo NO importa Supabase a proposito: lo comparten el panel (que corre
 * en el navegador) y las consultas del servidor. Si importara supabase-admin, el
 * componente cliente arrastraria la service_role key al bundle.
 *
 * Los valores de cada union son exactamente los enums del esquema de Supabase.
 */

import { hoyEnChile } from '@/lib/fechas';

export type ProjectStatus = 'in_progress' | 'active' | 'paused' | 'finished';
export type PaymentStatus = 'pending' | 'partial' | 'paid';
export type StepStatus = 'pending' | 'in_progress' | 'completed';

export interface Client {
  id: string;
  name: string;
  contact_name: string | null;
  email: string | null;
  whatsapp: string | null;
  razon_social: string | null;
  rut: string | null;
  created_at: string;
}

export interface Pago {
  id: string;
  project_id: string;
  fecha: string;
  monto: number;
  medio: string | null;
  nota: string | null;
}

export type EstadoSolicitud = 'nueva' | 'contactada' | 'convertida' | 'descartada';

export const ESTADO_SOLICITUD: Record<EstadoSolicitud, string> = {
  nueva: 'Nueva',
  contactada: 'Contactada',
  convertida: 'Convertida en cliente',
  descartada: 'Descartada',
};

export interface Solicitud {
  id: string;
  name: string;
  email: string | null;
  whatsapp: string | null;
  project_details: { type?: string; budget?: string; timeline?: string; message?: string; origen?: string } | null;
  estado: EstadoSolicitud;
  notas: string | null;
  client_id: string | null;
  created_at: string;
}

export interface AvisoEnviado {
  id: string;
  tipo: string;
  automatico: boolean;
  para: string;
  asunto: string;
  created_at: string;
  project_id: string | null;
  presupuesto_id: string | null;
  client_id: string | null;
}

export interface ErrorRegistrado {
  huella: string;
  origen: string;
  donde: string;
  mensaje: string;
  veces: number;
  primera_vez: string;
  ultima_vez: string;
  resuelto: boolean;
}

export interface ProjectStep {
  id: string;
  project_id: string;
  position: number;
  name: string;
  description: string | null;
  status: StepStatus;
}

export interface Project {
  id: string;
  client_id: string;
  name: string;
  type: string;
  status: ProjectStatus;
  payment: PaymentStatus;
  progress: number;
  current_step: string | null;
  next_milestone: string | null;
  delivery_date: string | null;
  maintenance_until: string | null;
  amount_clp: number | null;
  prototype_url: string | null;
  notes: string | null;
  /** Correos automaticos de vencimiento de la mantencion. */
  avisos_automaticos: boolean;
  created_at: string;
  updated_at: string;
}

/** Un proyecto con el nombre del cliente ya resuelto, que es como se lista. */
export interface ProjectWithClient extends Project {
  client: Pick<Client, 'id' | 'name' | 'contact_name' | 'email' | 'whatsapp'> | null;
  /** Suma de los pagos registrados. */
  pagado: number;
}

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  in_progress: 'En construcción',
  active: 'Activo',
  paused: 'Pausado',
  finished: 'Finalizado',
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  pending: 'Pendiente',
  partial: 'Abono',
  paid: 'Pagado',
};

/** Mismos tipos que ofrece el wizard, para que panel y formulario hablen igual. */
export const PROJECT_TYPES = [
  'Landing Page',
  'Web Corporativa',
  'E-commerce',
  'App Web',
  'ERP',
  'Agente IA',
  'CRM',
  // Ya no se ofrecen en el wizard, pero puede haber proyectos cargados con ellos.
  'Automatización IA',
  'Mantenimiento',
] as const;

/**
 * Ruta de trabajo por defecto.
 *
 * Son las cinco etapas que estaban escritas a mano en /seguimiento/[id]. Ahora
 * se insertan como filas al crear un proyecto, para que cada uno pueda cambiar
 * las suyas sin tocar el codigo.
 */
export const DEFAULT_STEPS: Array<{ name: string; description: string }> = [
  {
    name: 'Planificación y diseño',
    description: 'Definición de estructura, colores y prototipo inicial.',
  },
  {
    name: 'Desarrollo de la interfaz',
    description: 'Construcción de la interfaz visual y animaciones.',
  },
  {
    name: 'Conexión con tus datos',
    description: 'Conexión con bases de datos y sistemas de contacto.',
  },
  {
    name: 'Pruebas y ajustes',
    description: 'Ajustes finales de velocidad, SEO y seguridad.',
  },
  {
    name: 'Lanzamiento',
    description: 'Puesta en marcha oficial en tu dominio.',
  },
];

/** Formato chileno: $1.250.000. Devuelve un guion cuando no hay monto. */
export function formatCLP(amount: number | null | undefined): string {
  if (amount === null || amount === undefined) return '—';
  return new Intl.NumberFormat('es-CL', {
    style: 'currency',
    currency: 'CLP',
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Las fechas vienen como 'YYYY-MM-DD' (columna date, sin hora).
 * `new Date('2026-06-15')` las interpreta en UTC y en Chile puede mostrar el dia
 * anterior, asi que se parsea a mano.
 */
export function parseDateOnly(value: string | null | undefined): Date | null {
  if (!value) return null;
  const [year, month, day] = value.split('-').map(Number);
  if (!year || !month || !day) return null;
  return new Date(year, month - 1, day);
}

/** La mantencion vencio si su fecha ya paso en Chile. */
export const isMaintenanceOverdue = (value: string | null | undefined) => Boolean(value && value < hoyEnChile());

/**
 * Lo que falta por cobrar. `null` = no se puede saber: el proyecto no tiene
 * valor, o esta marcado con abono pero ese pago no se registro.
 */
export function saldoDe(p: Pick<ProjectWithClient, 'amount_clp' | 'payment' | 'pagado'>): number | null {
  if (p.amount_clp === null) return null;
  if (p.pagado === 0 && p.payment === 'paid') return 0;
  if (p.pagado === 0 && p.payment === 'partial') return null;
  return Math.max(p.amount_clp - p.pagado, 0);
}

export const ESTILO_PROYECTO: Record<ProjectStatus, string> = {
  active: 'bg-green-500/10 text-green-700 dark:text-green-400 border-green-500/20 hover:bg-green-500/10',
  in_progress: 'bg-primary/10 text-primary border-primary/20 hover:bg-primary/10',
  paused: 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20 hover:bg-amber-500/10',
  finished: 'bg-muted text-muted-foreground border-border hover:bg-muted',
};

export const ESTADO_ETAPA: Record<StepStatus, string> = {
  pending: 'Pendiente',
  in_progress: 'En curso',
  completed: 'Lista',
};

/** Avance segun las etapas: lista = 1, en curso = medio. Igual que en la base. */
export function avanceDeEtapas(etapas: { status: StepStatus }[]): number {
  if (!etapas.length) return 0;
  const puntos = etapas.reduce((t, e) => t + (e.status === 'completed' ? 1 : e.status === 'in_progress' ? 0.5 : 0), 0);
  return Math.round((100 * puntos) / etapas.length);
}

export const MEDIOS_DE_PAGO = ['Transferencia', 'Efectivo', 'Tarjeta', 'Mercado Pago', 'Otro'] as const;
