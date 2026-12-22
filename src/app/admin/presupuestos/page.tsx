import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, BookMarked, FileText, Plus } from 'lucide-react';
import Header from '@/components/layout/header';
import Footer from '@/components/layout/footer';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { listarPresupuestos } from '@/lib/presupuestos-datos';
import { COLOR_ESTADO, ESTADO_PRESUPUESTO, fechaCorta, numeroPresupuesto, pesos } from '@/lib/presupuestos';

export const metadata: Metadata = { title: 'Presupuestos', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';


export default async function PaginaPresupuestos() {
  const r = await listarPresupuestos();

  return (
    <div className="flex flex-col min-h-screen bg-muted/20">
      <Header />
      <main className="flex-1 container pt-32 pb-10 px-4 md:px-8 max-w-6xl mx-auto">
        <Link href="/admin" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Centro de Mandos
        </Link>
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mt-3 mb-8">
          <div>
            <h1 className="text-4xl font-bold font-headline tracking-tight">Presupuestos</h1>
            <p className="text-muted-foreground mt-1">Arma, envía y sigue cada presupuesto hasta que el cliente lo acepta.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" className="rounded-xl">
              <Link href="/admin/presupuestos/catalogo">
                <BookMarked className="h-4 w-4 mr-2" /> Catálogo de funciones
              </Link>
            </Button>
            <Button asChild className="rounded-xl">
              <Link href="/admin/presupuestos/nuevo">
                <Plus className="h-4 w-4 mr-2" /> Nuevo presupuesto
              </Link>
            </Button>
          </div>
        </div>

        <Card className="border-border/50 shadow-xl rounded-2xl overflow-hidden">
          <CardHeader className="border-b border-border/50">
            <CardTitle className="font-headline text-xl">Todos los presupuestos</CardTitle>
            <CardDescription>El más nuevo arriba.</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            {!r.ok ? (
              <p className="p-6 text-sm text-red-600">
                No se pudieron leer los presupuestos: {r.message}. Si dice que falta la tabla, hay que aplicar la
                migración de presupuestos en Supabase.
              </p>
            ) : r.presupuestos.length === 0 ? (
              <div className="flex flex-col items-center gap-3 py-16 text-center px-6">
                <FileText className="h-10 w-10 text-muted-foreground/40" />
                <p className="font-bold">Todavía no hay presupuestos</p>
                <p className="text-sm text-muted-foreground max-w-sm">
                  Crea el primero: lo armas por ítems, descargas el PDF y se lo envías al cliente con un enlace para aceptarlo.
                </p>
              </div>
            ) : (
              <Table>
                <TableHeader className="bg-muted/50">
                  <TableRow>
                    <TableHead className="py-4">N°</TableHead>
                    <TableHead>Presupuesto / Cliente</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead>Actualizado</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {r.presupuestos.map((p) => (
                    <TableRow key={p.id} className="hover:bg-muted/20">
                      <TableCell className="font-mono text-xs">{numeroPresupuesto(p.numero)}</TableCell>
                      <TableCell>
                        <Link href={`/admin/presupuestos/${p.id}`} className="font-bold hover:underline">
                          {p.titulo}
                        </Link>
                        <div className="text-xs text-muted-foreground">{p.cliente ?? 'Sin cliente'}</div>
                      </TableCell>
                      <TableCell>
                        <Badge className={COLOR_ESTADO[p.estado]}>{ESTADO_PRESUPUESTO[p.estado]}</Badge>
                      </TableCell>
                      <TableCell className="text-right font-bold">{pesos(p.total)}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{fechaCorta(p.updated_at)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
}
