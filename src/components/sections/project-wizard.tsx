'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  AlertCircle,
  Boxes,
  Brain,
  Building2,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Send,
  ShoppingCart,
  Smartphone,
  Users,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import { WhatsAppIcon } from '@/components/layout/whatsapp-button';
import { track } from '@/components/layout/analytics';
import { reportarError } from '@/lib/errores';
import { leerOrigen } from '@/lib/origen-visita';
import {
  EVENTO_COTIZAR,
  PLAZOS,
  TIPOS,
  celular,
  celularLegible,
  esquemaCotizacion,
  nombreDeTipo,
  preguntaDeValor,
  tomarEleccion,
  type Cotizacion,
  type TipoCotizacion,
} from '@/lib/cotizacion';

/**
 * "Cotiza tu proyecto", en 3 pasos. Las preguntas, los planes y la validacion
 * viven en lib/cotizacion; la solicitud la recibe /api/solicitud.
 *
 * - La segunda pregunta cambia con la primera: quien quiere una web elige un
 *   plan con precio, no un rango hasta "mas de $2.000.000".
 * - Si llega desde "Cotizar" de un plan, parte con eso ya contestado.
 * - Si el envio falla no se pierde nada: lo escrito sigue ahi, y se puede
 *   mandar lo mismo por WhatsApp.
 */
const ICONOS: Record<TipoCotizacion, typeof Building2> = {
  web: Building2,
  tienda: ShoppingCart,
  agente: Brain,
  crm: Users,
  erp: Boxes,
  app: Smartphone,
};

const CAMPOS: Record<number, (keyof Cotizacion)[]> = {
  1: ['tipo'],
  2: ['valor', 'plazo'],
  3: ['nombre', 'whatsapp', 'correo', 'mensaje'],
};
const PASOS = 3;
const VACIO: Cotizacion = { tipo: '', valor: '', plazo: '', nombre: '', whatsapp: '', correo: '', mensaje: '' };

const porWhatsapp = (d: Cotizacion) =>
  `https://wa.me/56930938222?text=${encodeURIComponent(
    [
      `Hola Teo Labs! Soy ${d.nombre.trim()} y quiero cotizar: ${nombreDeTipo(d.tipo)}.`,
      `${d.valor}. Plazo: ${d.plazo.toLowerCase()}.`,
      d.mensaje?.trim(),
    ]
      .filter(Boolean)
      .join('\n'),
  )}`;

function Opcion({ elegida, onClick, children }: { elegida: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={elegida}
      onClick={onClick}
      className={cn(
        'flex min-h-14 items-center justify-between gap-3 rounded-xl border-2 p-4 text-left text-sm font-semibold transition-colors',
        elegida ? 'border-primary bg-primary/5' : 'border-border/50 hover:border-primary/40',
      )}
    >
      <span>{children}</span>
      {elegida && <Check className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />}
    </button>
  );
}

function Aviso({ id, children }: { id?: string; children?: React.ReactNode }) {
  if (!children) return null;
  return (
    <p id={id} role="alert" className="flex items-start gap-2 text-sm font-semibold text-destructive">
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      {children}
    </p>
  );
}

