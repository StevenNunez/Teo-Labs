import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, ArrowUpRight, Check } from 'lucide-react';
import Header from '@/components/layout/header';
import Footer from '@/components/layout/footer';
import { Button } from '@/components/ui/button';
import Mantencion from '@/components/ui/mantencion';
import ProjectLogo from '@/components/ui/project-logo';
import { PLANES_TIENDA, conIva, pesos } from '@/lib/precios';
import { PROJECTS } from '@/lib/projects';
import { SERVICIOS, servicioPorSlug } from '@/lib/servicios';
import { SITE_URL } from '@/lib/site-url';

export const dynamicParams = false;
export const generateStaticParams = () => SERVICIOS.map(({ slug }) => ({ slug }));

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const s = servicioPorSlug((await params).slug);
  if (!s) return {};
  const url = `/servicios/${s.slug}`;
  return {
    title: s.titulo,
    description: s.descripcion,
    alternates: { canonical: url },
    openGraph: { title: s.titulo, description: s.descripcion, url, siteName: 'Teo Labs', locale: 'es_CL', type: 'website' },
    twitter: { card: 'summary_large_image', title: s.titulo, description: s.descripcion },
  };
}

const PASOS = [
  { titulo: 'Nos escribes', detalle: 'Te responde una persona en menos de 48 horas.' },
  { titulo: 'Diagnóstico', detalle: 'Una conversación corta para entender qué necesitas.' },
  { titulo: 'Alcance y precio', detalle: 'Por escrito y con el IVA indicado, antes de empezar.' },
  { titulo: 'Construcción', detalle: 'Sigues el avance en línea, con un enlace privado.' },
];

const TITULO = 'font-headline text-3xl font-bold tracking-tight md:text-5xl';

