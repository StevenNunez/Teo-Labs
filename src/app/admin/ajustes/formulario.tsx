'use client';

import { useState, useTransition } from 'react';
import { Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Caja, Campo, inputCls, selectCls } from '@/components/panel/ui';
import { useAvisoSinGuardar } from '@/components/panel/formularios';
import { lineasDeBanco, type DatosBanco } from '@/lib/banco';
import { guardarBanco } from '../actions';

const TIPOS = ['Cuenta corriente', 'Cuenta vista', 'Cuenta de ahorro'];
const VACIO: DatosBanco = { banco: '', tipo: TIPOS[0], numero: '', titular: '', rut: '', correo: '' };

export default function FormularioBanco({ datos }: { datos: DatosBanco | null }) {
  const { toast } = useToast();
  const [pendiente, iniciar] = useTransition();
  const [cambios, setCambios] = useState(false);
  const [f, setF] = useState<DatosBanco>(datos ?? VACIO);
  useAvisoSinGuardar(cambios && !pendiente);
  const poner = (k: keyof DatosBanco) => (e: { target: { value: string } }) => {
    setF((x) => ({ ...x, [k]: e.target.value }));
    setCambios(true);
  };
  const completo = Object.values(f).every((v) => v.trim());

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        iniciar(async () => {
          const r = await guardarBanco(f);
          if (!r.ok) {
            toast({ variant: 'destructive', title: 'No se guardó', description: r.message });
            return;
          }
          setCambios(false);
          toast({ title: 'Datos bancarios guardados', description: 'Ya salen en el PDF y en el enlace de cada presupuesto.' });
        });
      }}
    >
      <Caja titulo="Datos para transferir" bajada="El cliente los ve en su presupuesto. Revisa bien el número: ahí te van a depositar.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo etiqueta="Banco">
            <Input className={inputCls} value={f.banco} onChange={poner('banco')} placeholder="Ej: Banco de Chile" />
          </Campo>
          <Campo etiqueta="Tipo de cuenta">
            <select className={selectCls} value={f.tipo} onChange={poner('tipo')}>
              {TIPOS.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </Campo>
          <Campo etiqueta="Número de cuenta">
            <Input className={inputCls} inputMode="numeric" autoComplete="off" value={f.numero} onChange={poner('numero')} />
          </Campo>
          <Campo etiqueta="Titular">
            <Input className={inputCls} value={f.titular} onChange={poner('titular')} placeholder="Ej: TEO LABS SpA" />
          </Campo>
          <Campo etiqueta="RUT del titular">
            <Input className={inputCls} value={f.rut} onChange={poner('rut')} placeholder="76.123.456-7" />
          </Campo>
          <Campo etiqueta="Correo para el comprobante">
            <Input className={inputCls} type="email" value={f.correo} onChange={poner('correo')} />
          </Campo>
        </div>
        {completo && (
          <div className="mt-5 rounded-xl bg-muted/60 p-4 text-sm">
            <p className="mb-1 text-xs text-muted-foreground">Así lo ve el cliente</p>
            {lineasDeBanco(f).map((l, i) => (
              <p key={i} className={i === 0 ? 'font-semibold' : undefined}>
                {l}
              </p>
            ))}
          </div>
        )}
        <div className="mt-5 flex justify-end">
          <Button type="submit" className="h-11 rounded-xl" disabled={pendiente || !cambios}>
            <Save /> {pendiente ? 'Guardando…' : 'Guardar'}
          </Button>
        </div>
      </Caja>
    </form>
  );
}