export default function ProjectWizard() {
  const [paso, setPaso] = useState(1);
  const [enviada, setEnviada] = useState<Cotizacion | null>(null);
  const [fallo, setFallo] = useState<string | null>(null);
  const raiz = useRef<HTMLDivElement>(null);
  const trampa = useRef<HTMLInputElement>(null);
  // El mismo id en cada reintento: si el primero si llego, no queda repetida.
  const idSolicitud = useRef<string | null>(null);

  const {
    register,
    watch,
    setValue,
    getValues,
    trigger,
    handleSubmit,
    reset,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<Cotizacion>({ resolver: zodResolver(esquemaCotizacion), defaultValues: VACIO });
  const d = watch();

  /**
   * Cambia de paso y deja la pregunta a la vista. En celular las tarjetas del
   * paso 1 son altas: al tocar la ultima, la pregunta siguiente quedaba arriba,
   * fuera de la pantalla.
   */
  const irA = useCallback((n: number) => {
    setPaso(n);
    requestAnimationFrame(() => {
      const r = raiz.current;
      if (!r) return;
      const { top } = r.getBoundingClientRect();
      if (top < 90 || top > window.innerHeight * 0.6) r.scrollIntoView({ block: 'start', behavior: 'smooth' });
      r.querySelector<HTMLElement>('[data-titulo]')?.focus({ preventScroll: true });
    });
  }, []);

  // Lo elegido en una tarjeta de plan, en esta pagina o en otra.
  useEffect(() => {
    const tomar = () => {
      const e = tomarEleccion();
      if (!e) return;
      setEnviada(null);
      setFallo(null);
      clearErrors();
      setValue('tipo', e.tipo);
      setValue('valor', e.valor ?? '');
      // Sin mover la pantalla: de eso se encarga el enlace.
      setPaso(2);
    };
    tomar();
    window.addEventListener(EVENTO_COTIZAR, tomar);
    return () => window.removeEventListener(EVENTO_COTIZAR, tomar);
  }, [clearErrors, setValue]);

  const elegirTipo = (tipo: TipoCotizacion) => {
    // Un plan de web no sirve para una tienda.
    if (tipo !== getValues('tipo')) setValue('valor', '');
    setValue('tipo', tipo);
    clearErrors();
    track('wizard_step', { paso: 2, tipo: nombreDeTipo(tipo) });
    irA(2);
  };
  const elegir = (campo: 'valor' | 'plazo', v: string) => {
    setValue(campo, v);
    clearErrors(campo);
  };

  const siguiente = async () => {
    if (!(await trigger(CAMPOS[paso]))) {
      // Tan importante como el avance: dice que pregunta esta frenando gente.
      track('wizard_step_bloqueado', { paso });
      return;
    }
    track('wizard_step', { paso: paso + 1, tipo: nombreDeTipo(getValues('tipo')) });
    irA(paso + 1);
  };

  const enviar = async (datos: Cotizacion) => {
    setFallo(null);
    try {
      idSolicitud.current ??= crypto.randomUUID();
      const r = await fetch('/api/solicitud', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...datos, id: idSolicitud.current, origen: leerOrigen(), sitio: trampa.current?.value }),
        signal: AbortSignal.timeout(25_000),
      });
      if (!r.ok) {
        const { mensaje } = (await r.json().catch(() => ({}))) as { mensaje?: string };
        track('lead_error', { codigo: r.status });
        setFallo(mensaje ?? 'No pudimos recibir tu solicitud.');
        return;
      }
      idSolicitud.current = null;
      track('lead_enviado', { tipo: nombreDeTipo(datos.tipo), presupuesto: datos.valor, plazo: datos.plazo });
      setEnviada(datos);
      reset(VACIO);
      irA(1);
    } catch (e) {
      track('lead_error');
      reportarError('cotiza-tu-proyecto', e);
      setFallo('No pudimos conectarnos. Revisa tu internet e inténtalo de nuevo.');
    }
  };

  if (enviada) {
    return (
      <div ref={raiz} className="scroll-mt-32 py-6 text-center">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-brand-green/15">
          <CheckCircle2 className="h-8 w-8 text-brand-green" aria-hidden="true" />
        </div>
        <h3 data-titulo tabIndex={-1} className="text-3xl font-bold outline-none">
          Recibimos tu solicitud
        </h3>
        <p className="mx-auto mt-3 max-w-md text-muted-foreground">
          Te escribe una persona en menos de 48 horas al <strong className="whitespace-nowrap text-foreground">{celularLegible(enviada.whatsapp)}</strong> o a{' '}
          <strong className="[overflow-wrap:anywhere] text-foreground">{enviada.correo.trim()}</strong>.
        </p>
        <dl className="mx-auto mt-6 max-w-md divide-y divide-border rounded-2xl border border-border text-left text-sm">
          {[
            ['Necesitas', nombreDeTipo(enviada.tipo)],
            ['Plan o presupuesto', enviada.valor],
            ['Plazo', enviada.plazo],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 px-4 py-3">
              <dt className="shrink-0 text-muted-foreground">{k}</dt>
              <dd className="text-right font-semibold">{v}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Button asChild className="h-12 rounded-2xl px-6 font-semibold">
            <a href={porWhatsapp(enviada)} target="_blank" rel="noopener noreferrer">
              <WhatsAppIcon className="mr-2 h-5 w-5" /> Adelantar por WhatsApp
            </a>
          </Button>
          <Button variant="outline" className="h-12 rounded-2xl px-6 font-semibold" onClick={() => setEnviada(null)}>
            Cotizar otra cosa
          </Button>
        </div>
      </div>
    );
  }

  const pregunta = d.tipo ? preguntaDeValor(d.tipo as TipoCotizacion) : null;
  const titulo = 'text-xl font-bold outline-none';
  const error = (c: keyof Cotizacion) => errors[c]?.message;
  // Si el telefono lo completa con +56 9, se deja solo lo que falta.
  const ordenarCelular = (e: React.FocusEvent<HTMLInputElement>) => {
    const n = celular(e.target.value);
    if (n.length === 8) setValue('whatsapp', n.replace(/^(\d{4})/, '$1 '));
  };
  const campo = (c: 'nombre' | 'whatsapp' | 'correo' | 'mensaje') => ({
    id: `wiz-${c}`,
    'aria-invalid': Boolean(errors[c]),
    'aria-describedby': errors[c] ? `wiz-${c}-error` : undefined,
    ...register(c),
  });

  return (
    <div ref={raiz} className="scroll-mt-32 space-y-8">
      <div className="space-y-4">
        <div className="flex items-end justify-between">
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
            Paso {paso} de {PASOS}
          </span>
          <span className="text-xs font-medium text-muted-foreground">
            {['Menos de 1 minuto', 'Ya casi', 'Último paso'][paso - 1]}
          </span>
        </div>
        <Progress aria-label={`Paso ${paso} de ${PASOS}`} value={(paso / PASOS) * 100} className="h-2 bg-muted/50" />
      </div>

      {/* Un formulario de verdad: Enter avanza, y en el ultimo paso envia. */}
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (isSubmitting) return;
          if (paso < PASOS) void siguiente();
          else void handleSubmit(enviar)(e);
        }}
      >
        <div key={paso} className="min-h-[340px] animate-in fade-in duration-300">
          {paso === 1 && (
            <div className="space-y-4">
              <h3 data-titulo tabIndex={-1} className={titulo}>¿Qué necesitas?</h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {TIPOS.map((t) => {
                  const Icono = ICONOS[t.id];
                  const elegida = d.tipo === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      aria-pressed={elegida}
                      onClick={() => elegirTipo(t.id)}
                      className={cn(
                        'group flex items-center gap-4 rounded-2xl border-2 p-4 text-left transition-colors sm:p-5',
                        elegida ? 'border-primary bg-primary/5' : 'border-border/50 hover:border-primary/40 hover:bg-muted/30',
                      )}
                    >
                      <span
                        className={cn(
                          'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors',
                          elegida ? 'bg-primary text-white' : 'bg-muted text-muted-foreground group-hover:text-primary',
                        )}
                      >
                        <Icono className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span>
                        <span className="block text-sm font-bold leading-tight">{t.nombre}</span>
                        <span className="mt-0.5 block text-xs text-muted-foreground">{t.ayuda}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
              <Aviso>{error('tipo')}</Aviso>
            </div>
          )}

          {paso === 2 && pregunta && (
            <div className="space-y-8">
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  Cotizas: <strong className="text-foreground">{nombreDeTipo(d.tipo)}</strong>
                </p>
                <h3 data-titulo tabIndex={-1} className={titulo}>
                  {pregunta.titulo}
                  {!pregunta.opciones[0].includes('IVA') && (
                    <span className="text-sm font-medium text-muted-foreground"> (sin IVA)</span>
                  )}
                </h3>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {pregunta.opciones.map((v) => (
                    <Opcion key={v} elegida={d.valor === v} onClick={() => elegir('valor', v)}>
                      {v}
                    </Opcion>
                  ))}
                </div>
                <Aviso>{error('valor')}</Aviso>
              </div>
              <div className="space-y-3">
                <h3 className={titulo}>¿Para cuándo?</h3>
                <div className="grid grid-cols-2 gap-2">
                  {PLAZOS.map((v) => (
                    <Opcion key={v} elegida={d.plazo === v} onClick={() => elegir('plazo', v)}>
                      {v}
                    </Opcion>
                  ))}
                </div>
                <Aviso>{error('plazo')}</Aviso>
              </div>
            </div>
          )}

          {paso === 3 && (
            <div className="space-y-5">
              <div className="space-y-1">
                <h3 data-titulo tabIndex={-1} className={titulo}>¿Dónde te contactamos?</h3>
                <p className="text-sm text-muted-foreground">
                  {nombreDeTipo(d.tipo)} · {d.valor} · {d.plazo}
                </p>
              </div>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="wiz-nombre" className="text-sm font-semibold">Nombre</Label>
                  <Input autoComplete="name" placeholder="Juan Pérez" className="h-12 rounded-xl text-base" {...campo('nombre')} />
                  <Aviso id="wiz-nombre-error">{error('nombre')}</Aviso>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="wiz-whatsapp" className="text-sm font-semibold">WhatsApp</Label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-base font-semibold text-muted-foreground">+56 9</span>
                    <Input type="tel" inputMode="tel" autoComplete="tel" placeholder="1234 5678" className="h-12 rounded-xl pl-[4.25rem] text-base" {...campo('whatsapp')} onBlur={ordenarCelular} />
                  </div>
                  <Aviso id="wiz-whatsapp-error">{error('whatsapp')}</Aviso>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="wiz-correo" className="text-sm font-semibold">Correo</Label>
                <Input type="email" autoComplete="email" placeholder="juan@empresa.cl" className="h-12 rounded-xl text-base" {...campo('correo')} />
                <Aviso id="wiz-correo-error">{error('correo')}</Aviso>
              </div>
              <div className="space-y-2">
                <Label htmlFor="wiz-mensaje" className="text-sm font-semibold">
                  Cuéntanos un poco más <span className="font-normal text-muted-foreground">(opcional)</span>
                </Label>
                <Textarea placeholder="A qué se dedica tu empresa y qué te gustaría resolver" className="min-h-[110px] rounded-xl text-base" {...campo('mensaje')} />
                <Aviso id="wiz-mensaje-error">{error('mensaje')}</Aviso>
              </div>
              {/* Trampa para robots: una persona no la ve ni llega con el teclado. */}
              <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
                <input ref={trampa} type="text" name="sitio" tabIndex={-1} autoComplete="off" />
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Usamos tus datos solo para responderte.{' '}
                <Link href="/privacidad" target="_blank" className="underline underline-offset-2 hover:text-foreground">
                  Política de privacidad
                </Link>
              </p>
            </div>
          )}
        </div>

        {fallo && paso === PASOS && (
          <div role="alert" className="mt-6 rounded-2xl border border-destructive/30 bg-destructive/5 p-4">
            <p className="text-sm font-semibold text-destructive">{fallo}</p>
            <p className="mt-1 text-sm text-muted-foreground">Lo que escribiste sigue aquí. También puedes mandarlo por WhatsApp:</p>
            <Button asChild variant="outline" className="mt-3 h-11 rounded-xl font-semibold">
              <a href={porWhatsapp(d)} target="_blank" rel="noopener noreferrer">
                <WhatsAppIcon className="mr-2 h-5 w-5" /> Enviar por WhatsApp
              </a>
            </Button>
          </div>
        )}

        <div className="mt-8 flex items-center justify-between border-t border-border/50 pt-6">
          <Button
            type="button"
            variant="ghost"
            onClick={() => irA(paso - 1)}
            disabled={isSubmitting}
            className={cn('h-12 rounded-2xl px-4 font-semibold', paso === 1 && 'invisible')}
          >
            <ChevronLeft className="mr-1 h-4 w-4" /> Atrás
          </Button>
          <Button type="submit" disabled={isSubmitting} className="h-14 rounded-2xl bg-primary px-8 text-base font-bold text-white">
            {isSubmitting ? (
              <><Loader2 className="mr-2 h-5 w-5 animate-spin" /> Enviando</>
            ) : paso < PASOS ? (
              <>Siguiente <ChevronRight className="ml-1 h-4 w-4" /></>
            ) : (
              <>Enviar <Send className="ml-2 h-5 w-5" /></>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
