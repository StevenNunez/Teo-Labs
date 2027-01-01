import { REDES } from '@/lib/redes';
import { MANTENCION_CUBRE, MANTENCION_NO_INCLUYE, PRECIOS, neto } from '@/lib/precios';
import { PROJECTS } from '@/lib/projects';
import { SERVICIOS } from '@/lib/servicios';
import { SITE_URL } from '@/lib/site-url';

/**
 * Resumen del sitio para los asistentes de IA. Era un archivo suelto en
 * public/ y sus precios se copiaban a mano; ahora sale de los mismos datos que
 * la pagina.
 */
export const dynamic = 'force-static';

export function GET() {
  const productos = PROJECTS.filter((p) => p.kind === 'producto' && p.featured)
    .map((p) => `- ${p.name} (${p.url}): ${p.description}${p.fact ? ` Estado: ${p.fact}.` : ''}`)
    .join('\n');
  const servicios = SERVICIOS.map((s) => `- [${s.nombre}](${SITE_URL}/servicios/${s.slug}): ${s.descripcion}`).join('\n');

  const texto = `# Teo Labs

> Software house chilena que desarrolla páginas web y software a medida para pymes.
> Con oficina en Antofagasta y base en La Serena, y servicio a todo Chile.
> Razón social: TEO LABS SpA. Sitio oficial: ${SITE_URL}

## Servicios

${servicios}

## Precios (netos, en pesos chilenos; a todos se les suma el IVA de 19 %)

- Página web básica (una página): desde ${neto(PRECIOS.webBasica)}
- Página web corporativa (varias páginas): desde ${neto(PRECIOS.webCorporativa)}
- Tienda online: Básico ${neto(PRECIOS.tiendaBasica)}, Intermedio ${neto(PRECIOS.tiendaIntermedia)}, Full ${neto(PRECIOS.tiendaFull)}
- Mantención anual de una web o tienda ya publicada: ${neto(PRECIOS.mantencion)} al año. Cubre ${MANTENCION_CUBRE}. ${MANTENCION_NO_INCLUYE}
- Agentes de IA, CRM, ERP y software a medida: se cotizan por escrito antes de empezar

## Productos propios

${productos}

## Contacto

- Portafolio: ${SITE_URL}/portafolio-web
- Correo: hola@teolabs.app
- WhatsApp: +56 9 3093 8222
${REDES.map((r) => `- ${r.label}: ${r.href}`).join('\n')}
- Respuesta en menos de 48 horas.
`;
  return new Response(texto, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
