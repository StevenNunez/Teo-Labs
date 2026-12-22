import { pesos, numeroPresupuesto, estaVencido, type EstadoPresupuesto, type Presupuesto, type Totales } from '@/lib/presupuestos';
import { cuandoEs, diaEnChile, diasEntre, fechaCorta } from '@/lib/fechas';
import { saldoDe, type Client, type ProjectWithClient } from '@/lib/admin-types';

/**
 * "Que hacer hoy": la lista del inicio. Cuentas puras, sin base de datos: todo
 * sale de lo que ya esta cargado.
 */

type PresupuestoResumen = Pick<
  Presupuesto,
  'id' | 'numero' | 'titulo' | 'estado' | 'client_id' | 'project_id' | 'valido_hasta' | 'enviado_at' | 'visto_at'
> & { cliente: string | null; totales: Totales };

export interface Pendiente {
  clave: string;
  urgente: boolean;
  tema: 'plata' | 'presupuesto' | 'proyecto' | 'mantencion' | 'solicitud' | 'error';
  titulo: string;
  detalle: string;
  href: string;
  accion: string;
}

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;
const valorDe = (t: Totales) => t.total + t.iva;

export function queHacerHoy(d: {
  hoy: string;
  proyectos: ProjectWithClient[];
  presupuestos: PresupuestoResumen[];
  solicitudes: number;
  errores: number;
}): Pendiente[] {
  const { hoy } = d;
  const xs: Pendiente[] = [];
  const agregar = (p: Pendiente) => xs.push(p);

  if (d.solicitudes) {
    agregar({
      clave: 'solicitudes',
      urgente: true,
      tema: 'solicitud',
      titulo: `${plural(d.solicitudes, 'solicitud nueva', 'solicitudes nuevas')} de la web`,
      detalle: 'En el sitio prometemos responder en menos de 48 horas.',
      href: '/admin/solicitudes',
      accion: 'Responder',
    });
  }

  for (const p of d.presupuestos) {
    const base = {
      clave: `p${p.id}`,
      tema: 'presupuesto' as const,
      titulo: `${numeroPresupuesto(p.numero)} · ${p.titulo}`,
      href: `/admin/presupuestos/${p.id}`,
      accion: 'Abrir',
    };
    const quien = p.cliente ?? 'Sin cliente';
    if (p.estado === 'aceptado' && !p.project_id) {
      agregar({ ...base, urgente: true, detalle: `${quien} lo aceptó y todavía no tiene proyecto.`, accion: 'Crear proyecto' });
    } else if (p.estado === 'enviado') {
      const enviado = p.enviado_at ? diaEnChile(p.enviado_at) : hoy;
      const dias = diasEntre(enviado, hoy);
      const porVencer = p.valido_hasta ? diasEntre(hoy, p.valido_hasta) : 99;
      if (estaVencido(p)) agregar({ ...base, urgente: true, detalle: `${quien} no respondió y venció ${cuandoEs(p.valido_hasta!, hoy)}.` });
      else if (porVencer <= 3) agregar({ ...base, urgente: true, detalle: `${quien} no ha respondido y vence ${cuandoEs(p.valido_hasta!, hoy)}.` });
      else if (p.visto_at && dias >= 2) agregar({ ...base, urgente: false, detalle: `${quien} lo abrió ${cuandoEs(diaEnChile(p.visto_at), hoy)} y no ha respondido.` });
      else if (!p.visto_at && dias >= 3) agregar({ ...base, urgente: false, detalle: `${quien} no lo ha abierto. Lo enviaste ${cuandoEs(enviado, hoy)}.` });
    } else if (p.estado === 'borrador') {
      agregar({ ...base, urgente: false, detalle: `Borrador para ${quien}, por ${pesos(p.totales.aPagar)}. Falta enviarlo.`, accion: 'Terminar' });
    }
  }

  for (const p of d.proyectos) {
    const href = `/admin/proyectos/${p.id}`;
    const quien = p.client?.name ?? 'Sin cliente';
    const saldo = saldoDe(p);
    const aceptado = d.presupuestos
      .filter((x) => x.project_id === p.id && x.estado === 'aceptado')
      .reduce((t, x) => t + valorDe(x.totales), 0);

    if (aceptado > 0 && p.amount_clp !== null && aceptado !== p.amount_clp) {
      agregar({ clave: `v${p.id}`, urgente: false, tema: 'plata', titulo: p.name, detalle: `El presupuesto aceptado suma ${pesos(aceptado)} y el proyecto dice ${pesos(p.amount_clp)}.`, href, accion: 'Revisar valor' });
    }
    if (p.pagado === 0 && p.payment !== 'pending' && p.amount_clp !== 0) {
      agregar({ clave: `r${p.id}`, urgente: false, tema: 'plata', titulo: p.name, detalle: `Está marcado como «${p.payment === 'paid' ? 'Pagado' : 'Abono'}», pero no hay ningún pago registrado.`, href: `${href}#pagos`, accion: 'Registrar pago' });
    }
    if (saldo && (p.status === 'active' || p.status === 'finished')) {
      agregar({ clave: `c${p.id}`, urgente: true, tema: 'plata', titulo: `Cobrar ${pesos(saldo)} a ${quien}`, detalle: `${p.name} ya está entregado.`, href: `${href}?avisar=recordatorio_pago`, accion: 'Recordar pago' });
    }
    if (p.status === 'in_progress' && p.delivery_date && p.delivery_date < hoy) {
      agregar({ clave: `e${p.id}`, urgente: true, tema: 'proyecto', titulo: p.name, detalle: `La entrega era ${cuandoEs(p.delivery_date, hoy)} (${fechaCorta(p.delivery_date)}).`, href, accion: 'Actualizar' });
    }
    if (p.maintenance_until && p.status !== 'finished') {
      const dias = diasEntre(hoy, p.maintenance_until);
      if (dias <= 30) {
        agregar({ clave: `m${p.id}`, urgente: dias <= 7, tema: 'mantencion', titulo: `Mantención de ${p.name}`, detalle: `${quien}: ${dias < 0 ? 'venció' : 'vence'} ${cuandoEs(p.maintenance_until, hoy)} (${fechaCorta(p.maintenance_until)}).`, href: `${href}?avisar=recordatorio_mantencion`, accion: 'Avisar' });
      }
    }
  }

  if (d.errores) {
    agregar({ clave: 'errores', urgente: false, tema: 'error', titulo: `${plural(d.errores, 'error', 'errores')} del sitio sin resolver`, detalle: 'Míralos y márcalos cuando estén arreglados.', href: '/admin/registro#errores', accion: 'Ver' });
  }
  return xs.sort((a, b) => Number(b.urgente) - Number(a.urgente));
}