export default async function ServicioPage({ params }: Props) {
  const s = servicioPorSlug((await params).slug);
  if (!s) notFound();

  const proyectos = s.proyectos.flatMap((id) => PROJECTS.filter((p) => p.id === id));
  const url = `${SITE_URL}/servicios/${s.slug}`;
  const oferta = (price: number, name?: string) => ({
    '@type': 'Offer',
    ...(name && { name }),
    priceSpecification: { '@type': 'PriceSpecification', price, priceCurrency: 'CLP', valueAddedTaxIncluded: false },
  });
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'Service',
      name: s.nombre,
      description: s.descripcion,
      url,
      areaServed: { '@type': 'Country', name: 'Chile' },
      provider: { '@id': `${SITE_URL}/#organization` },
      ...(s.precio && { offers: oferta(s.precio.valor) }),
      ...(s.planesTienda && { offers: PLANES_TIENDA.map((p) => oferta(p.precio, p.title)) }),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: s.preguntas.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Inicio', item: SITE_URL },
        { '@type': 'ListItem', position: 2, name: s.nombre, item: url },
      ],
    },
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Header />
      <main className="flex-1">
        <section className="pb-14 pt-32 md:pb-20 md:pt-44">
          <div className="container px-4 md:px-6">
            <nav aria-label="Ruta" className="border-t border-border pt-4 text-sm text-muted-foreground">
              <Link href="/" className="hover:text-foreground">Inicio</Link>
              <span aria-hidden="true" className="mx-2">/</span>
              <span className="text-foreground">{s.nombre}</span>
            </nav>
            <h1 className="mt-6 max-w-[18ch] font-headline text-4xl font-bold leading-[1.02] tracking-[-0.035em] sm:text-5xl md:text-7xl">
              {s.h1}
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground md:text-xl">{s.lead}</p>

            {s.precio && (
              <p className="mt-8">
                <span className="font-headline text-4xl font-bold tracking-tight md:text-5xl">
                  {s.precio.desde && 'Desde '}
                  {pesos(s.precio.valor)}
                </span>
                <span className="ml-2 text-lg font-semibold">+ IVA</span>
                <span className="mt-1 block text-sm text-muted-foreground">
                  {conIva(s.precio.valor)} con IVA. {s.precio.nota}
                </span>
              </p>
            )}

            <div className="mt-8 flex flex-col gap-4 sm:flex-row">
              <Button asChild size="lg" className="h-14 rounded-2xl px-10 text-lg font-bold">
                <Link href="/#contact">
                  Cotizar proyecto <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="h-14 rounded-2xl px-10 text-lg font-bold">
                <a
                  href={`https://wa.me/56930938222?text=${encodeURIComponent(`Hola Teo Labs! Quiero cotizar: ${s.nombre}.`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Hablar por WhatsApp
                </a>
              </Button>
            </div>
          </div>
        </section>

        <section className="bg-surface">
          <div className="container grid gap-14 px-4 md:px-6 lg:grid-cols-2 lg:gap-20">
            <div className="min-w-0">
              <h2 className={TITULO}>Te sirve si…</h2>
              <ul className="mt-8">
                {s.sirveSi.map((t) => (
                  <li key={t} className="border-t border-border py-4 text-lg leading-relaxed">{t}</li>
                ))}
              </ul>
            </div>
            <div className="min-w-0">
              <h2 className={TITULO}>Qué incluye</h2>
              <ul className="mt-8">
                {s.incluye.map((i) => (
                  <li key={i.titulo} className="flex gap-3 border-t border-border py-4">
                    <Check className="mt-1 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                    <span>
                      <span className="block font-bold">{i.titulo}</span>
                      <span className="block text-muted-foreground">{i.detalle}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {s.planesTienda && (
          <section id="planes">
            <div className="container px-4 md:px-6">
              <h2 className={TITULO}>Los tres planes</h2>
              <p className="mt-4 text-lg text-muted-foreground">Valores netos. Debajo de cada uno, el total con IVA.</p>
              <div className="mt-10 grid gap-6 md:grid-cols-3">
                {PLANES_TIENDA.map((p) => (
                  <div key={p.title} className="min-w-0 rounded-panel border border-border bg-card p-7">
                    <h3 className="text-lg font-bold">{p.title}</h3>
                    <p className="mt-3 font-headline text-4xl font-bold tracking-tight">
                      {pesos(p.precio)} <span className="text-base font-semibold">+ IVA</span>
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">{conIva(p.precio)} con IVA</p>
                    <ul className="mt-6">
                      {p.features.map((f) => (
                        <li key={f} className="flex gap-3 border-t border-border py-3 text-[15px]">
                          <Check className="mt-1 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                          {f}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Solo en webs y tiendas: en un sistema a medida va en la propuesta. */}
        {(s.precio || s.planesTienda) && (
          <section id="mantencion" className={s.planesTienda ? 'pt-0' : undefined}>
            <div className="container px-4 md:px-6">
              <Mantencion />
            </div>
          </section>
        )}

        {proyectos.length > 0 && (
          <section>
            <div className="container px-4 md:px-6">
              <h2 className={TITULO}>Lo puedes abrir y revisar</h2>
              <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {proyectos.map((p) => (
                  <a
                    key={p.id}
                    href={p.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group min-w-0 overflow-hidden rounded-panel border border-border bg-card transition-colors hover:border-primary/40"
                  >
                    {p.image ? (
                      <Image
                        src={p.image}
                        alt={`Portada de ${p.name}`}
                        width={960}
                        height={600}
                        sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 90vw"
                        className="h-auto w-full border-b border-border"
                      />
                    ) : (
                      <ProjectLogo project={p} className="h-auto w-full border-b border-border ring-0" />
                    )}
                    <span className="block p-6">
                      <span className="flex items-start justify-between gap-3 font-headline text-xl font-bold group-hover:text-primary">
                        {p.name}
                        <ArrowUpRight className="h-5 w-5 shrink-0" aria-hidden="true" />
                      </span>
                      <span className="mt-2 block text-sm leading-relaxed text-muted-foreground">{p.description}</span>
                      {p.fact && <span className="mt-3 block text-sm font-semibold">{p.fact}</span>}
                    </span>
                  </a>
                ))}
              </div>
            </div>
          </section>
        )}

        <section className="bg-surface">
          <div className="container grid gap-14 px-4 md:px-6 lg:grid-cols-2 lg:gap-20">
            <div className="min-w-0">
              <h2 className={TITULO}>Cómo trabajamos</h2>
              <ol className="mt-8">
                {PASOS.map((p, i) => (
                  <li key={p.titulo} className="flex gap-4 border-t border-border py-4">
                    <span className="w-6 shrink-0 pt-1 text-xs font-semibold tabular-nums text-primary">0{i + 1}</span>
                    <span>
                      <span className="block font-bold">{p.titulo}</span>
                      <span className="block text-muted-foreground">{p.detalle}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </div>
            <div className="min-w-0">
              <h2 className={TITULO}>Preguntas</h2>
              <dl className="mt-8">
                {s.preguntas.map((f) => (
                  <div key={f.q} className="border-t border-border py-4">
                    <dt className="font-bold">{f.q}</dt>
                    <dd className="mt-1 leading-relaxed text-muted-foreground">{f.a}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>

        <section>
          <div className="container px-4 md:px-6">
            <h2 className={TITULO}>Otros servicios</h2>
            <ul className="mt-8 grid gap-x-10 sm:grid-cols-2">
              {SERVICIOS.filter((o) => o.slug !== s.slug).map((o) => (
                <li key={o.slug} className="border-t border-border">
                  <Link
                    href={`/servicios/${o.slug}`}
                    className="flex items-center justify-between gap-4 py-5 text-lg font-bold transition-colors hover:text-primary"
                  >
                    {o.nombre} <ArrowRight className="h-5 w-5 shrink-0" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
