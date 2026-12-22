'use client';

import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowDown,
  ArrowUp,
  BookMarked,
  BookmarkPlus,
  Check,
  Copy,
  Download,
  Eye,
  Link2,
  Mail,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import {
  COLOR_ESTADO,
  ESTADO_PRESUPUESTO,
  IMPUESTO_TEXTO,
  calcularTotales,
  fechaCorta,
  numeroPresupuesto,
  pesos,
  type ClienteDePresupuesto,
  type EstadoPresupuesto,
  type Impuesto,
  type FuncionCatalogo,
  type PresupuestoCompleto,
} from '@/lib/presupuestos';
import { cambiarEstado, enviarPresupuesto, guardarPresupuesto, nuevoEnlace } from '../actions';
import { DialogoFuncion, SelectorDeCatalogo, type BorradorFuncion } from '../catalogo-ui';

type Item = { clave: string; titulo: string; detalle: string; monto: string; pagado: boolean };

const claveNueva = () => Math.random().toString(36).slice(2);
const selectCls =
  'flex h-10 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

function Campo({ etiqueta, ayuda, children }: { etiqueta: string; ayuda?: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium">{etiqueta}</span>
      {children}
      {ayuda && <span className="block text-xs text-muted-foreground">{ayuda}</span>}
    </label>
  );
}

