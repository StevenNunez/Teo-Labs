import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import Header from '@/components/layout/header';
import Footer from '@/components/layout/footer';
import { Button } from '@/components/ui/button';
import CotizarLink from '@/components/ui/cotizar-link';
import Planes from '@/components/ui/planes';
import { PLANES_WEB, PRECIOS, neto } from '@/lib/precios';
import { PROJECTS } from '@/lib/projects';
import { SITE_URL } from '@/lib/site-url';

/**
 * Paginas web en Antofagasta. Alla estan la oficina y buena parte de los
 * clientes, y quien busca "paginas web Antofagasta" no tenia una pagina que
 * hablara de su ciudad. Solo dice lo que se puede comprobar: el caso es Valar.
 */
const URL = '/paginas-web-antofagasta';
const TITLE = `Páginas web en Antofagasta desde ${neto(PRECIOS.webBasica)}`;
const DESCRIPTION =
  'Páginas web para empresas, contratistas y negocios de Antofagasta. Oficina en la ciudad, precio por escrito antes de empezar y trabajos que puedes abrir.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: URL },
  openGraph: { title: TITLE, description: DESCRIPTION, url: URL, siteName: 'Teo Labs', locale: 'es_CL', type: 'website' },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESCRIPTION },
};

const MOTIVOS = [
  { titulo: 'Contratistas y servicios industriales', detalle: 'El mandante revisa quién eres antes de invitarte a cotizar. Tu página muestra servicios, obras y contacto.' },
  { titulo: 'Constructoras y mantención', detalle: 'Fotos de trabajos terminados y un formulario para pedir presupuesto, en vez de mandar un PDF cada vez.' },
  { titulo: 'Comercio y profesionales', detalle: 'Horario, ubicación, precios y un botón de WhatsApp para que te escriban en el momento.' },
];

const PREGUNTAS = [
  { q: '¿Tienen oficina en Antofagasta?', a: 'Sí, y también estamos en La Serena. Escríbenos y coordinamos una reunión.' },
  { q: '¿Atienden a empresas de Mejillones, Calama u otras comunas?', a: 'Sí. El proyecto completo se puede hacer a distancia: conversamos por WhatsApp o videollamada y sigues el avance en línea.' },
  { q: '¿También hacen sistemas para faenas y obras?', a: 'Sí. Desarrollamos PAGNOL, para el control de herramientas y activos en faena, y Gestión de Obras. También hacemos sistemas a medida.' },
];

const TITULO = 'font-headline text-3xl font-bold tracking-tight md:text-5xl';

export default function AntofagastaPage() {
  const valar = PROJECTS.find((p) => p.id === 'grupo-valar');
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'Service',
      name: 'Páginas web en Antofagasta',
      description: DESCRIPTION,
      url: `${SITE_URL}${URL}`,
      areaServed: { '@type': 'City', name: 'Antofagasta' },
      provider: { '@id': `${SITE_URL}/#organization` },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: PREGUNTAS.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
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
              <Link href="/servicios/paginas-web" className="hover:text-foreground">Páginas web</Link>
              <span aria-hidden="true" className="mx-2">/</span>
              <span className="text-foreground">Antofagasta</span>
            </nav>
            <h1 className="mt-6 max-w-[18ch] font-headline text-4xl font-bold leading-[1.02] tracking-[-0.035em] sm:text-5xl md:text-7xl">
              Páginas web para empresas de Antofagasta
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground md:text-xl">
              Tenemos oficina en la ciudad y conocemos el rubro: contratistas, construcción y servicios para la
              minería. Te mostramos lo que ya hicimos aquí y recibes el precio por escrito antes de empezar.
            </p>
            <div className="mt-8 flex flex-col gap-4 sm:flex-row">
              <Button asChild size="lg" className="h-14 rounded-2xl px-10 text-lg font-bold">
                <CotizarLink tipo="web">
                  Cotizar proyecto <ArrowRight className="ml-2 h-5 w-5" />
                </CotizarLink>
              </Button>
              <Button asChild variant="outline" size="lg" className="h-14 rounded-2xl px-10 text-lg font-bold">
                <a
                  href={`https://wa.me/56930938222?text=${encodeURIComponent('Hola Teo Labs! Quiero cotizar una página web en Antofagasta.')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Hablar por WhatsApp
                </a>
              </Button>
            </div>
          </div>
        </section>

        {valar?.image && (
          <section className="bg-surface">
            <div className="container grid items-center gap-10 px-4 md:px-6 lg:grid-cols-[1.2fr_1fr] lg:gap-16">
              <Image
                src={valar.image}
                alt={`Portada de la página web de ${valar.name}`}
                width={960}
                height={600}
                sizes="(min-width: 1024px) 55vw, 92vw"
                className="h-auto w-full min-w-0 rounded-panel border border-border"
              />
              <div className="min-w-0">
                <h2 className={TITULO}>Una empresa de aquí</h2>
                <p className="mt-5 text-lg leading-relaxed text-muted-foreground">{valar.description}</p>
                <a
                  href={valar.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-6 inline-flex items-center gap-1.5 py-2 font-semibold text-primary underline-offset-4 hover:underline"
                >
                  Abrir la página de {valar.name} <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </div>
          </section>
        )}

        <section>
          <div className="container px-4 md:px-6">
            <h2 className={TITULO}>Para qué te sirve</h2>
            <dl className="mt-10 grid gap-x-10 gap-y-8 md:grid-cols-3">
              {MOTIVOS.map((m) => (
                <div key={m.titulo} className="border-t border-border pt-5">
                  <dt className="text-lg font-bold">{m.titulo}</dt>
                  <dd className="mt-2 leading-relaxed text-muted-foreground">{m.detalle}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section id="planes" className="bg-surface">
          <div className="container px-4 md:px-6">
            <h2 className={TITULO}>Elige tu página</h2>
            <p className="mt-4 text-lg text-muted-foreground">Valores netos. Debajo de cada uno, el total con IVA.</p>
            <Planes planes={PLANES_WEB} tipo="web" className="mt-10" />
          </div>
        </section>

        <section>
          <div className="container px-4 md:px-6">
            <h2 className={TITULO}>Preguntas</h2>
            <dl className="mt-8 max-w-3xl">
              {PREGUNTAS.map((f) => (
                <div key={f.q} className="border-t border-border py-4">
                  <dt className="font-bold">{f.q}</dt>
                  <dd className="mt-1 leading-relaxed text-muted-foreground">{f.a}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
