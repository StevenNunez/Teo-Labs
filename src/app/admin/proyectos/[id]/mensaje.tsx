'use client';

import { useCallback, useEffect, useRef, useState, useTransition } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Loader2, Mail, MessageCircle, Send, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { generateStatusReport, type StatusReportInput } from '@/ai/flows/generate-status-report';
import { Campo, inputCls } from '@/components/panel/ui';
import { enlaceWhatsapp, telefonoWhatsapp } from '@/lib/montos';
import { borradorMensaje, enviarMensaje } from '../../actions';

export type TipoMensaje = 'recordatorio_pago' | 'recordatorio_mantencion' | 'avance' | 'libre';

const TIPOS: { valor: TipoMensaje; texto: string }[] = [
  { valor: 'avance', texto: 'Avance' },
  { valor: 'recordatorio_pago', texto: 'Pago' },
  { valor: 'recordatorio_mantencion', texto: 'Mantención' },
  { valor: 'libre', texto: 'Libre' },
];

/**
 * Escribirle al cliente, por correo o por WhatsApp. El panel (o la IA) propone
 * el texto y siempre se puede cambiar antes de enviar.
 */
export default function Mensaje({
  projectId,
  nombre,
  datosIa,
  abrirCon,
}: {
  projectId: string;
  nombre: string;
  datosIa: StatusReportInput;
  /** Llega desde "Que hacer hoy": abre el dialogo con ese mensaje listo. */
  abrirCon?: TipoMensaje;
}) {
  const { toast } = useToast();
  const router = useRouter();
  const ruta = usePathname();
  const [abierto, setAbierto] = useState(false);
  const [tipo, setTipo] = useState<TipoMensaje>('avance');
  const [cargando, setCargando] = useState(false);
  const [redactando, setRedactando] = useState(false);
  const [enviando, iniciar] = useTransition();
  const [d, setD] = useState({ para: '', whatsapp: '', asunto: '', mensaje: '', enlace: '', ultimo: null as string | null });
  // Si se cambia de tipo mientras carga, gana el ultimo que se toco.
  const pedido = useRef(0);

  const cargar = useCallback(
    async (t: TipoMensaje) => {
      const n = ++pedido.current;
      setTipo(t);
      setCargando(true);
      const r = await borradorMensaje({ projectId, tipo: t }).catch(() => null);
      if (n !== pedido.current) return;
      setCargando(false);
      if (!r?.ok) {
        toast({ variant: 'destructive', title: 'No se pudo preparar el mensaje', description: r?.message ?? 'Revisa la conexión.' });
        return;
      }
      setD((x) => ({ ...r, para: x.para || r.para }));
    },
    [projectId, toast]
  );
  const abrir = useCallback(
    (t: TipoMensaje) => {
      setD((x) => ({ ...x, para: '' }));
      setAbierto(true);
      void cargar(t);
    },
    [cargar]
  );

  useEffect(() => {
    if (!abrirCon) return;
    abrir(abrirCon);
    router.replace(ruta, { scroll: false });
  }, [abrirCon, abrir, router, ruta]);

  const conIa = async () => {
    setRedactando(true);
    try {
      const { message } = await generateStatusReport(datosIa);
      setD((x) => ({ ...x, mensaje: message.trim() }));
    } catch {
      toast({ variant: 'destructive', title: 'La IA no respondió', description: 'Puedes usar el texto propuesto o intentar en un momento.' });
    } finally {
      setRedactando(false);
    }
  };

  const enviar = () =>
    iniciar(async () => {
      const r = await enviarMensaje({ projectId, tipo, para: d.para, asunto: d.asunto, mensaje: d.mensaje });
      if (!r.ok) {
        toast({ variant: 'destructive', title: 'No se envió', description: r.message });
        return;
      }
      toast({ title: 'Correo enviado', description: `A ${d.para}, con copia a hola@teolabs.app.` });
      setAbierto(false);
    });

  const ocupado = cargando || redactando || enviando;
  const telefono = telefonoWhatsapp(d.whatsapp);
  return (
    <>
      <Button className="h-11 rounded-xl" onClick={() => abrir('avance')}>
        <Send /> Escribir al cliente
      </Button>
      <Dialog open={abierto} onOpenChange={setAbierto}>
        <DialogContent className="max-h-[92dvh] overflow-y-auto rounded-2xl sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Escribir al cliente</DialogTitle>
            <DialogDescription>{nombre}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-4 gap-1 rounded-xl bg-muted p-1" role="group" aria-label="Tipo de mensaje">
              {TIPOS.map((t) => (
                <button
                  key={t.valor}
                  type="button"
                  aria-pressed={tipo === t.valor}
                  disabled={enviando || redactando}
                  onClick={() => cargar(t.valor)}
                  className={`h-10 rounded-lg text-xs font-medium sm:text-sm ${tipo === t.valor ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground'}`}
                >
                  {t.texto}
                </button>
              ))}
            </div>
            <Campo etiqueta="Mensaje">
              <Textarea
                className="min-h-[200px] rounded-xl"
                value={cargando ? 'Preparando el mensaje…' : d.mensaje}
                disabled={cargando || redactando}
                onChange={(e) => setD({ ...d, mensaje: e.target.value })}
              />
            </Campo>
            <div className="flex flex-wrap items-center justify-between gap-2">
              {tipo === 'avance' && (
                <Button variant="outline" className="rounded-xl" disabled={ocupado} onClick={conIa}>
                  {redactando ? <Loader2 className="animate-spin" /> : <Sparkles className="text-primary" />}
                  {redactando ? 'Redactando…' : 'Redactar con IA'}
                </Button>
              )}
              {d.ultimo && <p className="text-xs text-muted-foreground">Último correo: {d.ultimo}</p>}
            </div>

            <div className="space-y-3 rounded-2xl border p-4">
              <Campo etiqueta="Por correo">
                <Input type="email" className={inputCls} placeholder="correo@cliente.cl" value={d.para} onChange={(e) => setD({ ...d, para: e.target.value })} />
              </Campo>
              <Input aria-label="Asunto" className={inputCls} placeholder="Asunto" value={d.asunto} onChange={(e) => setD({ ...d, asunto: e.target.value })} />
              <Button className="h-11 w-full rounded-xl" disabled={ocupado || !d.para || !d.mensaje} onClick={enviar}>
                {enviando ? <Loader2 className="animate-spin" /> : <Mail />} {enviando ? 'Enviando…' : 'Enviar correo'}
              </Button>
            </div>
            <div className="space-y-2">
              {/* Es un enlace de verdad y no un window.open: los navegadores bloquean los que se abren solos. */}
              <Button asChild={!ocupado} variant="outline" className="h-11 w-full rounded-xl" disabled={ocupado}>
                {ocupado ? (
                  <span><MessageCircle /> Abrir en WhatsApp</span>
                ) : (
                  <a href={enlaceWhatsapp(d.whatsapp, `${d.mensaje.trim()}\n\nSeguimiento: ${d.enlace}`)} target="_blank" rel="noopener noreferrer">
                    <MessageCircle className="text-[#25D366]" /> Abrir en WhatsApp
                  </a>
                )}
              </Button>
              <p className="text-center text-xs text-muted-foreground">
                {telefono ? `Al +${telefono}, con el enlace de su seguimiento.` : 'Este cliente no tiene WhatsApp guardado: eliges el contacto al abrirlo.'}
              </p>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
