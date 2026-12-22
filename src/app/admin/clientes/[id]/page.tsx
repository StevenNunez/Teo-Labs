import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { MessageCircle, Plus } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Caja, Encabezado, NoSePudoLeer } from '@/components/panel/ui';
import { ListaAvisos, ListaPresupuestos } from '@/components/panel/listas';
import { exigirSesion } from '@/lib/admin-guard';
import { cargarCliente } from '@/lib/admin-data';
import { listarPresupuestos } from '@/lib/presupuestos-datos';
import { enlaceWhatsapp } from '@/lib/montos';
import { pesos } from '@/lib/presupuestos';
import { ESTILO_PROYECTO, PROJECT_STATUS_LABELS, saldoDe } from '@/lib/admin-types';
import FormularioCliente from './formulario';

export const metadata: Metadata = { title: 'Cliente', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function PaginaCliente({ params }: { params: Promise<{ id: string }> }) {
  await exigirSesion();
  const { id } = await params;
  const volver = { href: '/admin/clientes', texto: 'Clientes' };
  if (id === 'nuevo') {
    return (
      <div className="max-w-2xl">
        <Encabezado titulo="Nuevo cliente" volver={volver} />
        <FormularioCliente />
      </div>
    );
  }

  const [r, presupuestos] = await Promise.all([cargarCliente(id), listarPresupuestos({ client_id: id })]);
  if (!r.ok) return <><Encabezado titulo="Cliente" volver={volver} /><NoSePudoLeer {...r} /></>;
  if (!r.data) notFound();
  const { cliente, proyectos, avisos } = r.data;
  const suyos = presupuestos.ok ? presupuestos.presupuestos : [];
  const debe = proyectos.reduce((t, p) => t + (saldoDe(p) ?? 0), 0);

  return (
    <>
      <Encabezado titulo={cliente.name} volver={volver} bajada={debe > 0 ? `Le falta pagar ${pesos(debe)}` : undefined}>
        {cliente.whatsapp && (
          <Button asChild variant="outline" className="h-11 rounded-xl bg-card">
            <a
              href={enlaceWhatsapp(cliente.whatsapp, `Hola${cliente.contact_name ? ` ${cliente.contact_name.split(' ')[0]}` : ''}, `)}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle className="text-[#25D366]" /> WhatsApp
            </a>
          </Button>
        )}
        <Button asChild className="h-11 rounded-xl">
          <Link href={`/admin/presupuestos/nuevo?cliente=${cliente.id}`}>
            <Plus /> Presupuesto
          </Link>
        </Button>
      </Encabezado>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <FormularioCliente key={JSON.stringify(cliente)} cliente={cliente} sePuedeEliminar={!proyectos.length && presupuestos.ok && !suyos.length} />
        <div className="min-w-0 space-y-6">
          <Caja
            titulo="Proyectos"
            sinMargen
            accion={
              <Button asChild size="icon" variant="ghost" className="rounded-xl" title="Nuevo proyecto para este cliente">
                <Link href={`/admin/proyectos/nuevo?cliente=${cliente.id}`} aria-label="Nuevo proyecto para este cliente">
                  <Plus />
                </Link>
              </Button>
            }
          >
            {proyectos.length ? (
              <ul className="divide-y">
                {proyectos.map((p) => {
                  const saldo = saldoDe(p);
                  return (
                    <li key={p.id}>
                      <Link href={`/admin/proyectos/${p.id}`} className="block px-4 py-3 text-sm hover:bg-muted/50 md:px-5">
                        <span className="flex items-start justify-between gap-3">
                          <span className="font-medium leading-snug">{p.name}</span>
                          <Badge className={`shrink-0 ${ESTILO_PROYECTO[p.status]}`}>{PROJECT_STATUS_LABELS[p.status]}</Badge>
                        </span>
                        <span className="mt-1 block text-xs text-muted-foreground">
                          Avance {p.progress}%{saldo ? ` · Debe ${pesos(saldo)}` : ''}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="p-4 text-sm text-muted-foreground md:px-5">Todavía no tiene proyectos.</p>
            )}
          </Caja>
          {suyos.length > 0 && (
            <Caja titulo="Presupuestos" sinMargen>
              <ListaPresupuestos presupuestos={suyos} />
            </Caja>
          )}
          <Caja titulo="Correos enviados" sinMargen>
            <ListaAvisos avisos={avisos} />
          </Caja>
        </div>
      </div>
    </>
  );
}
