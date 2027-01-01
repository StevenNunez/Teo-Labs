<div align="center">

# TEO LABS

**Software a medida, agentes de IA y CRM para pymes chilenas**

El sitio de Teo Labs: vitrina comercial, cotizador, asesor con IA en vivo y el panel
desde donde se lleva cada proyecto de cliente hasta la entrega.

Un producto de **[Teo Labs](https://www.teolabs.app)** ®

</div>

---

## De qué se trata

Teo Labs es una software house de Antofagasta y La Serena que construye software propio para pymes y
startups: páginas web, tiendas online, CRM, ERP y agentes de IA. El sitio tiene que
resolver dos trabajos a la vez.

**Hacia afuera, vender.** Quien llega desde Google o desde un link de WhatsApp tiene que
entender en segundos qué hace Teo Labs, cuánto cuesta, y poder cotizar sin hablar con
nadie todavía:

- ¿Cuánto cuesta una página web o una tienda online? *(precios publicados, netos y con el total con IVA)*
- ¿Esto ya funciona en empresas reales? *(portafolio que se puede abrir)*
- ¿Qué es un agente de IA y para qué me sirve? *(se prueba ahí mismo, en vivo)*
- ¿Cómo empiezo? *(cotizador de tres pasos, respuesta en menos de 48 horas)*

**Hacia adentro, ordenar.** Cada proyecto cerrado pasa al panel interno, donde se
registra el cliente, el monto, el estado de pago y las etapas del trabajo. El cliente
recibe un link privado para ver el avance de su proyecto sin tener que preguntar, y el
equipo genera con IA el mensaje de avance listo para mandar por WhatsApp.

---

## Lo que hace el sitio público

| Sección | Qué hace |
|---|---|
| **Portada** | Propuesta de valor, clientes, servicios con precios, agentes de IA, proyectos, testimonios, preguntas frecuentes y contacto, en una sola página renderizada en el servidor. |
| **Servicios y precios** | Página web básica (desde $80.000 + IVA) y corporativa (desde $120.000 + IVA), e-commerce en tres niveles ($290.000 / $450.000 / $690.000 + IVA) y mantención anual ($60.000 + IVA) con lo que incluye, siempre con el total al lado, y lo que se cotiza: agentes de IA, CRM, ERP y apps a medida. Todos los precios salen de `src/lib/precios.ts`. |
| **Una página por servicio** (`/servicios/*`) | Páginas web, tiendas online, agentes de IA, CRM y ERP: para quién sirve, qué incluye, precio, proyectos que lo respaldan y preguntas. |
| **Página por ciudad** (`/paginas-web-antofagasta`) | Páginas web para empresas de Antofagasta, con un trabajo real de la zona y los dos planes. |
| **Asesor de IA en vivo** | "Prueba un agente ahora": responde dudas sobre servicios y precios con Gemini, con la misma base de conocimiento que usa el equipo. Es a la vez atención y demostración del producto. |
| **Cotizador** | Asistente de tres pasos (qué necesitas, plan con precio o presupuesto y plazo, datos de contacto). Desde "Cotizar" en un plan parte con ese plan elegido. La solicitud queda guardada en Supabase y llega por correo; si el envío falla, se puede mandar lo mismo por WhatsApp. |
| **Portafolio** (`/portafolio-web`) | Productos propios y sitios de clientes, con captura y enlace; si algo está en marcha blanca o por abrir, lo dice. |
| **Demos** (`/demo/*`) | Maquetas navegables por rubro: boutique, clínica, fitness, inmobiliaria, estudio jurídico y logística. Fuera del buscador (`noindex`). |
| **Legales** | Política de privacidad y términos de uso escritos para la ley chilena, con resumen en lenguaje simple. |
| **WhatsApp directo** | Botón flotante y llamada a la acción en celular. |
| **Medición con consentimiento** | Google Analytics 4 solo se carga si el visitante acepta el aviso de cookies; registra eventos del cotizador y del asesor. |

---

## Lo que hace el panel (`/admin`)

Se entra con clave (`ADMIN_PASSWORD`) en una pantalla propia; la sesión dura 7 días en ese
navegador. Si la variable no está configurada, el panel no se sirve: falla cerrado.
Funciona igual en el celular, con el menú abajo.

| Módulo | Qué permite |
|---|---|
| **Inicio** | Qué hacer hoy: solicitudes sin responder, entregas y mantenciones por vencer, saldos y presupuestos que esperan respuesta. Y la plata: lo que falta cobrar y lo recibido. |
| **Solicitudes** | Lo que llega del cotizador de la web, con su estado y notas. Se responde por WhatsApp o correo y se convierte en cliente y presupuesto con un clic. |
| **Proyectos** | Lista con buscador y filtros. Cada ficha reúne datos, etapas, pagos, presupuestos y correos enviados. |
| **Ruta de trabajo** | Cada proyecto nace con sus etapas. Se renombran, reordenan y avanzan; el porcentaje, la etapa actual y el próximo hito salen de ellas. |
| **Pagos** | Cada abono con fecha, monto y medio. El saldo y el estado de pago se calculan solos. |
| **Escribirle al cliente** | Texto propuesto según el caso (avance, recordatorio de pago con el saldo real, mantención por vencer o mensaje libre), editable, por correo o WhatsApp. El avance se puede redactar con IA. |
| **Clientes** | Datos de contacto, razón social y RUT, con sus proyectos, presupuestos y correos. |
| **Presupuestos** | Presupuesto por ítems, con lo ya pagado y descuentos, IVA incluido o neto, vigencia, plazo, forma de pago y condiciones. PDF con la marca, envío por correo o enlace para WhatsApp, y cuándo el cliente lo abrió y lo aceptó. Se duplica para partir de uno anterior. |
| **Catálogo de funciones** (`/admin/presupuestos/catalogo`) | Lo que Teo Labs ofrece, por categoría (sitio web, tienda y pagos, gestión, apps, integraciones, servicios), cada función con el detalle de lo que se hace y un valor sugerido. En el editor se buscan y se suman al presupuesto con un clic; un ítem escrito a mano se guarda en el catálogo para el próximo. |
| **Avisos de vencimiento** | Cada día a las 9:00 revisa las mantenciones y le escribe al cliente 30 y 7 días antes y el día que vence. Cada aviso sale una sola vez y Teo Labs recibe el resumen del día. Se puede apagar por proyecto. |
| **Ajustes** | Los datos para transferir que salen en el PDF y en el enlace de cada presupuesto. |
| **Registro** | Los correos enviados a clientes y los errores del sitio, para marcarlos resueltos. |

---

## Lo que ve el cliente (`/seguimiento/<id>`)

Un link privado por proyecto, sin cuenta ni contraseña: nombre del proyecto, porcentaje
de avance, entrega estimada, la ruta de trabajo con cada etapa (pendiente, en curso,
completada), el prototipo si ya existe y un botón para escribir observaciones por
WhatsApp. No muestra montos, notas internas ni estado de pago.

## Lo que ve el cliente en su presupuesto (`/presupuesto/<id>`)

Un enlace privado que llega por correo o WhatsApp: el detalle de cada ítem con lo pagado
y lo que falta, el saldo, las condiciones, el PDF para descargar y un botón para aceptarlo.
Al aceptar, Teo Labs recibe el aviso por correo, queda guardada una copia de lo aceptado y
el presupuesto ya no se puede cambiar. Uno vencido no se acepta. Sin el enlace, la página no existe.

---

## El recorrido de un cliente

```
  Visita        ──►  llega a teolabs.app desde Google o un link compartido;
                     el HTML ya trae todo el contenido (lo leen Google y las IAs).
        │
  Asesor IA     ──►  pregunta "¿cuánto cuesta una tienda online?". validateIdea()
                     revisa el largo y el freno por IP, y Gemini responde con los
                     precios publicados, nunca inventados.
        │
  Cotizador     ──►  elige tipo, plan y plazo. El servidor revisa los datos, los
                     guarda en `leads` (con freno por IP y sin repetirlos)
                     y avisa por correo al equipo.
        │
  Presupuesto   ──►  la solicitud se convierte en cliente y se le envía su
                     presupuesto con un enlace privado para aceptarlo.
        │
  Proyecto      ──►  aceptado, pasa a ser un proyecto con su valor y sus etapas;
                     cada pago que llega baja el saldo.
        │
  Avance        ──►  el equipo mueve las etapas y el porcentaje se calcula solo; el
                     mensaje de avance sale por correo o WhatsApp con el link privado.
        │
  Seguimiento   ──►  el cliente abre /seguimiento/<id> y ve el avance en tiempo
                     real, sin pedir actualizaciones.
```

---

## Las decisiones que sostienen el sistema

**1. Los datos de clientes nunca pasan por el navegador.** Las tablas de clientes y
proyectos tienen RLS activo y ninguna política de lectura: la clave pública no puede
leer nada. El panel y el seguimiento leen desde el servidor con la clave de servicio,
que no sale nunca del servidor.

**2. El panel tiene dos cerraduras.** La puerta de `/admin` exige una sesión firmada, y además
cada pantalla y cada acción (crear, cobrar, enviar) la vuelve a verificar por su cuenta. Si mañana cambia una ruta, los datos no quedan expuestos.

**3. La IA pública tiene freno.** El asesor de la portada acepta preguntas de hasta 500
caracteres, 10 por hora por conexión y 300 al día en total. Nadie puede gastar la clave
de Gemini haciendo miles de llamadas; quien llega al límite es invitado a WhatsApp.

**4. El cliente ve su avance, no el negocio.** El seguimiento muestra etapas, avance y
fechas; los montos, las notas y el estado de pago se quedan en el panel.

**5. Si algo falla, Teo Labs se entera primero.** Los errores del servidor y de las
pantallas quedan anotados y agrupados en Supabase, y el primero de cada tipo llega por
correo. Un deploy nuevo no se confunde con un error: la pantalla se recarga sola una vez.

---

## Stack

| Capa | Tecnología |
|---|---|
| Frontend | Next.js 15 (App Router, Server Components y Server Actions), React 18, TypeScript |
| Diseño | Tailwind CSS, shadcn/ui (Radix), Framer Motion, Three.js |
| IA | Genkit con Gemini (asesor de la portada y reportes de avance) |
| Base de datos | PostgreSQL en Supabase, RLS en todas las tablas, funciones SQL para errores y frenos |
| Formularios | React Hook Form + Zod, en el navegador y otra vez en el servidor |
| Correo | SMTP de Zoho (solicitudes de cotización, presupuestos, avisos a clientes y errores) |
| Documentos | PDF del presupuesto armado en el servidor con pdf-lib |
| Tareas programadas | Vercel Schedules (avisos diarios de vencimiento) |
| Medición | Google Analytics 4 con consentimiento |
| SEO | Metadata por página, `opengraph-image`, `sitemap`, `robots`, JSON-LD (`ProfessionalService`, `FAQPage`) y `llms.txt` |
| Deploy | Vercel, dominio `teolabs.app` |

---

## Puesta en marcha

```bash
git clone https://github.com/StevenNunez/Teo-Labs.git
cd Teo-Labs
npm install

cp .env.example .env   # Gemini, Supabase, clave del panel y correo
```

**1. Base de datos.** Un proyecto de Supabase con las tablas de clientes, proyectos,
etapas, pagos, presupuestos, solicitudes, avisos, registro de errores y frenos de uso, todas con RLS activo. El
esquema se aplica desde el SQL Editor de Supabase y no se publica en este repositorio.

**2. Arrancar.**

```bash
npm run dev          # http://localhost:3000
npm run build        # build de producción
npm run typecheck    # tsc --noEmit
npm run genkit:dev   # consola de desarrollo de Genkit para probar los flujos de IA
```

Sin las variables de Supabase el sitio público funciona igual; el panel muestra cómo
configurarlo en vez de datos.

---

## Estructura

```
src/
├── app/
│   ├── page.tsx               portada
│   ├── portafolio-web/        portafolio
│   ├── demo/                  maquetas por rubro (noindex)
│   ├── privacidad/ terminos/  legales
│   ├── admin/                 panel: ingreso, inicio, solicitudes, proyectos, clientes y registro
│   ├── admin/presupuestos/    presupuestos: lista, editor, catálogo, PDF y vista previa
│   ├── servicios/[slug]/      una página por servicio
│   ├── seguimiento/[id]/      página privada de avance para el cliente
│   ├── presupuesto/[id]/      presupuesto del cliente: ver, descargar y aceptar
│   ├── api/avisos/            tarea diaria de avisos de vencimiento
│   ├── api/errores/           recibe los errores de pantalla
│   ├── error.tsx not-found.tsx
│   └── sitemap.ts robots.ts opengraph-image.tsx
├── ai/flows/                  asesor de la portada y reporte de avance (Genkit)
├── components/
│   ├── sections/              secciones de la portada, cotizador y asesor
│   ├── layout/                cabecera, pie, cookies, Analytics, WhatsApp
│   ├── panel/                 menú, formularios y listas del panel
│   ├── demo/                  kit común de las demos
│   └── ui/                    componentes base y firma InteractiveLogo
├── lib/                       Supabase, clave del panel, frenos, errores, correo, SEO
├── instrumentation.ts         errores del servidor al registro
└── middleware.ts              sesión de /admin

public/                        logos y capturas de los proyectos
```

---

## Deploy en Vercel

Cada push a `main` publica una versión nueva. Variables en el proyecto de Vercel: las de
[`.env.example`](.env.example). El dominio principal es `teolabs.app`;
`www.teolabs.app` redirige a él con 308, igual que el canonical que declara el sitio.

---

## Seguridad

- `.env` nunca se sube al repositorio; `.env.example` solo trae los nombres.
- `SUPABASE_SERVICE_ROLE_KEY` se usa solo en el servidor (`import 'server-only'`) y jamás
  lleva prefijo `NEXT_PUBLIC_`.
- RLS activo en todas las tablas; la clave pública solo puede insertar solicitudes.
- `/admin` con clave comparada en tiempo constante, freno de intentos por IP y sesión en cookie
  firmada que el navegador no puede leer, verificada también en cada acción.
- El seguimiento es público por diseño y se protege con un id UUID imposible de adivinar;
  no muestra datos comerciales.
- El enlace del presupuesto lleva un token al azar; en la base se guarda solo su huella
  (sha-256), y uno nuevo invalida el anterior.
- La tarea diaria exige `CRON_SECRET` y solo escribe a clientes desde producción.
- Frenos por IP en el asesor de IA y en el registro de errores.

---

<div align="center">

### Construido por Teo Labs

Diseño, arquitectura e ingeniería de **[Teo Labs](https://www.teolabs.app)** ®

*Software que ya corre en empresas reales.*

</div>
