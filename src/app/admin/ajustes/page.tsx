import type { Metadata } from 'next';
import { Encabezado, NoSePudoLeer } from '@/components/panel/ui';
import { exigirSesion } from '@/lib/admin-guard';
import { leerBanco } from '@/lib/presupuestos-datos';
import FormularioBanco from './formulario';

export const metadata: Metadata = { title: 'Ajustes', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function PaginaAjustes() {
  await exigirSesion();
  const r = await leerBanco();
  return (
    <div className="max-w-2xl">
      <Encabezado titulo="Ajustes" bajada="Lo que se repite en todos los presupuestos." />
      {r.ok ? (
        <FormularioBanco key={JSON.stringify(r.datos)} datos={r.datos} />
      ) : (
        <NoSePudoLeer falta={/schema cache|does not exist/.test(r.message)} message={r.message} />
      )}
    </div>
  );
}
