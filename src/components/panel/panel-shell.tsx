'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BookMarked,
  ExternalLink,
  FileText,
  FolderKanban,
  History,
  House,
  Inbox,
  LogOut,
  Menu,
  Settings,
  Users,
  type LucideIcon,
} from 'lucide-react';
import BrandMark from '@/components/ui/brand-mark';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import ThemeToggle from '@/components/layout/theme-toggle';
import { salir } from '@/app/admin/entrar/actions';
import { cn } from '@/lib/utils';

interface Contadores {
  solicitudes: number;
  errores: number;
}
type Entrada = { href: string; texto: string; icono: LucideIcon; contador?: keyof Contadores };

const MENU: Entrada[] = [
  { href: '/admin', texto: 'Inicio', icono: House },
  { href: '/admin/proyectos', texto: 'Proyectos', icono: FolderKanban },
  { href: '/admin/clientes', texto: 'Clientes', icono: Users },
  { href: '/admin/presupuestos', texto: 'Presupuestos', icono: FileText },
  { href: '/admin/solicitudes', texto: 'Solicitudes', icono: Inbox, contador: 'solicitudes' },
];
const MAS: Entrada[] = [
  { href: '/admin/presupuestos/catalogo', texto: 'Catálogo de funciones', icono: BookMarked },
  { href: '/admin/registro', texto: 'Registro', icono: History, contador: 'errores' },
  { href: '/admin/ajustes', texto: 'Ajustes', icono: Settings },
];

/** La entrada mas especifica que calza: el catalogo vive dentro de presupuestos. */
function actual(ruta: string) {
  return [...MENU, ...MAS]
    .filter((e) => ruta === e.href || (e.href !== '/admin' && ruta.startsWith(`${e.href}/`)))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;
}

function Marca() {
  return (
    <Link href="/admin" className="flex items-center gap-2.5 text-white">
      <BrandMark className="h-8 w-8" title="" />
      <span className="font-wordmark tracking-wordmark text-lg font-bold">Teo Labs</span>
    </Link>
  );
}

function Navegacion({ activa, contadores }: { activa?: string; contadores: Contadores }) {
  const enlace = (e: Entrada) => {
    const n = e.contador ? contadores[e.contador] : 0;
    return (
      <Link
        key={e.href}
        href={e.href}
        aria-current={activa === e.href ? 'page' : undefined}
        className={cn(
          'flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors',
          activa === e.href ? 'bg-white/10 text-white' : 'text-white/65 hover:bg-white/5 hover:text-white'
        )}
      >
        <e.icono className="h-[18px] w-[18px] shrink-0" />
        <span className="flex-1">{e.texto}</span>
        {n > 0 && (
          <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-bold tabular-nums text-white">{n}</span>
        )}
      </Link>
    );
  };
  return (
    <nav aria-label="Panel" className="flex flex-1 flex-col gap-1">
      {MENU.map(enlace)}
      <div className="my-3 h-px bg-white/10" />
      {MAS.map(enlace)}
      <div className="flex-1" />
      <a
        href="/"
        target="_blank"
        rel="noopener noreferrer"
        className="flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium text-white/65 hover:bg-white/5 hover:text-white"
      >
        <ExternalLink className="h-[18px] w-[18px]" /> Ver el sitio
      </a>
      <form action={salir}>
        <button
          type="submit"
          className="flex h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-medium text-white/65 hover:bg-white/5 hover:text-white"
        >
          <LogOut className="h-[18px] w-[18px]" /> Cerrar sesión
        </button>
      </form>
    </nav>
  );
}

export default function PanelShell({ contadores, children }: { contadores: Contadores; children: React.ReactNode }) {
  const ruta = usePathname();
  const [abierto, setAbierto] = useState(false);
  useEffect(() => setAbierto(false), [ruta]);

  // El ingreso y la vista previa del cliente van a pantalla completa.
  if (ruta === '/admin/entrar' || ruta.endsWith('/vista')) return <>{children}</>;

  const activa = actual(ruta);
  return (
    <div className="min-h-screen bg-surface lg:pl-60">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col gap-6 bg-[#0B1026] p-4 lg:flex">
        <div className="flex items-center justify-between pl-2 pt-1 [&_button]:border-white/15 [&_button]:text-white/70 [&_button:hover]:text-white">
          <Marca />
          <ThemeToggle />
        </div>
        <Navegacion activa={activa} contadores={contadores} />
      </aside>

      <header className="sticky top-0 z-40 flex h-14 items-center justify-between bg-[#0B1026] px-4 lg:hidden">
        <Marca />
        <div className="flex items-center gap-1 [&_button]:border-white/15 [&_button]:text-white/80">
          <ThemeToggle />
          <Sheet open={abierto} onOpenChange={setAbierto}>
            <SheetTrigger asChild>
              <button type="button" aria-label="Abrir el menú" className="flex h-11 w-11 items-center justify-center">
                <Menu className="h-5 w-5" />
              </button>
            </SheetTrigger>
            <SheetContent side="right" className="flex w-72 flex-col border-0 bg-[#0B1026] p-4 pt-14 text-white" aria-describedby={undefined}>
              <SheetTitle className="sr-only">Menú del panel</SheetTitle>
              <Navegacion activa={activa} contadores={contadores} />
            </SheetContent>
          </Sheet>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 pb-28 pt-6 md:px-8 lg:pb-12 lg:pt-10">{children}</main>

      <nav
        aria-label="Secciones"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t bg-card lg:hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        {MENU.map((e) => {
          const n = e.contador ? contadores[e.contador] : 0;
          return (
            <Link
              key={e.href}
              href={e.href}
              aria-current={activa === e.href ? 'page' : undefined}
              className={cn(
                'relative flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium',
                activa === e.href ? 'text-primary' : 'text-muted-foreground'
              )}
            >
              <e.icono className="h-5 w-5" />
              {e.texto}
              {n > 0 && (
                <span className="absolute right-[calc(50%-22px)] top-1.5 min-w-4 rounded-full bg-primary px-1 text-center text-[10px] font-bold leading-4 text-white">
                  {n}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
