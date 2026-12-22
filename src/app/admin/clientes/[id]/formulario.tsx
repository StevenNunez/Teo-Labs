'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Caja, Campo, inputCls } from '@/components/panel/ui';
import { BotonConfirmar, useAvisoSinGuardar } from '@/components/panel/formularios';
import type { Client } from '@/lib/admin-types';
import { eliminarCliente, guardarCliente } from '../../actions';

export default function FormularioCliente({ cliente, sePuedeEliminar }: { cliente?: Client; sePuedeEliminar?: boolean }) {
  const router = useRouter();
  const { toast } = useToast();
  const [pendiente, iniciar] = useTransition();
  const [cambios, setCambios] = useState(false);
  const [f, setF] = useState({
    name: cliente?.name ?? '',
    contact_name: cliente?.contact_name ?? '',
    email: cliente?.email ?? '',
    whatsapp: cliente?.whatsapp ?? '',
    razon_social: cliente?.razon_social ?? '',
    rut: cliente?.rut ?? '',
  });
  useAvisoSinGuardar(cambios && !pendiente);
  const campo = (k: keyof typeof f) => ({
    className: inputCls,
    value: f[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      setF((x) => ({ ...x, [k]: e.target.value }));
      setCambios(true);
    },
  });

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        iniciar(async () => {
          const r = await guardarCliente({ ...f, id: cliente?.id ?? null });
          if (!r.ok) {
            toast({ variant: 'destructive', title: 'No se guardó', description: r.message });
            return;
          }
          setCambios(false);
          toast({ title: cliente ? 'Cliente guardado' : 'Cliente creado' });
          if (!cliente) router.replace(`/admin/clientes/${r.id}`);
        });
      }}
    >
      <Caja titulo="Datos del cliente">
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo etiqueta="Nombre" ayuda="Como lo conoces: el nombre comercial." className="sm:col-span-2">
            <Input {...campo('name')} placeholder="Ej: Inka Burger" />
          </Campo>
          <Campo etiqueta="Persona de contacto">
            <Input {...campo('contact_name')} />
          </Campo>
          <Campo etiqueta="WhatsApp">
            <Input type="tel" {...campo('whatsapp')} placeholder="+56 9 …" />
          </Campo>
          <Campo etiqueta="Correo" ayuda="Aquí llegan presupuestos y avisos." className="sm:col-span-2">
            <Input type="email" {...campo('email')} />
          </Campo>
          <Campo etiqueta="Razón social">
            <Input {...campo('razon_social')} placeholder="Ej: Inversiones Inka SpA" />
          </Campo>
          <Campo etiqueta="RUT">
            <Input {...campo('rut')} placeholder="76.123.456-7" />
          </Campo>
        </div>
        <div className="mt-5 flex items-center justify-between gap-3">
          {cliente && sePuedeEliminar ? (
            <BotonConfirmar
              variant="ghost"
              className="text-red-600"
              pregunta="Sí, eliminar"
              disabled={pendiente}
              onConfirmar={() =>
                iniciar(async () => {
                  const r = await eliminarCliente(cliente.id);
                  if (!r.ok) toast({ variant: 'destructive', title: 'No se eliminó', description: r.message });
                  else {
                    toast({ title: 'Cliente eliminado' });
                    router.replace('/admin/clientes');
                  }
                })
              }
            >
              Eliminar cliente
            </BotonConfirmar>
          ) : (
            <span className="text-sm text-amber-700 dark:text-amber-400">{cambios && cliente ? 'Cambios sin guardar' : ''}</span>
          )}
          <Button type="submit" className="h-11 rounded-xl" disabled={pendiente || (Boolean(cliente) && !cambios)}>
            <Save /> {pendiente ? 'Guardando…' : cliente ? 'Guardar' : 'Crear cliente'}
          </Button>
        </div>
      </Caja>
    </form>
  );
}