/** Lo que falta completar para que los avisos y las cuentas funcionen. */
export function datosQueFaltan(proyectos: ProjectWithClient[], clientes: Client[]) {
  const de = (texto: string, xs: { nombre: string; href: string }[]) => ({ texto, xs });
  const p = (f: (x: ProjectWithClient) => boolean) => proyectos.filter(f).map((x) => ({ nombre: x.name, href: `/admin/proyectos/${x.id}` }));
  const c = (f: (x: Client) => boolean) => clientes.filter(f).map((x) => ({ nombre: x.name, href: `/admin/clientes/${x.id}` }));
  return [
    de('Proyectos sin valor: no se sabe cuánto falta cobrar', p((x) => x.amount_clp === null)),
    de('Sitios en línea sin fecha de mantención: no se avisa el vencimiento', p((x) => x.status === 'active' && !x.maintenance_until)),
    de('Clientes sin correo: no reciben avisos', c((x) => !x.email)),
    de('Clientes sin WhatsApp', c((x) => !x.whatsapp)),
    de('Clientes sin RUT: sale vacío en sus presupuestos', c((x) => !x.rut)),
  ].filter((g) => g.xs.length > 0);
}

export function resumenDePlata(d: { hoy: string; proyectos: ProjectWithClient[]; pagos: { fecha: string; monto: number }[]; presupuestos: { estado: EstadoPresupuesto; totales: Totales; valido_hasta: string | null }[] }) {
  const suma = (xs: number[]) => xs.reduce((t, x) => t + x, 0);
  const enEspera = d.presupuestos.filter((p) => p.estado === 'enviado' && !estaVencido(p));
  const conSaldo = d.proyectos.map(saldoDe).filter((s): s is number => Boolean(s));
  return {
    cobradoAnio: suma(d.pagos.filter((p) => p.fecha.startsWith(d.hoy.slice(0, 4))).map((p) => p.monto)),
    cobradoMes: suma(d.pagos.filter((p) => p.fecha.startsWith(d.hoy.slice(0, 7))).map((p) => p.monto)),
    porCobrar: suma(conSaldo),
    proyectosPorCobrar: conSaldo.length,
    enEspera: suma(enEspera.map((p) => p.totales.aPagar)),
    cuantosEnEspera: enEspera.length,
  };
}
