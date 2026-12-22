'use client';

import { useState, useTransition } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import { Caja, Campo, inputCls, selectCls } from '@/components/panel/ui';
import { BotonConfirmar, MontoInput } from '@/components/panel/formularios';
import { fechaCorta } from '@/lib/fechas';
import { pesos } from '@/lib/presupuestos';
import { MEDIOS_DE_PAGO, saldoDe, type Pago, type ProjectWithClient } from '@/lib/admin-types';
import { cn } from '@/lib/utils';
import { eliminarPago, registrarPago, usarValorDePresupuestos } from '../../actions';

export default function Pagos({
  proyecto,
  pagos,
  presupuestado,
  hoy,
}: {
  proyecto: ProjectWithClient;
  pagos: Pago[];
  /** Lo que suman sus presupuestos aceptados, si tiene. */
  presupuestado: number | null;
  hoy: string;
}) {
  const { toast } = useToast();
  const [pendiente, iniciar] = useTransition();
  const [abierto, setAbierto] = useState(false);
  const vacio = { monto: '', fecha: hoy, medio: MEDIOS_DE_PAGO[0] as string, nota: '' };
  const [f, setF] = useState(vacio);

  const valor = proyecto.amount_clp;
  const saldo = saldoDe(proyecto);
  const sinRegistrar = proyecto.pagado === 0 && proyecto.payment !== 'pending' && valor !== 0;
  const hacer = (accion: () => Promise<{ ok: true } | { ok: false; message: string }>, listo: string, despues?: () => void) =>
    iniciar(async () => {
      const r = await accion();
      if (!r.ok) toast({ variant: 'destructive', title: 'No se guardó', description: r.message });
      else {
        toast({ title: listo });
        despues?.();
      }
    });

  return (
    <Caja
      titulo={<span id="pagos" className="scroll-mt-24">Pagos</span>}
      accion={
        !abierto && (
          <Button variant="outline" className="rounded-xl" onClick={() => { setF(vacio); setAbierto(true); }}>
            <Plus /> Registrar
          </Button>
        )
      }
    >
      <div className="space-y-4">
        {valor === null ? (
          <p className="text-sm text-muted-foreground">
            Falta el valor total del proyecto: escríbelo en sus datos para saber cuánto queda por cobrar.
            {proyecto.pagado > 0 && ` Ya se recibieron ${pesos(proyecto.pagado)}.`}
          </p>
        ) : valor === 0 ? (
          <p className="text-sm text-muted-foreground">Proyecto sin costo.</p>
        ) : (
          <div>
            <div className="text-sm text-muted-foreground">{saldo === 0 ? 'Pagado completo' : 'Falta cobrar'}</div>
            <div className={cn('font-headline text-2xl font-bold tabular-nums', saldo === 0 && 'text-green-700 dark:text-green-400')}>
              {saldo === null ? 'Por confirmar' : pesos(saldo === 0 ? valor : saldo)}
            </div>
            <Progress value={Math.min(100, (100 * proyecto.pagado) / valor)} className="mt-2 h-1.5" aria-label="Pagado" />
            <div className="mt-1.5 text-xs tabular-nums text-muted-foreground">
              Recibido {pesos(proyecto.pagado)} de {pesos(valor)}
              {proyecto.pagado > valor && ` · ${pesos(proyecto.pagado - valor)} de más`}
            </div>
          </div>
        )}
        {sinRegistrar && (
          <p className="rounded-xl bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-300">
            Está marcado como «{proyecto.payment === 'paid' ? 'Pagado' : 'Abono'}», pero no hay ningún pago registrado. Regístralo para que las cuentas cuadren.
          </p>
        )}
        {presupuestado !== null && presupuestado !== valor && (
          <div className="space-y-2 rounded-xl bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-300">
            <p>Los presupuestos aceptados suman {pesos(presupuestado)}{valor !== null && `, y el proyecto dice ${pesos(valor)}`}.</p>
            <Button
              variant="outline"
              className="h-auto min-h-10 whitespace-normal rounded-xl bg-card text-foreground"
              disabled={pendiente}
              onClick={() => hacer(() => usarValorDePresupuestos(proyecto.id), 'Valor actualizado')}
            >
              Usar {pesos(presupuestado)} como valor total
            </Button>
          </div>
        )}

        {abierto && (
          <form
            noValidate
            className="space-y-3 rounded-2xl bg-muted/50 p-4"
            onSubmit={(e) => {
              e.preventDefault();
              hacer(() => registrarPago({ ...f, projectId: proyecto.id }), 'Pago registrado', () => setAbierto(false));
            }}
          >
            <Campo etiqueta="Monto recibido">
              <MontoInput autoFocus valor={f.monto} onCambio={(monto) => setF({ ...f, monto })} placeholder={saldo ? pesos(saldo).slice(1) : ''} />
            </Campo>
            <div className="grid grid-cols-2 gap-3">
              <Campo etiqueta="Fecha">
                <Input type="date" max={hoy} className={inputCls} value={f.fecha} onChange={(e) => setF({ ...f, fecha: e.target.value })} />
              </Campo>
              <Campo etiqueta="Medio">
                <select className={selectCls} value={f.medio} onChange={(e) => setF({ ...f, medio: e.target.value })}>
                  {MEDIOS_DE_PAGO.map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </select>
              </Campo>
            </div>
            <Campo etiqueta="Nota (opcional)">
              <Input className={inputCls} placeholder="Ej: anticipo 50 %" value={f.nota} onChange={(e) => setF({ ...f, nota: e.target.value })} />
            </Campo>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" className="h-11 rounded-xl" onClick={() => setAbierto(false)}>
                Cancelar
              </Button>
              <Button type="submit" className="h-11 rounded-xl" disabled={pendiente || !f.monto}>
                {pendiente ? 'Guardando…' : 'Guardar pago'}
              </Button>
            </div>
          </form>
        )}

        {pagos.length > 0 && (
          <ul className="divide-y border-t">
            {pagos.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                <span className="min-w-0">
                  <span className="font-semibold tabular-nums">{pesos(p.monto)}</span>
                  <span className="block text-xs text-muted-foreground">
                    {fechaCorta(p.fecha)}
                    {p.medio ? ` · ${p.medio}` : ''}
                    {p.nota ? ` · ${p.nota}` : ''}
                  </span>
                </span>
                <BotonConfirmar
                  variant="ghost"
                  size="icon"
                  className="shrink-0"
                  aria-label="Eliminar este pago"
                  pregunta="¿Eliminar?"
                  disabled={pendiente}
                  onConfirmar={() => hacer(() => eliminarPago(p.id), 'Pago eliminado')}
                >
                  <Trash2 className="text-muted-foreground" />
                </BotonConfirmar>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Caja>
  );
}
