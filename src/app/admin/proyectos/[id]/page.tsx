import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ExternalLink, FileText, Plus } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Caja, Encabezado, NoSePudoLeer } from '@/components/panel/ui';
import { ListaAvisos, ListaPresupuestos } from '@/components/panel/listas';
import { exigirSesion } from '@/lib/admin-guard';
import { cargarProyecto, listarClientes } from '@/lib/admin-data';
import { listarPresupuestos } from '@/lib/presupuestos-datos';
import { hoyEnChile } from '@/lib/fechas';
import { ESTILO_PROYECTO, PROJECT_STATUS_LABELS } from '@/lib/admin-types';
import FormularioProyecto from './formulario';
import Etapas from './etapas';
import Pagos from './pagos';
import Mensaje, { type TipoMensaje } from './mensaje';

export const metadata: Metadata = { title: 'Proyecto', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

const TIPOS: TipoMensaje[] = ['recordatorio_pago', 'recordatorio_mantencion', 'avance', 'libre'];

export default async function PaginaProyecto({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ avisar?: string; cliente?: string }>;
}) {
  await exigirSesion();
  const [{ id }, q] = await Promise.all([params, searchParams]);
  const volver = { href: '/admin/proyectos', texto: 'Proyectos' };

  if (id === 'nuevo') {
    const clientes = await listarClientes();
    return (
      <>
        <Encabezado titulo="Nuevo proyecto" bajada="Parte con cinco etapas, que después puedes cambiar." volver={volver} />
        {clientes.ok ? <FormularioProyecto clientes={clientes.data} clienteInicial={q.cliente} /> : <NoSePudoLeer {...clientes} />}
      </>
    );
  }

  const [r, clientes, presupuestos] = await Promise.all([cargarProyecto(id), listarClientes(), listarPresupuestos({ project_id: id })]);
  if (!r.ok) return <><Encabezado titulo="Proyecto" volver={volver} /><NoSePudoLeer {...r} /></>;
  if (!r.data) notFound();
  if (!clientes.ok) return <><Encabezado titulo="Proyecto" volver={volver} /><NoSePudoLeer {...clientes} /></>;

  const { proyecto, etapas, pagos, avisos } = r.data;
  const susPresupuestos = presupuestos.ok ? presupuestos.presupuestos : [];
  const aceptados = susPresupuestos.filter((p) => p.estado === 'aceptado');
  const presupuestado = aceptados.length ? aceptados.reduce((t, p) => t + p.totales.total + p.totales.iva, 0) : null;

  return (
    <>
      <Encabezado
        volver={volver}
        titulo={proyecto.name}
        bajada={
          <span className="flex flex-wrap items-center gap-2">
            <Badge className={ESTILO_PROYECTO[proyecto.status]}>{PROJECT_STATUS_LABELS[proyecto.status]}</Badge>
            <Link href={`/admin/clientes/${proyecto.client_id}`} className="hover:text-foreground hover:underline">
              {proyecto.client?.name}
            </Link>
          </span>
        }
      >
        <Button asChild variant="outline" className="h-11 rounded-xl bg-card">
          <a href={`/seguimiento/${proyecto.id}`} target="_blank" rel="noopener noreferrer">
            <ExternalLink /> Como lo ve el cliente
          </a>
        </Button>
        <Mensaje
          projectId={proyecto.id}
          nombre={proyecto.name}
          datosIa={{
            projectName: proyecto.name,
            clientName: proyecto.client?.contact_name || proyecto.client?.name || 'Cliente',
            progress: proyecto.progress,
            currentStep: proyecto.current_step || 'En desarrollo',
            nextMilestone: proyecto.next_milestone || 'Próxima entrega',
          }}
          abrirCon={TIPOS.find((t) => t === q.avisar)}
        />
      </Encabezado>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-6">
          <Etapas key={JSON.stringify(etapas)} projectId={proyecto.id} iniciales={etapas} />
          <FormularioProyecto clientes={clientes.data} proyecto={proyecto} />
        </div>
        <div className="min-w-0 space-y-6">
          <Pagos proyecto={proyecto} pagos={pagos} presupuestado={presupuestado} hoy={hoyEnChile()} />
          <Caja
            titulo="Presupuestos"
            sinMargen
            accion={
              <Button asChild size="icon" variant="ghost" className="rounded-xl" title="Nuevo presupuesto para este proyecto">
                <Link href={`/admin/presupuestos/nuevo?cliente=${proyecto.client_id}&proyecto=${proyecto.id}`} aria-label="Nuevo presupuesto para este proyecto">
                  <Plus />
                </Link>
              </Button>
            }
          >
            {susPresupuestos.length ? (
              <ListaPresupuestos presupuestos={susPresupuestos} />
            ) : (
              <p className="flex items-center gap-2 p-4 text-sm text-muted-foreground md:px-5">
                <FileText className="h-4 w-4" /> Sin presupuestos ligados.
              </p>
            )}
          </Caja>
          <Caja titulo="Correos enviados" sinMargen>
            <ListaAvisos avisos={avisos} />
          </Caja>
        </div>
      </div>
    </>
  );
}
