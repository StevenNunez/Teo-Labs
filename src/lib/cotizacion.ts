import * as z from 'zod';
import { PLANES_TIENDA, PLANES_WEB, neto } from '@/lib/precios';

/**
 * Lo que pregunta "Cotiza tu proyecto", en un solo lugar: lo usan el formulario
 * y el servidor que recibe la solicitud (/api/solicitud), con la misma
 * validacion. Los planes y sus precios salen de lib/precios.
 */

export type TipoCotizacion = 'web' | 'tienda' | 'agente' | 'crm' | 'erp' | 'app';

export const AUN_NO = 'Aún no lo sé, prefiero que me orienten';

const PLANES: Partial<Record<TipoCotizacion, string[]>> = {
  web: PLANES_WEB.map((p) => `${p.title}, desde ${neto(p.precio)}`),
  tienda: PLANES_TIENDA.map((p) => `Plan ${p.title}, ${neto(p.precio)}`),
};
/** Para lo que se cotiza a medida. El agente o sistema mas chico cabe en el primer rango. */
const RANGOS = ['Hasta $500.000', '$500.000 a $2.000.000', 'Más de $2.000.000'];

export const TIPOS: { id: TipoCotizacion; nombre: string; ayuda: string }[] = [
  { id: 'web', nombre: 'Página web', ayuda: 'Básica, corporativa o landing' },
  { id: 'tienda', nombre: 'Tienda online', ayuda: 'Catálogo, carrito y pagos' },
  { id: 'agente', nombre: 'Agente de IA', ayuda: 'Atiende y automatiza' },
  { id: 'crm', nombre: 'CRM', ayuda: 'Clientes y ventas en orden' },
  { id: 'erp', nombre: 'ERP o sistema de gestión', ayuda: 'Inventario, obras, activos' },
  { id: 'app', nombre: 'App web a medida', ayuda: 'Plataforma propia' },
];

export const PLAZOS = ['Lo antes posible', 'En 1 a 2 meses', 'En 3 meses o más', 'Estoy explorando'];

/** La segunda pregunta cambia segun lo elegido: planes con precio, o un rango. */
export function preguntaDeValor(tipo: TipoCotizacion) {
  const planes = PLANES[tipo];
  return planes
    ? { titulo: tipo === 'web' ? '¿Qué página necesitas?' : '¿Qué plan te interesa?', opciones: [...planes, AUN_NO] }
    : { titulo: '¿Presupuesto estimado?', opciones: [...RANGOS, AUN_NO] };
}

export const nombreDeTipo = (tipo: string) => TIPOS.find((t) => t.id === tipo)?.nombre ?? '';

/**
 * Los 8 digitos despues del +569, aunque lleguen con el prefijo, con espacios o
 * con el 9 (asi los completa el telefono solo).
 */
export const celular = (v: string) => v.replace(/\D/g, '').replace(/^56(?=9\d{8}$)/, '').replace(/^9(?=\d{8}$)/, '');
export const celularLegible = (v: string) => celular(v).replace(/^(\d{4})(\d{4})$/, '+56 9 $1 $2');

export const esquemaCotizacion = z
  .object({
    tipo: z.string().refine((t) => TIPOS.some((x) => x.id === t), 'Elige qué necesitas'),
    valor: z.string().min(1, 'Elige una opción. Si no estás seguro, marca «Aún no lo sé»').max(120),
    plazo: z.string().refine((p) => PLAZOS.includes(p), 'Elige para cuándo lo necesitas'),
    nombre: z.string().trim().min(2, 'Escribe tu nombre').max(100, 'Ese nombre es muy largo'),
    whatsapp: z.string().max(30).refine((v) => celular(v).length === 8, 'Revisa el número: son 8 dígitos después del +56 9'),
    correo: z.string().trim().max(200).email('Revisa el correo: debería verse como nombre@empresa.cl'),
    mensaje: z.string().trim().max(3000, 'El mensaje es muy largo: resúmelo un poco').optional(),
  })
  .refine((d) => !d.valor || !nombreDeTipo(d.tipo) || preguntaDeValor(d.tipo as TipoCotizacion).opciones.includes(d.valor), {
    path: ['valor'],
    message: 'Elige una de las opciones',
  });

export type Cotizacion = z.infer<typeof esquemaCotizacion>;

/* ── Lo elegido antes de llegar al formulario ──────────────────────────── */

const CLAVE = 'teolabs-cotizar';
export const EVENTO_COTIZAR = 'teolabs:cotizar';
export type Eleccion = { tipo: TipoCotizacion; valor?: string };

/** "Cotizar" desde una tarjeta: el formulario parte con eso ya contestado. */
export function elegirCotizacion(tipo: TipoCotizacion, plan?: string) {
  const valor = plan ? PLANES[tipo]?.find((v) => v.startsWith(`${plan},`) || v.startsWith(`Plan ${plan},`)) : undefined;
  try {
    sessionStorage.setItem(CLAVE, JSON.stringify({ tipo, valor } satisfies Eleccion));
  } catch {
    // Sin almacenamiento, en otra pagina el formulario parte desde cero.
  }
  window.dispatchEvent(new CustomEvent<Eleccion>(EVENTO_COTIZAR, { detail: { tipo, valor } }));
}

/** Se lee una sola vez: al volver mas tarde, el formulario parte limpio. */
export function tomarEleccion(): Eleccion | null {
  try {
    const guardado = sessionStorage.getItem(CLAVE);
    sessionStorage.removeItem(CLAVE);
    const e = guardado ? (JSON.parse(guardado) as Eleccion) : null;
    return e && nombreDeTipo(e.tipo) ? e : null;
  } catch {
    return null;
  }
}
