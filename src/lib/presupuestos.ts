/**
 * Presupuestos: tipos y cuentas. Sin dependencias de servidor, asi lo pueden
 * usar el editor (navegador), la vista publica y el PDF con los mismos numeros.
 */

import { hoyEnChile } from '@/lib/fechas';

export { fechaCorta } from '@/lib/fechas';

export type EstadoPresupuesto = 'borrador' | 'enviado' | 'aceptado' | 'rechazado';
export type Impuesto = 'ninguno' | 'incluido' | 'mas_iva';

export const ESTADO_PRESUPUESTO: Record<EstadoPresupuesto, string> = {
  borrador: 'Borrador',
  enviado: 'Enviado',
  aceptado: 'Aceptado',
  rechazado: 'Rechazado',
};

export const COLOR_ESTADO: Record<EstadoPresupuesto, string> = {
  borrador: 'bg-muted text-muted-foreground border-border hover:bg-muted',
  enviado: 'bg-primary/10 text-primary border-primary/20 hover:bg-primary/10',
  aceptado: 'bg-green-500/10 text-green-700 dark:text-green-400 border-green-500/20 hover:bg-green-500/10',
  rechazado: 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20 hover:bg-red-500/10',
};

export const IMPUESTO_TEXTO: Record<Impuesto, string> = {
  ninguno: 'Sin indicar IVA',
  incluido: 'Valores con IVA incluido',
  mas_iva: 'Valores netos + IVA (19 %)',
};

export interface ItemPresupuesto {
  id?: string;
  posicion: number;
  titulo: string;
  detalle: string | null;
  monto: number;
  /** Ya lo pago el cliente antes: suma al total del proyecto, no al saldo. */
  pagado: boolean;
}

export interface Presupuesto {
  id: string;
  numero: number;
  client_id: string | null;
  project_id: string | null;
  titulo: string;
  introduccion: string | null;
  estado: EstadoPresupuesto;
  impuesto: Impuesto;
  valido_hasta: string | null;
  plazo: string | null;
  forma_pago: string | null;
  condiciones: string | null;
  enviado_at: string | null;
  visto_at: string | null;
  aceptado_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ClienteDePresupuesto {
  id: string;
  name: string;
  contact_name: string | null;
  email: string | null;
  whatsapp: string | null;
  razon_social: string | null;
  rut: string | null;
}

export interface PresupuestoCompleto extends Presupuesto {
  items: ItemPresupuesto[];
  cliente: ClienteDePresupuesto | null;
}

export const numeroPresupuesto = (n: number) => `N° ${String(n).padStart(4, '0')}`;

export const pesos = (n: number) =>
  `${n < 0 ? '-' : ''}$${Math.abs(Math.round(n)).toLocaleString('es-CL')}`;

export interface Totales {
  /** Todo lo detallado, pagado o no. */
  total: number;
  pagado: number;
  /** Lo que falta pagar, antes de IVA si corresponde. */
  saldo: number;
  iva: number;
  /** Lo que se cobra ahora: saldo + IVA cuando los valores son netos. */
  aPagar: number;
}

export function calcularTotales(items: Pick<ItemPresupuesto, 'monto' | 'pagado'>[], impuesto: Impuesto): Totales {
  const total = items.reduce((t, i) => t + (i.monto || 0), 0);
  const pagado = items.filter((i) => i.pagado).reduce((t, i) => t + (i.monto || 0), 0);
  const saldo = total - pagado;
  const iva = impuesto === 'mas_iva' ? Math.round(saldo * 0.19) : 0;
  return { total, pagado, saldo, iva, aPagar: saldo + iva };
}

/** Vencio si su ultimo dia de vigencia, en Chile, ya paso. */
export const estaVencido = (p: Pick<Presupuesto, 'valido_hasta'>) =>
  Boolean(p.valido_hasta && p.valido_hasta < hoyEnChile());

/** Una funcion del catalogo: lo que se ofrece, con su detalle y valor sugerido. */
export interface FuncionCatalogo {
  id: string;
  categoria: string;
  titulo: string;
  detalle: string | null;
  monto: number;
  posicion: number;
}

/** Orden en que se muestran las categorias; las nuevas van al final. */
export const CATEGORIAS_CATALOGO = [
  'Sitio web',
  'Tienda y pagos',
  'Gestión del negocio',
  'Apps',
  'Integraciones y automatización',
  'Servicios',
];

export function agruparCatalogo(funciones: FuncionCatalogo[]): [string, FuncionCatalogo[]][] {
  const grupos = new Map<string, FuncionCatalogo[]>();
  for (const c of CATEGORIAS_CATALOGO) grupos.set(c, []);
  for (const f of [...funciones].sort((a, b) => a.posicion - b.posicion || a.titulo.localeCompare(b.titulo))) {
    if (!grupos.has(f.categoria)) grupos.set(f.categoria, []);
    grupos.get(f.categoria)!.push(f);
  }
  return [...grupos].filter(([, fs]) => fs.length > 0);
}
