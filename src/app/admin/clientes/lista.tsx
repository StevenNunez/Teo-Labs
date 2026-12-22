'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ChevronRight, Users } from 'lucide-react';
import { Caja, Vacio } from '@/components/panel/ui';
import { coincide, Filtro } from '@/components/panel/filtro';
import type { Client } from '@/lib/admin-types';

type Fila = Client & { proyectos: number; presupuestos: number };

const falta = (c: Client) => [!c.email && 'correo', !c.whatsapp && 'WhatsApp', !c.rut && 'RUT'].filter(Boolean).join(', ');

export default function ListaClientes({ clientes }: { clientes: Fila[] }) {
  const [busqueda, setBusqueda] = useState('');
  if (!clientes.length) {
    return (
      <Caja>
        <Vacio icono={Users} titulo="Todavía no hay clientes">
          Se crean aquí, junto con un proyecto o desde una solicitud de la web.
        </Vacio>
      </Caja>
    );
  }
  const visibles = clientes.filter((c) => coincide(busqueda, c.name, c.razon_social, c.rut, c.contact_name, c.email));
  return (
    <>
      <Filtro busqueda={busqueda} onBusqueda={setBusqueda} placeholder="Buscar por nombre, RUT o correo" />
      <Caja sinMargen>
        {visibles.length === 0 && <p className="p-6 text-center text-sm text-muted-foreground">Ningún cliente calza con la búsqueda.</p>}
        <ul className="divide-y">
          {visibles.map((c) => (
            <li key={c.id}>
              <Link href={`/admin/clientes/${c.id}`} className="flex items-center gap-4 px-4 py-4 hover:bg-muted/50 md:px-5">
                <span className="min-w-0 flex-1 md:grid md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)] md:items-center md:gap-5">
                  <span className="block min-w-0">
                    <span className="block font-semibold leading-snug">{c.name}</span>
                    <span className="block truncate text-sm text-muted-foreground">{c.contact_name ?? 'Sin contacto'}</span>
                  </span>
                  <span className="mt-1 block truncate text-sm text-muted-foreground md:mt-0">{c.email ?? c.whatsapp ?? '—'}</span>
                  <span className="mt-1 block text-sm md:mt-0">
                    {c.proyectos} {c.proyectos === 1 ? 'proyecto' : 'proyectos'}
                    {c.presupuestos > 0 && ` · ${c.presupuestos} ${c.presupuestos === 1 ? 'presupuesto' : 'presupuestos'}`}
                    {falta(c) && <span className="block text-xs text-amber-700 dark:text-amber-400">Falta: {falta(c)}</span>}
                  </span>
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
              </Link>
            </li>
          ))}
        </ul>
      </Caja>
    </>
  );
}
