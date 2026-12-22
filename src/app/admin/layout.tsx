import { contadoresDelPanel } from '@/lib/admin-data';
import { isAdminRequest } from '@/lib/admin-guard';
import PanelShell from '@/components/panel/panel-shell';

/** El marco del panel: menu propio, sin la cabecera ni el pie del sitio publico. */
export default async function LayoutPanel({ children }: { children: React.ReactNode }) {
  const contadores = (await isAdminRequest()) ? await contadoresDelPanel() : { solicitudes: 0, errores: 0 };
  return <PanelShell contadores={contadores}>{children}</PanelShell>;
}
