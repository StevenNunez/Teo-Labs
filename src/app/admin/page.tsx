import type { Metadata } from 'next';
import Link from 'next/link';
import {
  Banknote,
  CheckCircle2,
  ChevronRight,
  FileText,
  FolderKanban,
  Inbox,
  Plus,
  ShieldCheck,
  TriangleAlert,
  type LucideIcon,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Caja, Encabezado, NoSePudoLeer } from '@/components/panel/ui';
import { exigirSesion } from '@/lib/admin-guard';
import { contadoresDelPanel, listarClientes, listarPagos, listarProyectos } from '@/lib/admin-data';
import { listarPresupuestos } from '@/lib/presupuestos-datos';
import { fechaCorta, hoyEnChile } from '@/lib/fechas';
import { pesos } from '@/lib/presupuestos';
import { datosQueFaltan, queHacerHoy, resumenDePlata, type Pendiente } from '@/lib/panel-inicio';
import { cn } from '@/lib/utils';

/**
 * Inicio del panel: que hacer hoy y como va la plata. Todo se lee en el
 * servidor con la service_role key; al navegador solo llega lo ya dibujado.
 */

export const metadata: Metadata = { title: 'Inicio · Panel', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

const ICONO: Record<Pendiente['tema'], LucideIcon> = {
  plata: Banknote,
  presupuesto: FileText,
  proyecto: FolderKanban,
  mantencion: ShieldCheck,
  solicitud: Inbox,
  error: TriangleAlert,
};

function Cifra({ rotulo, valor, detalle, href }: { rotulo: string; valor: string; detalle: string; href: string }) {
  return (
    <Link href={href} className="rounded-2xl border bg-card p-4 transition-colors hover:border-primary/40 md:p-5">
      <div className="text-sm text-muted-foreground">{rotulo}</div>
      <div className="mt-1 font-headline text-2xl font-bold tabular-nums md:text-3xl">{valor}</div>
      <div className="mt-1 text-xs text-muted-foreground">{detalle}</div>
    </Link>
  );
}

export default async function PaginaInicio() {
  await exigirSesion();
  const [proyectos, clientes, pagos, presupuestos, contadores] = await Promise.all([
    listarProyectos(),
    listarClientes(),
    listarPagos(),
    listarPresupuestos(),
    contadoresDelPanel(),
  ]);

  const hoy = hoyEnChile();
  const saludo = new Date().toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'America/Santiago' });
  const encabezado = (
    <Encabezado titulo="Inicio" bajada={saludo.charAt(0).toUpperCase() + saludo.slice(1)}>
      <Button asChild variant="outline" className="h-11 rounded-xl bg-card">
        <Link href="/admin/proyectos/nuevo">
          <Plus /> Proyecto
        </Link>
      </Button>
      <Button asChild className="h-11 rounded-xl">
        <Link href="/admin/presupuestos/nuevo">
          <Plus /> Presupuesto
        </Link>
      </Button>
    </Encabezado>
  );

  const fallo = [proyectos, clientes, pagos].find((r) => !r.ok);
  if (fallo && !fallo.ok) return <>{encabezado}<NoSePudoLeer {...fallo} /></>;
  if (!presupuestos.ok) return <>{encabezado}<NoSePudoLeer falta={false} message={presupuestos.message} /></>;
  if (!proyectos.ok || !clientes.ok || !pagos.ok) return null;

  const pendientes = queHacerHoy({ hoy, proyectos: proyectos.data, presupuestos: presupuestos.presupuestos, ...contadores });
  const faltan = datosQueFaltan(proyectos.data, clientes.data);
  const plata = resumenDePlata({ hoy, proyectos: proyectos.data, pagos: pagos.data, presupuestos: presupuestos.presupuestos });
  const sinSaber = proyectos.data.filter((p) => p.amount_clp === null).length;

  return (
    <>
      {encabezado}
      <div className="grid gap-3 sm:grid-cols-3 md:gap-4">
        <Cifra
          rotulo={`Cobrado en ${hoy.slice(0, 4)}`}
          valor={pesos(plata.cobradoAnio)}
          detalle={pagos.data.length ? `${pesos(plata.cobradoMes)} este mes` : 'Todavía no hay pagos registrados'}
          href="/admin/proyectos"
        />
        <Cifra
          rotulo="Por cobrar"
          valor={pesos(plata.porCobrar)}
          detalle={sinSaber ? `Sin contar ${sinSaber} ${sinSaber === 1 ? 'proyecto' : 'proyectos'} sin valor` : `En ${plata.proyectosPorCobrar} ${plata.proyectosPorCobrar === 1 ? 'proyecto' : 'proyectos'}`}
          href="/admin/proyectos"
        />
        <Cifra
          rotulo="Presupuestos en espera"
          valor={pesos(plata.enEspera)}
          detalle={`${plata.cuantosEnEspera} ${plata.cuantosEnEspera === 1 ? 'enviado' : 'enviados'} sin respuesta`}
          href="/admin/presupuestos"
        />
      </div>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Caja titulo="Qué hacer hoy" sinMargen>
          {pendientes.length === 0 ? (
            <div className="flex items-center gap-3 p-5 text-sm">
              <CheckCircle2 className="h-5 w-5 text-green-600" /> No hay cobros, respuestas ni vencimientos pendientes.
            </div>
          ) : (
            <ul className="divide-y">
              {pendientes.map((p) => {
                const Icono = ICONO[p.tema];
                return (
                  <li key={p.clave}>
                    <Link href={p.href} className="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-muted/50 md:gap-4 md:px-5">
                      <span
                        className={cn(
                          'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
                          p.urgente ? 'bg-red-500/10 text-red-600 dark:text-red-400' : 'bg-primary/10 text-primary'
                        )}
                      >
                        <Icono className="h-5 w-5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium leading-snug">{p.titulo}</span>
                        <span className="mt-0.5 block text-sm text-muted-foreground">{p.detalle}</span>
                      </span>
                      <span className="hidden shrink-0 text-sm font-medium text-primary sm:block">{p.accion}</span>
                      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Caja>

        <div className="space-y-6">
          {pagos.data.length > 0 && (
            <Caja titulo="Últimos pagos" sinMargen>
              <ul className="divide-y">
                {pagos.data.slice(0, 5).map((p) => (
                  <li key={p.id}>
                    <Link href={`/admin/proyectos/${p.project_id}#pagos`} className="flex items-baseline justify-between gap-3 px-4 py-3 text-sm hover:bg-muted/50 md:px-5">
                      <span className="min-w-0">
                        <span className="block truncate font-medium">{p.project?.name}</span>
                        <span className="text-xs text-muted-foreground">{fechaCorta(p.fecha)}</span>
                      </span>
                      <span className="shrink-0 font-semibold tabular-nums text-green-700 dark:text-green-400">{pesos(p.monto)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Caja>
          )}
          {faltan.length > 0 && (
            <Caja titulo="Datos que faltan" sinMargen>
              <div className="divide-y">
                {faltan.map((g) => (
                  <details key={g.texto} className="group px-4 py-3 text-sm md:px-5">
                    <summary className="flex cursor-pointer list-none items-start justify-between gap-3">
                      <span>{g.texto}</span>
                      <span className="shrink-0 rounded-full bg-amber-500/15 px-2 text-xs font-bold leading-5 text-amber-700 dark:text-amber-400">
                        {g.xs.length}
                      </span>
                    </summary>
                    <ul className="mt-2">
                      {g.xs.map((x) => (
                        <li key={x.href}>
                          <Link href={x.href} className="flex min-h-10 items-center text-primary hover:underline">
                            {x.nombre}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </details>
                ))}
              </div>
            </Caja>
          )}
        </div>
      </div>
    </>
  );
}
