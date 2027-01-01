'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { FileText, Inbox, Mail, MessageCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Caja, Vacio } from '@/components/panel/ui';
import { coincide, Filtro } from '@/components/panel/filtro';
import { cuandoEs, diaEnChile, fechaCorta } from '@/lib/fechas';
import { enlaceWhatsapp } from '@/lib/montos';
import { ESTADO_SOLICITUD, type EstadoSolicitud, type Solicitud } from '@/lib/admin-types';
import { convertirSolicitud, guardarSolicitud } from '../actions';

const ESTILO: Record<EstadoSolicitud, string> = {
  nueva: 'bg-primary/10 text-primary border-primary/20 hover:bg-primary/10',
  contactada: 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20 hover:bg-amber-500/10',
  convertida: 'bg-green-500/10 text-green-700 dark:text-green-400 border-green-500/20 hover:bg-green-500/10',
  descartada: 'bg-muted text-muted-foreground border-border hover:bg-muted',
};

function Ficha({ s }: { s: Solicitud }) {
  const router = useRouter();
  const { toast } = useToast();
  const [pendiente, iniciar] = useTransition();
  const [notas, setNotas] = useState(s.notas ?? '');
  const d = s.project_details ?? {};
  const saludo = `Hola ${s.name.split(' ')[0]}, te escribimos de Teo Labs por tu solicitud${d.type ? ` (${d.type})` : ''}. `;

  const guardar = (estado: EstadoSolicitud, listo: string) =>
    iniciar(async () => {
      const r = await guardarSolicitud({ id: s.id, estado, notas });
      toast(r.ok ? { title: listo } : { variant: 'destructive', title: 'No se guardó', description: r.message });
    });

  return (
    <Caja>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-headline text-lg font-semibold">{s.name}</h2>
          <p className="text-sm text-muted-foreground">
            {fechaCorta(s.created_at)} ({cuandoEs(diaEnChile(s.created_at))})
          </p>
        </div>
        <Badge className={`shrink-0 ${ESTILO[s.estado]}`}>{ESTADO_SOLICITUD[s.estado]}</Badge>
      </div>
      <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
        {([['Necesita', d.type], ['Plan o presupuesto', d.budget], ['Plazo', d.timeline], ['Llegó desde', d.origen]] as const).map(
          ([k, v]) =>
            v && (
              <div key={k}>
                <dt className="text-xs text-muted-foreground">{k}</dt>
                <dd className="font-medium">{v}</dd>
              </div>
            )
        )}
      </dl>
      {d.message && <p className="mt-3 whitespace-pre-line rounded-xl bg-muted/60 p-3 text-sm">{d.message}</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        {s.whatsapp && (
          <Button asChild variant="outline" className="h-11 rounded-xl">
            <a href={enlaceWhatsapp(s.whatsapp, saludo)} target="_blank" rel="noopener noreferrer">
              <MessageCircle className="text-[#25D366]" /> WhatsApp
            </a>
          </Button>
        )}
        {s.email && (
          <Button asChild variant="outline" className="h-11 rounded-xl">
            <a href={`mailto:${s.email}?subject=${encodeURIComponent('Tu proyecto con Teo Labs')}&body=${encodeURIComponent(saludo)}`}>
              <Mail /> Correo
            </a>
          </Button>
        )}
        {s.client_id ? (
          <Button variant="outline" className="h-11 rounded-xl" onClick={() => router.push(`/admin/clientes/${s.client_id}`)}>
            Ver cliente
          </Button>
        ) : (
          <Button
            className="h-11 rounded-xl"
            disabled={pendiente}
            onClick={() =>
              iniciar(async () => {
                const r = await convertirSolicitud(s.id);
                if (!r.ok) toast({ variant: 'destructive', title: 'No se pudo convertir', description: r.message });
                else router.push(`/admin/presupuestos/nuevo?cliente=${r.clienteId}`);
              })
            }
          >
            <FileText /> Crear cliente y presupuesto
          </Button>
        )}
      </div>
      <div className="mt-4 space-y-2 border-t pt-4">
        <Textarea
          aria-label={`Notas sobre ${s.name}`}
          className="min-h-[60px] rounded-xl"
          placeholder="Notas internas: qué conversaron, cuándo volver a llamar…"
          value={notas}
          onChange={(e) => setNotas(e.target.value)}
        />
        <div className="flex flex-wrap justify-end gap-2">
          {notas !== (s.notas ?? '') && (
            <Button className="rounded-xl" disabled={pendiente} onClick={() => guardar(s.estado, 'Nota guardada')}>
              Guardar nota
            </Button>
          )}
          {s.estado === 'nueva' && (
            <Button variant="outline" className="rounded-xl" disabled={pendiente} onClick={() => guardar('contactada', 'Marcada como contactada')}>
              Ya la contacté
            </Button>
          )}
          {(s.estado === 'nueva' || s.estado === 'contactada') && (
            <Button variant="ghost" className="rounded-xl text-muted-foreground" disabled={pendiente} onClick={() => guardar('descartada', 'Solicitud descartada')}>
              Descartar
            </Button>
          )}
          {s.estado === 'descartada' && (
            <Button variant="outline" className="rounded-xl" disabled={pendiente} onClick={() => guardar('contactada', 'Solicitud recuperada')}>
              Recuperar
            </Button>
          )}
        </div>
      </div>
    </Caja>
  );
}

export default function ListaSolicitudes({ solicitudes }: { solicitudes: Solicitud[] }) {
  const [busqueda, setBusqueda] = useState('');
  const [estado, setEstado] = useState<EstadoSolicitud | 'todas'>('todas');
  if (!solicitudes.length) {
    return (
      <Caja>
        <Vacio icono={Inbox} titulo="Todavía no llegan solicitudes">
          Cuando alguien complete el cotizador de la web, aparece aquí además de llegar a tu correo.
        </Vacio>
      </Caja>
    );
  }
  const cuantas = (e: EstadoSolicitud) => solicitudes.filter((s) => s.estado === e).length;
  const visibles = solicitudes.filter(
    (s) => (estado === 'todas' || s.estado === estado) && coincide(busqueda, s.name, s.email, s.project_details?.type, s.project_details?.message, s.project_details?.origen)
  );
  return (
    <>
      <Filtro
        busqueda={busqueda}
        onBusqueda={setBusqueda}
        placeholder="Buscar solicitud"
        elegida={estado}
        onElegir={setEstado}
        opciones={[
          { valor: 'todas' as const, texto: 'Todas', cuantos: solicitudes.length },
          ...(Object.keys(ESTADO_SOLICITUD) as EstadoSolicitud[]).filter(cuantas).map((e) => ({ valor: e, texto: ESTADO_SOLICITUD[e], cuantos: cuantas(e) })),
        ]}
      />
      <div className="space-y-4">
        {visibles.map((s) => (
          <Ficha key={s.id} s={s} />
        ))}
        {!visibles.length && <p className="p-6 text-center text-sm text-muted-foreground">Ninguna solicitud calza con la búsqueda.</p>}
      </div>
    </>
  );
}
