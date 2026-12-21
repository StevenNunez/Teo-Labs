'use client';

import { useState, useTransition } from 'react';
import { BellRing, Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { borradorRecordatorio, enviarRecordatorio } from './actions';

type Tipo = 'recordatorio_pago' | 'recordatorio_mantencion' | 'avance' | 'libre';

const TIPOS: { valor: Tipo; texto: string }[] = [
  { valor: 'recordatorio_pago', texto: 'Recordatorio de pago' },
  { valor: 'recordatorio_mantencion', texto: 'Mantención por vencer' },
  { valor: 'avance', texto: 'Avance del proyecto' },
  { valor: 'libre', texto: 'Mensaje libre' },
];

/**
 * Recordatorio por correo al cliente de un proyecto. El panel propone el texto
 * segun el tipo; se puede editar todo antes de enviar. Copia a hola@teolabs.app.
 */
export default function RecordatorioDialog({ projectId, nombre }: { projectId: string; nombre: string }) {
  const { toast } = useToast();
  const [abierto, setAbierto] = useState(false);
  const [pendiente, iniciar] = useTransition();
  const [tipo, setTipo] = useState<Tipo>('recordatorio_pago');
  const [para, setPara] = useState('');
  const [asunto, setAsunto] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [ultimo, setUltimo] = useState<string | null>(null);

  const cargar = (t: Tipo) =>
    iniciar(async () => {
      setTipo(t);
      const r = await borradorRecordatorio({ projectId, tipo: t });
      if (!r.ok) {
        toast({ variant: 'destructive', title: 'Error', description: r.message });
        return;
      }
      setPara((x) => x || r.para);
      setAsunto(r.asunto);
      setMensaje(r.mensaje);
      setUltimo(r.ultimo);
    });

  const enviar = () =>
    iniciar(async () => {
      const r = await enviarRecordatorio({ projectId, tipo, para, asunto, mensaje });
      if (!r.ok) {
        toast({ variant: 'destructive', title: 'No se envió', description: r.message });
        return;
      }
      toast({ title: 'Recordatorio enviado', description: `Llegó a ${para}, con copia a hola@teolabs.app.` });
      setAbierto(false);
    });

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        className="rounded-xl"
        title="Enviar recordatorio al cliente"
        onClick={() => {
          setAbierto(true);
          setPara('');
          cargar(tipo);
        }}
      >
        <BellRing className="h-4 w-4 mr-2" /> Avisar
      </Button>
      <Dialog open={abierto} onOpenChange={setAbierto}>
        <DialogContent className="sm:max-w-lg rounded-2xl">
          <DialogHeader>
            <DialogTitle>Avisar al cliente</DialogTitle>
            <DialogDescription>{nombre} · con copia a hola@teolabs.app</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {TIPOS.map((t) => (
                <Button
                  key={t.valor}
                  size="sm"
                  variant={tipo === t.valor ? 'default' : 'outline'}
                  className="rounded-full"
                  disabled={pendiente}
                  onClick={() => cargar(t.valor)}
                >
                  {t.texto}
                </Button>
              ))}
            </div>
            {ultimo && <p className="text-xs text-muted-foreground">Último aviso: {ultimo}</p>}
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">Para</span>
              <Input type="email" className="rounded-xl" value={para} onChange={(e) => setPara(e.target.value)} placeholder="correo@cliente.cl" />
            </label>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">Asunto</span>
              <Input className="rounded-xl" value={asunto} onChange={(e) => setAsunto(e.target.value)} />
            </label>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">Mensaje</span>
              <Textarea className="rounded-xl min-h-[180px]" value={mensaje} onChange={(e) => setMensaje(e.target.value)} />
            </label>
          </div>
          <DialogFooter>
            <Button variant="outline" className="rounded-xl" onClick={() => setAbierto(false)}>
              Cancelar
            </Button>
            <Button className="rounded-xl" disabled={pendiente || !para} onClick={enviar}>
              <Mail className="h-4 w-4 mr-2" /> {pendiente ? 'Enviando…' : 'Enviar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
