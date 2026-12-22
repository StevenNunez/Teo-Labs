'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Caja, Campo, inputCls, selectCls } from '@/components/panel/ui';
import { MontoInput, useAvisoSinGuardar } from '@/components/panel/formularios';
import { PROJECT_STATUS_LABELS, PROJECT_TYPES, type Client, type ProjectStatus, type ProjectWithClient } from '@/lib/admin-types';
import { crearProyecto, guardarProyecto } from '../../actions';

const NUEVO = 'nuevo';

const desde = (p?: ProjectWithClient) => ({
  client_id: p?.client_id ?? '',
  name: p?.name ?? '',
  type: p?.type ?? 'Web Corporativa',
  status: (p?.status ?? 'in_progress') as ProjectStatus,
  progress: p?.progress ?? 0,
  current_step: p?.current_step ?? '',
  next_milestone: p?.next_milestone ?? '',
  delivery_date: p?.delivery_date ?? '',
  maintenance_until: p?.maintenance_until ?? '',
  amount_clp: p?.amount_clp != null ? String(p.amount_clp) : '',
  prototype_url: p?.prototype_url ?? '',
  notes: p?.notes ?? '',
  avisos_automaticos: p?.avisos_automaticos ?? true,
});
type Datos = ReturnType<typeof desde>;

