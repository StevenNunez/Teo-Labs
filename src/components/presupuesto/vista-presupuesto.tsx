import { CheckCircle2, Download } from 'lucide-react';
import { enlaceWhatsapp } from '@/lib/montos';
import BrandMark from '@/components/ui/brand-mark';
import {
  IMPUESTO_TEXTO,
  calcularTotales,
  estaVencido,
  fechaCorta,
  numeroPresupuesto,
  pesos,
  type PresupuestoCompleto,
} from '@/lib/presupuestos';

/**
 * El presupuesto tal como lo ve el cliente. Lo usan la pagina publica (con el
 * enlace privado) y la vista previa del panel, para que sean identicas.
 */
export default function VistaPresupuesto({
  pr,
  urlPdf,
  accion,
  banco = [],
}: {
  pr: PresupuestoCompleto;
  urlPdf: string;
  /** Datos para transferir (lineas), si estan configurados. */
  banco?: string[];
  /** El boton de aceptar (o el aviso de que ya se acepto). */
  accion?: React.ReactNode;
}) {
  const t = calcularTotales(pr.items, pr.impuesto);
  const aceptado = pr.estado === 'aceptado';
  // Una vez aceptado, que pase la fecha de vigencia ya no importa.
  const vencido = !aceptado && estaVencido(pr);
  const cerrado = vencido || pr.estado === 'rechazado';

  return (
    <article className="mx-auto max-w-3xl rounded-3xl border border-border/50 bg-card shadow-2xl overflow-hidden">
      <header className="bg-[#0B1026] text-white px-6 md:px-10 py-8">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BrandMark className="h-10 w-10" title="" />
            <div>
              <div className="font-wordmark tracking-wordmark text-xl font-bold">Teo Labs</div>
              <div className="text-xs text-white/60">Software a medida</div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-[11px] uppercase tracking-[0.2em] text-white/60">Presupuesto</div>
            <div className="font-mono font-bold">{numeroPresupuesto(pr.numero)}</div>
          </div>
        </div>
        <h1 className="mt-8 text-2xl md:text-3xl font-bold font-headline leading-tight">{pr.titulo}</h1>
        {pr.cliente && (
          <p className="mt-2 text-white/70">
            Para {pr.cliente.name}
            {pr.cliente.razon_social && pr.cliente.razon_social !== pr.cliente.name ? ` · ${pr.cliente.razon_social}` : ''}
            {pr.cliente.rut ? ` · RUT ${pr.cliente.rut}` : ''}
          </p>
        )}
      </header>
      <div className="h-1 bg-gradient-to-r from-[#2F4BFF] to-[#8A5CFF]" />

      <div className="px-6 md:px-10 py-8 space-y-8">
        {/* Lo que se paga, a la vista antes del detalle. */}
        <div className="flex flex-col gap-3 rounded-2xl border-l-4 border-[#2F4BFF] bg-muted/40 p-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
              {t.pagado ? 'Saldo por pagar' : 'Total a pagar'}
            </div>
            <div className="mt-1 text-3xl font-bold text-primary">{pesos(t.aPagar)}</div>
          </div>
          <div className="text-sm text-muted-foreground sm:text-right">
            <div>Valor total del proyecto {pesos(t.total)}</div>
            {t.pagado !== 0 && <div className="text-green-600">Ya pagado {pesos(t.pagado)}</div>}
            {pr.impuesto !== 'ninguno' && <div>{IMPUESTO_TEXTO[pr.impuesto]}</div>}
          </div>
        </div>

        {pr.introduccion && (
          <p className="whitespace-pre-line leading-relaxed text-muted-foreground">{pr.introduccion}</p>
        )}

        <ol className="divide-y divide-border/60 rounded-2xl border border-border/60">
          {pr.items.map((it, i) => (
            <li key={i} className="flex gap-4 p-4 md:p-5">
              <span className="mt-0.5 text-sm font-bold text-muted-foreground w-5 shrink-0">{i + 1}</span>
              <div className="flex-1 min-w-0">
                <div className="font-semibold">{it.titulo}</div>
                {it.detalle && <p className="mt-1 text-sm text-muted-foreground whitespace-pre-line">{it.detalle}</p>}
              </div>
              <div className="text-right shrink-0">
                <div className="font-bold">{pesos(it.monto)}</div>
                <div
                  className={
                    it.pagado
                      ? 'text-[11px] font-bold uppercase tracking-wider text-green-600'
                      : 'text-[11px] font-bold uppercase tracking-wider text-primary'
                  }
                >
                  {it.pagado ? 'Pagado' : it.monto < 0 ? 'Descuento' : 'Por pagar'}
                </div>
              </div>
            </li>
          ))}
        </ol>

        <div className="ml-auto max-w-xs space-y-1.5 text-sm">
          <div className="flex justify-between"><span className="text-muted-foreground">Valor total</span><span>{pesos(t.total)}</span></div>
          {t.pagado !== 0 && (
            <div className="flex justify-between text-green-600"><span>Ya pagado</span><span>-{pesos(t.pagado)}</span></div>
          )}
          {pr.impuesto === 'mas_iva' && (
            <>
              <div className="flex justify-between"><span className="text-muted-foreground">Saldo neto</span><span>{pesos(t.saldo)}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">IVA 19 %</span><span>{pesos(t.iva)}</span></div>
            </>
          )}
          <div className="flex justify-between border-t pt-2 text-xl font-bold">
            <span>{t.pagado ? 'Saldo por pagar' : 'Total'}</span>
            <span className="text-primary">{pesos(t.aPagar)}</span>
          </div>
          {pr.impuesto !== 'ninguno' && <p className="text-right text-xs text-muted-foreground">{IMPUESTO_TEXTO[pr.impuesto]}</p>}
        </div>

        {(pr.plazo || pr.forma_pago || pr.valido_hasta || pr.condiciones) && (
          <dl className="grid gap-4 rounded-2xl bg-muted/40 p-5 text-sm md:grid-cols-[140px_1fr]">
            {pr.plazo && (<><dt className="font-semibold">Plazo</dt><dd className="text-muted-foreground">{pr.plazo}</dd></>)}
            {pr.forma_pago && (<><dt className="font-semibold">Forma de pago</dt><dd className="text-muted-foreground">{pr.forma_pago}</dd></>)}
            {pr.valido_hasta && (
              <>
                <dt className="font-semibold">Vigencia</dt>
                <dd className={vencido ? 'text-red-600' : 'text-muted-foreground'}>
                  {vencido ? `Venció el ${fechaCorta(pr.valido_hasta)}: escríbenos para actualizarlo.` : `Válido hasta el ${fechaCorta(pr.valido_hasta)}.`}
                </dd>
              </>
            )}
            {pr.condiciones && (<><dt className="font-semibold">Condiciones</dt><dd className="text-muted-foreground whitespace-pre-line">{pr.condiciones}</dd></>)}
          </dl>
        )}

        {banco.length > 0 && (
          <div className="rounded-2xl border p-5 text-sm">
            <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Datos para transferir</div>
            <div className="mt-2 space-y-0.5">
              {banco.map((l, i) => (
                <div key={i} className={i === 0 ? 'font-semibold' : 'text-muted-foreground'}>{l}</div>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between border-t pt-6">
          <a
            href={urlPdf}
            className="inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium hover:bg-muted"
          >
            <Download className="h-4 w-4" /> Descargar PDF
          </a>
          {aceptado ? (
            <p className="inline-flex items-center gap-2 font-semibold text-green-600">
              <CheckCircle2 className="h-5 w-5" /> Aceptado el {fechaCorta(pr.aceptado_at)}
            </p>
          ) : cerrado ? (
            <div className="flex flex-col gap-2 sm:items-end">
              <p className="text-sm text-muted-foreground">
                {vencido ? 'Este presupuesto venció.' : 'Este presupuesto ya no está vigente.'}
              </p>
              <a
                href={enlaceWhatsapp('56930938222', `Hola Teo Labs, quiero actualizar el presupuesto ${numeroPresupuesto(pr.numero)}.`)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
              >
                Pedir uno actualizado
              </a>
            </div>
          ) : (
            accion
          )}
        </div>
      </div>
    </article>
  );
}