export default function Editor({
  inicial,
  tieneEnlace,
  clientes,
  proyectos,
  vigenciaPorDefecto,
  catalogo,
}: {
  inicial: PresupuestoCompleto | null;
  tieneEnlace: boolean;
  clientes: ClienteDePresupuesto[];
  proyectos: { id: string; name: string; client_id: string }[];
  vigenciaPorDefecto: string;
  catalogo: FuncionCatalogo[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [pendiente, iniciar] = useTransition();

  const [clientId, setClientId] = useState(inicial?.client_id ?? '');
  const [projectId, setProjectId] = useState(inicial?.project_id ?? '');
  const [titulo, setTitulo] = useState(inicial?.titulo ?? '');
  const [introduccion, setIntroduccion] = useState(inicial?.introduccion ?? '');
  const [impuesto, setImpuesto] = useState<Impuesto>(inicial?.impuesto ?? 'ninguno');
  const [validoHasta, setValidoHasta] = useState(inicial?.valido_hasta ?? vigenciaPorDefecto);
  const [plazo, setPlazo] = useState(inicial?.plazo ?? '');
  const [formaPago, setFormaPago] = useState(
    inicial?.forma_pago ?? '50 % al aceptar y 50 % contra entrega, por transferencia bancaria.',
  );
  const [condiciones, setCondiciones] = useState(inicial?.condiciones ?? '');
  const [items, setItems] = useState<Item[]>(
    inicial?.items.length
      ? inicial.items.map((i) => ({
          clave: claveNueva(),
          titulo: i.titulo,
          detalle: i.detalle ?? '',
          monto: String(i.monto),
          pagado: i.pagado,
        }))
      : [{ clave: claveNueva(), titulo: '', detalle: '', monto: '', pagado: false }],
  );
  const [cambios, setCambios] = useState(false);
  const [envio, setEnvio] = useState<{ abierto: boolean; para: string; mensaje: string }>({
    abierto: false,
    para: '',
    mensaje: '',
  });
  const [enlace, setEnlace] = useState<string | null>(null);
  const [selector, setSelector] = useState(false);
  const [borradorFuncion, setBorradorFuncion] = useState<BorradorFuncion | null>(null);
  const categorias = useMemo(() => [...new Set(catalogo.map((f) => f.categoria))], [catalogo]);

  const itemVacio = (i: Item) => !i.titulo.trim() && !i.detalle.trim() && !i.monto;
  const agregarDelCatalogo = (elegidas: FuncionCatalogo[]) => {
    const nuevos = elegidas.map((f) => ({
      clave: claveNueva(),
      titulo: f.titulo,
      detalle: f.detalle ?? '',
      monto: String(f.monto),
      pagado: false,
    }));
    // Las filas en blanco no se quedan colgando entre los items del catalogo.
    setItems((xs) => [...xs.filter((x) => !itemVacio(x)), ...nuevos]);
    setCambios(true);
  };
  /** Guarda el item en el catalogo; si ya hay uno con el mismo titulo, lo actualiza. */
  const guardarEnCatalogo = (it: Item) => {
    const existente = catalogo.find((f) => f.titulo.trim().toLowerCase() === it.titulo.trim().toLowerCase());
    setBorradorFuncion({
      id: existente?.id ?? null,
      categoria: existente?.categoria ?? categorias[0] ?? 'Sitio web',
      titulo: it.titulo.trim(),
      detalle: it.detalle.trim(),
      monto: String(Math.max(0, Number(it.monto) || 0)),
    });
  };

  const marcar = <T,>(fn: (v: T) => void) => (v: T) => {
    fn(v);
    setCambios(true);
  };

  const cliente = clientes.find((c) => c.id === clientId) ?? null;
  const proyectosDelCliente = proyectos.filter((p) => !clientId || p.client_id === clientId);
  const totales = useMemo(
    () => calcularTotales(items.map((i) => ({ monto: Number(i.monto) || 0, pagado: i.pagado })), impuesto),
    [items, impuesto],
  );

  const setItem = (clave: string, cambio: Partial<Item>) => {
    setItems((xs) => xs.map((x) => (x.clave === clave ? { ...x, ...cambio } : x)));
    setCambios(true);
  };
  const mover = (i: number, d: -1 | 1) => {
    setItems((xs) => {
      const ys = [...xs];
      const j = i + d;
      if (j < 0 || j >= ys.length) return xs;
      [ys[i], ys[j]] = [ys[j], ys[i]];
      return ys;
    });
    setCambios(true);
  };

  const datos = () => ({
    id: inicial?.id ?? null,
    client_id: clientId || null,
    project_id: projectId || null,
    titulo,
    introduccion,
    impuesto,
    valido_hasta: validoHasta,
    plazo,
    forma_pago: formaPago,
    condiciones,
    items: items.map((i) => ({
      titulo: i.titulo,
      detalle: i.detalle,
      monto: Number(String(i.monto).replace(/[^\d-]/g, '')) || 0,
      pagado: i.pagado,
    })),
  });

  const guardar = (despues?: (id: string) => void) =>
    iniciar(async () => {
      const r = await guardarPresupuesto(datos());
      if (!r.ok) {
        toast({ variant: 'destructive', title: 'No se guardó', description: r.message });
        return;
      }
      setCambios(false);
      if (!inicial) {
        router.replace(`/admin/presupuestos/${r.id}`);
        toast({ title: 'Presupuesto creado' });
        return;
      }
      router.refresh();
      if (despues) despues(r.id);
      else toast({ title: 'Cambios guardados' });
    });

  const abrirEnvio = () => {
    const nombre = cliente?.contact_name?.split(' ')[0];
    setEnvio({
      abierto: true,
      para: cliente?.email ?? '',
      mensaje: `Hola${nombre ? ` ${nombre}` : ''},\n\nTe envío el presupuesto "${titulo}" con el detalle de cada ítem.\n\nDesde el botón de abajo lo puedes revisar y aceptar; el PDF también va adjunto. Cualquier duda, me respondes este correo.\n\n¡Saludos!`,
    });
  };

  const enviar = () =>
    iniciar(async () => {
      if (cambios) {
        const g = await guardarPresupuesto(datos());
        if (!g.ok) {
          toast({ variant: 'destructive', title: 'No se guardó', description: g.message });
          return;
        }
        setCambios(false);
      }
      const r = await enviarPresupuesto({ id: inicial!.id, para: envio.para, mensaje: envio.mensaje });
      if (!r.ok) {
        toast({ variant: 'destructive', title: 'No se envió', description: r.message });
        return;
      }
      setEnvio((e) => ({ ...e, abierto: false }));
      setEnlace(r.enlace);
      toast({ title: 'Presupuesto enviado', description: `Llegó a ${envio.para}, con copia a hola@teolabs.app.` });
      router.refresh();
    });

  const generarEnlace = () =>
    iniciar(async () => {
      const r = await nuevoEnlace(inicial!.id);
      if (!r.ok) {
        toast({ variant: 'destructive', title: 'Error', description: r.message });
        return;
      }
      setEnlace(r.enlace);
    });

  const estado = (e: EstadoPresupuesto) =>
    iniciar(async () => {
      const r = await cambiarEstado({ id: inicial!.id, estado: e });
      if (!r.ok) toast({ variant: 'destructive', title: 'Error', description: r.message });
      else router.refresh();
    });

  const whatsapp = (url: string) => {
    const tel = cliente?.whatsapp?.replace(/[^\d]/g, '') ?? '';
    const texto = `Hola${cliente?.contact_name ? ` ${cliente.contact_name.split(' ')[0]}` : ''}, te comparto el presupuesto "${titulo}". Lo puedes revisar y aceptar aquí: ${url}`;
    return `https://wa.me/${tel}?text=${encodeURIComponent(texto)}`;
  };

  return (
    <div className="mt-3 space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-3xl md:text-4xl font-bold font-headline tracking-tight">
              {inicial ? numeroPresupuesto(inicial.numero) : 'Nuevo presupuesto'}
            </h1>
            {inicial && <Badge className={COLOR_ESTADO[inicial.estado]}>{ESTADO_PRESUPUESTO[inicial.estado]}</Badge>}
          </div>
          {inicial && (
            <p className="text-sm text-muted-foreground mt-1">
              {inicial.enviado_at ? `Enviado el ${fechaCorta(inicial.enviado_at)}` : 'Sin enviar'}
              {inicial.visto_at ? ` · El cliente lo abrió el ${fechaCorta(inicial.visto_at)}` : ''}
              {inicial.aceptado_at ? ` · Aceptado el ${fechaCorta(inicial.aceptado_at)}` : ''}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => guardar()} disabled={pendiente} variant={cambios ? 'default' : 'outline'} className="rounded-xl">
            <Save className="h-4 w-4 mr-2" /> {cambios || !inicial ? 'Guardar' : 'Guardado'}
          </Button>
          {inicial && (
            <>
              <Button asChild variant="outline" className="rounded-xl" disabled={cambios}>
                <a href={`/admin/presupuestos/${inicial.id}/pdf`} target="_blank" rel="noopener noreferrer">
                  <Download className="h-4 w-4 mr-2" /> PDF
                </a>
              </Button>
              <Button asChild variant="outline" className="rounded-xl">
                <a href={`/admin/presupuestos/${inicial.id}/vista`} target="_blank" rel="noopener noreferrer">
                  <Eye className="h-4 w-4 mr-2" /> Como lo ve el cliente
                </a>
              </Button>
              <Button onClick={abrirEnvio} disabled={pendiente} className="rounded-xl">
                <Mail className="h-4 w-4 mr-2" /> Enviar por correo
              </Button>
            </>
          )}
        </div>
      </div>
      {cambios && inicial && (
        <p className="text-xs text-amber-600">Hay cambios sin guardar: el PDF y la vista del cliente muestran la última versión guardada.</p>
      )}

      {enlace && (
        <Card className="rounded-2xl border-green-200 bg-green-500/5">
          <CardContent className="p-4 space-y-3">
            <p className="text-sm font-medium">
              Enlace privado del cliente. Cualquier enlace anterior de este presupuesto dejó de funcionar.
            </p>
            <div className="flex flex-col sm:flex-row gap-2">
              <Input readOnly value={enlace} className="font-mono text-xs rounded-xl" />
              <Button
                variant="outline"
                className="rounded-xl"
                onClick={() => navigator.clipboard.writeText(enlace).then(() => toast({ title: 'Enlace copiado' }))}
              >
                <Copy className="h-4 w-4 mr-2" /> Copiar
              </Button>
              <Button asChild className="rounded-xl bg-[#25D366] hover:bg-[#1ebe5a] text-white">
                <a href={whatsapp(enlace)} target="_blank" rel="noopener noreferrer">WhatsApp</a>
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Cliente y titulo */}
      <Card className="rounded-2xl border-border/50 shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg font-headline">Para quién y qué</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <Campo etiqueta="Cliente" ayuda={cliente?.email ? `Correo: ${cliente.email}` : 'El cliente se crea desde el Centro de Mandos, con su proyecto.'}>
            <select
              className={selectCls}
              value={clientId}
              onChange={(e) => {
                marcar(setClientId)(e.target.value);
                setProjectId('');
              }}
            >
              <option value="">— Elige un cliente —</option>
              {clientes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </Campo>
          <Campo etiqueta="Proyecto (opcional)" ayuda="Si lo eliges, el presupuesto queda ligado a su seguimiento.">
            <select className={selectCls} value={projectId} onChange={(e) => marcar(setProjectId)(e.target.value)}>
              <option value="">— Sin proyecto —</option>
              {proyectosDelCliente.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </Campo>
          <div className="md:col-span-2">
            <Campo etiqueta="Título">
              <Input
                className="rounded-xl"
                value={titulo}
                placeholder="Ej: Ampliación del sitio web de Inka Burger"
                onChange={(e) => marcar(setTitulo)(e.target.value)}
              />
            </Campo>
          </div>
          <div className="md:col-span-2">
            <Campo etiqueta="Introducción" ayuda="El contexto en pocas líneas: qué se pidió y por qué se cotiza.">
              <Textarea
                className="rounded-xl min-h-[110px]"
                value={introduccion}
                onChange={(e) => marcar(setIntroduccion)(e.target.value)}
              />
            </Campo>
          </div>
        </CardContent>
      </Card>

      {/* Items */}
      <Card className="rounded-2xl border-border/50 shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-lg font-headline">Detalle</CardTitle>
          <span className="text-xs text-muted-foreground">Monto negativo = descuento</span>
        </CardHeader>
        <CardContent className="space-y-4">
          {items.map((it, i) => (
            <div key={it.clave} className={cn('rounded-2xl border p-4 space-y-3', it.pagado && 'bg-green-500/5 border-green-200')}>
              <div className="flex gap-3 items-start">
                <span className="mt-2.5 text-sm font-bold text-muted-foreground w-5">{i + 1}</span>
                <div className="flex-1 grid gap-3 md:grid-cols-[1fr_160px]">
                  <Input
                    className="rounded-xl font-medium"
                    placeholder="Título del ítem"
                    value={it.titulo}
                    onChange={(e) => setItem(it.clave, { titulo: e.target.value })}
                  />
                  <Input
                    className="rounded-xl text-right font-bold"
                    inputMode="numeric"
                    placeholder="$ 0"
                    value={it.monto}
                    onChange={(e) => setItem(it.clave, { monto: e.target.value.replace(/[^\d-]/g, '') })}
                  />
                  <Textarea
                    className="rounded-xl md:col-span-2 min-h-[70px] text-sm"
                    placeholder="Qué incluye (opcional)"
                    value={it.detalle}
                    onChange={(e) => setItem(it.clave, { detalle: e.target.value })}
                  />
                </div>
              </div>
              <div className="flex items-center justify-between pl-8">
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-green-600"
                    checked={it.pagado}
                    onChange={(e) => setItem(it.clave, { pagado: e.target.checked })}
                  />
                  Ya pagado
                </label>
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="rounded-xl"
                    title={
                      catalogo.some((f) => f.titulo.trim().toLowerCase() === it.titulo.trim().toLowerCase())
                        ? 'Actualizar en el catálogo'
                        : 'Guardar en el catálogo'
                    }
                    disabled={it.titulo.trim().length < 2}
                    onClick={() => guardarEnCatalogo(it)}
                  >
                    <BookmarkPlus className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" className="rounded-xl" onClick={() => mover(i, -1)} disabled={i === 0} title="Subir">
                    <ArrowUp className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" className="rounded-xl" onClick={() => mover(i, 1)} disabled={i === items.length - 1} title="Bajar">
                    <ArrowDown className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="rounded-xl text-red-500"
                    title="Quitar"
                    disabled={items.length === 1}
                    onClick={() => {
                      setItems((xs) => xs.filter((x) => x.clave !== it.clave));
                      setCambios(true);
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
          <div className="grid gap-2 sm:grid-cols-2">
            <Button variant="outline" className="rounded-xl border-primary/40 text-primary hover:bg-primary/5" onClick={() => setSelector(true)}>
              <BookMarked className="h-4 w-4 mr-2" /> Agregar desde el catálogo
            </Button>
            <Button
              variant="outline"
              className="rounded-xl border-dashed"
              onClick={() => {
                setItems((xs) => [...xs, { clave: claveNueva(), titulo: '', detalle: '', monto: '', pagado: false }]);
                setCambios(true);
              }}
            >
              <Plus className="h-4 w-4 mr-2" /> Ítem en blanco
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            ¿Escribiste una función que vas a volver a ofrecer? Guárdala con{' '}
            <BookmarkPlus className="inline h-3.5 w-3.5 -mt-0.5" /> y queda en el catálogo para el próximo presupuesto.{' '}
            <a href="/admin/presupuestos/catalogo" className="underline underline-offset-2 hover:text-foreground">
              Ver el catálogo
            </a>
          </p>

          <div className="ml-auto max-w-sm space-y-1.5 pt-2 text-sm">
            <div className="flex justify-between"><span className="text-muted-foreground">Valor total</span><span>{pesos(totales.total)}</span></div>
            {totales.pagado !== 0 && (
              <div className="flex justify-between text-green-600"><span>Ya pagado</span><span>-{pesos(totales.pagado)}</span></div>
            )}
            {impuesto === 'mas_iva' && (
              <div className="flex justify-between"><span className="text-muted-foreground">IVA 19 %</span><span>{pesos(totales.iva)}</span></div>
            )}
            <div className="flex justify-between border-t pt-2 text-lg font-bold">
              <span>{totales.pagado ? 'Saldo por pagar' : 'Total'}</span>
              <span className="text-primary">{pesos(totales.aPagar)}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Condiciones */}
      <Card className="rounded-2xl border-border/50 shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg font-headline">Condiciones</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <Campo etiqueta="Válido hasta">
            <Input type="date" className="rounded-xl" value={validoHasta} onChange={(e) => marcar(setValidoHasta)(e.target.value)} />
          </Campo>
          <Campo etiqueta="IVA">
            <select className={selectCls} value={impuesto} onChange={(e) => marcar(setImpuesto)(e.target.value as Impuesto)}>
              {(Object.keys(IMPUESTO_TEXTO) as Impuesto[]).map((k) => (
                <option key={k} value={k}>
                  {IMPUESTO_TEXTO[k]}
                </option>
              ))}
            </select>
          </Campo>
          <Campo etiqueta="Plazo">
            <Input className="rounded-xl" value={plazo} placeholder="Ej: 10 días hábiles desde la aceptación" onChange={(e) => marcar(setPlazo)(e.target.value)} />
          </Campo>
          <Campo etiqueta="Forma de pago">
            <Input className="rounded-xl" value={formaPago} onChange={(e) => marcar(setFormaPago)(e.target.value)} />
          </Campo>
          <div className="md:col-span-2">
            <Campo etiqueta="Otras condiciones" ayuda="Lo que no incluye, comisiones de terceros, mantención, etc.">
              <Textarea className="rounded-xl min-h-[110px]" value={condiciones} onChange={(e) => marcar(setCondiciones)(e.target.value)} />
            </Campo>
          </div>
        </CardContent>
      </Card>

      {inicial && (
        <Card className="rounded-2xl border-border/50 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg font-headline">Estado y enlace</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {(['aceptado', 'rechazado', 'borrador'] as EstadoPresupuesto[])
              .filter((e) => e !== inicial.estado)
              .map((e) => (
                <Button key={e} variant="outline" className="rounded-xl" disabled={pendiente} onClick={() => estado(e)}>
                  {e === 'aceptado' && <Check className="h-4 w-4 mr-2" />}Marcar {ESTADO_PRESUPUESTO[e].toLowerCase()}
                </Button>
              ))}
            <Button variant="outline" className="rounded-xl" disabled={pendiente} onClick={generarEnlace}>
              <Link2 className="h-4 w-4 mr-2" /> {tieneEnlace ? 'Enlace nuevo para WhatsApp' : 'Crear enlace para WhatsApp'}
            </Button>
          </CardContent>
        </Card>
      )}

      <SelectorDeCatalogo
        abierto={selector}
        funciones={catalogo}
        titulosUsados={items.map((i) => i.titulo)}
        onCerrar={() => setSelector(false)}
        onAgregar={agregarDelCatalogo}
      />
      <DialogoFuncion borrador={borradorFuncion} categorias={categorias} onCerrar={() => setBorradorFuncion(null)} />

      <Dialog open={envio.abierto} onOpenChange={(abierto) => setEnvio((e) => ({ ...e, abierto }))}>
        <DialogContent className="sm:max-w-lg rounded-2xl">
          <DialogHeader>
            <DialogTitle>Enviar {inicial ? numeroPresupuesto(inicial.numero) : ''}</DialogTitle>
            <DialogDescription>
              Va con el PDF adjunto, un botón para que lo acepte y copia a hola@teolabs.app.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <Campo etiqueta="Para">
              <Input type="email" className="rounded-xl" value={envio.para} onChange={(e) => setEnvio((x) => ({ ...x, para: e.target.value }))} />
            </Campo>
            <Campo etiqueta="Mensaje">
              <Textarea className="rounded-xl min-h-[180px]" value={envio.mensaje} onChange={(e) => setEnvio((x) => ({ ...x, mensaje: e.target.value }))} />
            </Campo>
          </div>
          <DialogFooter>
            <Button variant="outline" className="rounded-xl" onClick={() => setEnvio((e) => ({ ...e, abierto: false }))}>
              Cancelar
            </Button>
            <Button className="rounded-xl" disabled={pendiente || !envio.para} onClick={enviar}>
              <Mail className="h-4 w-4 mr-2" /> {pendiente ? 'Enviando…' : 'Enviar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