/** Alta y edicion de los datos del proyecto. Etapas y pagos van aparte y se guardan solos. */
export default function FormularioProyecto({
  clientes,
  proyecto,
  clienteInicial,
}: {
  clientes: Client[];
  proyecto?: ProjectWithClient;
  clienteInicial?: string;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [pendiente, iniciar] = useTransition();
  const [cambios, setCambios] = useState(false);
  const guardado = desde(proyecto);
  const [f, setF] = useState({
    ...guardado,
    client_id: proyecto?.client_id ?? clientes.find((c) => c.id === clienteInicial)?.id ?? (clientes.length ? '' : NUEVO),
  });
  // Las etapas, los pagos o el valor pueden cambiar en la base mientras esto esta
  // abierto: se toma solo lo que cambio alla, sin pisar lo que se esta escribiendo.
  const previo = useRef(guardado);
  const firma = JSON.stringify(guardado);
  useEffect(() => {
    const ahora: Datos = JSON.parse(firma);
    const nuevos = Object.entries(ahora).filter(([k, v]) => v !== previo.current[k as keyof Datos]);
    previo.current = ahora;
    if (nuevos.length) setF((x) => ({ ...x, ...Object.fromEntries(nuevos) }));
  }, [firma]);
  const [nuevo, setNuevo] = useState({ name: '', contact_name: '', email: '', whatsapp: '' });
  useAvisoSinGuardar(cambios && !pendiente);

  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => {
    setF((x) => ({ ...x, [k]: v }));
    setCambios(true);
  };
  const setCliente = (k: keyof typeof nuevo) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setNuevo((x) => ({ ...x, [k]: e.target.value }));
    setCambios(true);
  };
  const texto = (k: 'name' | 'current_step' | 'next_milestone' | 'delivery_date' | 'maintenance_until' | 'prototype_url') => ({
    className: inputCls,
    value: f[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => set(k, e.target.value),
  });

  const guardar = (e: React.FormEvent) => {
    e.preventDefault();
    iniciar(async () => {
      const r = proyecto
        ? await guardarProyecto({ ...f, id: proyecto.id })
        : await crearProyecto({ ...f, client_id: f.client_id === NUEVO ? null : f.client_id || null, cliente: f.client_id === NUEVO ? nuevo : null });
      if (!r.ok) {
        toast({ variant: 'destructive', title: 'No se guardó', description: r.message });
        return;
      }
      setCambios(false);
      toast({ title: proyecto ? 'Proyecto guardado' : 'Proyecto creado' });
      if ('id' in r) router.replace(`/admin/proyectos/${r.id}`);
    });
  };

  return (
    <form onSubmit={guardar} noValidate>
      <Caja titulo="Datos del proyecto">
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo etiqueta="Cliente" className="sm:col-span-2">
            <select className={selectCls} value={f.client_id} onChange={(e) => set('client_id', e.target.value)}>
              <option value="" disabled>
                Elige un cliente
              </option>
              {!proyecto && <option value={NUEVO}>+ Cliente nuevo</option>}
              {clientes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </Campo>
          {!proyecto && f.client_id === NUEVO && (
            <div className="grid gap-4 rounded-2xl border border-dashed p-4 sm:col-span-2 sm:grid-cols-2">
              <Campo etiqueta="Nombre del cliente">
                <Input className={inputCls} placeholder="Ej: Inka Burger" value={nuevo.name} onChange={setCliente('name')} />
              </Campo>
              <Campo etiqueta="Persona de contacto">
                <Input className={inputCls} value={nuevo.contact_name} onChange={setCliente('contact_name')} />
              </Campo>
              <Campo etiqueta="Correo">
                <Input type="email" className={inputCls} value={nuevo.email} onChange={setCliente('email')} />
              </Campo>
              <Campo etiqueta="WhatsApp">
                <Input type="tel" className={inputCls} placeholder="+56 9 …" value={nuevo.whatsapp} onChange={setCliente('whatsapp')} />
              </Campo>
            </div>
          )}
          <Campo etiqueta="Nombre del proyecto" className="sm:col-span-2">
            <Input {...texto('name')} placeholder="Ej: Sitio web Clínica Dental" />
          </Campo>
          <Campo etiqueta="Tipo">
            <select className={selectCls} value={f.type} onChange={(e) => set('type', e.target.value)}>
              {[...new Set([...PROJECT_TYPES, f.type])].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </Campo>
          <Campo etiqueta="Estado">
            <select className={selectCls} value={f.status} onChange={(e) => set('status', e.target.value as ProjectStatus)}>
              {Object.entries(PROJECT_STATUS_LABELS).map(([v, t]) => (
                <option key={v} value={v}>
                  {t}
                </option>
              ))}
            </select>
          </Campo>
          <Campo etiqueta="Valor total" ayuda="Lo que se cobra por todo el proyecto. Con 0 queda como sin costo.">
            <MontoInput valor={f.amount_clp} onCambio={(v) => set('amount_clp', v)} placeholder="850.000" />
          </Campo>
          <Campo etiqueta="Entrega estimada" ayuda="El cliente la ve en su seguimiento.">
            <Input type="date" {...texto('delivery_date')} />
          </Campo>
          <Campo etiqueta="Mantención hasta" ayuda="Avisamos al cliente un mes antes, una semana antes y al vencer.">
            <Input type="date" {...texto('maintenance_until')} />
          </Campo>
          {proyecto && (
            <label className="flex min-h-11 items-center justify-between gap-3 self-start rounded-xl border px-3 py-2 sm:mt-[26px]">
              <span className="text-sm font-medium">Avisos automáticos por correo</span>
              <Switch checked={f.avisos_automaticos} onCheckedChange={(v) => set('avisos_automaticos', v)} />
            </label>
          )}
          <Campo etiqueta="Enlace del prototipo (opcional)" className="sm:col-span-2">
            <Input type="url" {...texto('prototype_url')} placeholder="https://" />
          </Campo>
          {proyecto && (
            <details className="sm:col-span-2">
              <summary className="flex min-h-10 cursor-pointer items-center text-sm font-medium text-primary">
                Ajustar a mano el avance que ve el cliente
              </summary>
              <div className="mt-2 grid gap-4 rounded-2xl bg-muted/50 p-4 sm:grid-cols-2">
                <p className="text-sm text-muted-foreground sm:col-span-2">
                  Normalmente sale de las etapas. Lo que escribas aquí se reemplaza la próxima vez que guardes las etapas.
                </p>
                <label className="block space-y-1.5 sm:col-span-2">
                  <span className="text-sm font-medium">Avance: {f.progress}%</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={f.progress}
                    onChange={(e) => set('progress', Number(e.target.value))}
                    className="h-8 w-full accent-[hsl(var(--primary))]"
                  />
                </label>
                <Campo etiqueta="Trabajando en">
                  <Input {...texto('current_step')} />
                </Campo>
                <Campo etiqueta="Lo que viene">
                  <Input {...texto('next_milestone')} />
                </Campo>
              </div>
            </details>
          )}
          <Campo etiqueta="Notas internas" ayuda="El cliente no las ve." className="sm:col-span-2">
            <Textarea className="min-h-[90px] rounded-xl" value={f.notes} onChange={(e) => set('notes', e.target.value)} />
          </Campo>
        </div>
        <div className="mt-5 flex items-center justify-end gap-3">
          {cambios && proyecto && <span className="text-sm text-amber-700 dark:text-amber-400">Cambios sin guardar</span>}
          <Button type="submit" className="h-11 rounded-xl" disabled={pendiente || (Boolean(proyecto) && !cambios)}>
            <Save /> {pendiente ? 'Guardando…' : proyecto ? 'Guardar' : 'Crear proyecto'}
          </Button>
        </div>
      </Caja>
    </form>
  );
}
