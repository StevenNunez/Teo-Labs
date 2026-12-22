import { supabaseAdmin } from '@/lib/supabase-admin';
import type {
  AvisoEnviado,
  Client,
  ErrorRegistrado,
  Pago,
  ProjectStep,
  ProjectWithClient,
  Solicitud,
} from '@/lib/admin-types';

/**
 * Consultas del panel y del seguimiento. Solo servidor: importa supabase-admin.
 *
 * "No hay filas" y "la consulta fallo" no son lo mismo: si se confunden, el
 * panel dice "todavia no hay proyectos" cuando en realidad falta aplicar una
 * migracion. Por eso cada lectura devuelve `ok: false` con el motivo.
 */

const PROJECT_COLUMNS =
  'id, client_id, name, type, status, payment, progress, current_step, next_milestone, ' +
  'delivery_date, maintenance_until, amount_clp, prototype_url, notes, avisos_automaticos, created_at, updated_at';
const CLIENT_COLUMNS = 'id, name, contact_name, email, whatsapp, razon_social, rut, created_at';
const PAGO_COLUMNS = 'id, project_id, fecha, monto, medio, nota';
const AVISO_COLUMNS = 'id, tipo, automatico, para, asunto, created_at, project_id, presupuesto_id, client_id';

export const esUuid = (id: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

/** Lo leido, o por que no se pudo. Va como dato: Next esconde el mensaje de las excepciones en produccion. */
export type Leido<T> = { ok: true; data: T } | { ok: false; falta: boolean; message: string };

/** Falta una tabla, columna o funcion: hay una migracion sin aplicar en Supabase. */
const faltaMigracion = (message: string) => message.includes('schema cache') || message.includes('does not exist');

/** Junta varias consultas: si una falla, falla el conjunto y dice cual fue el problema. */
async function leer<T>(consulta: () => Promise<T>): Promise<Leido<T>> {
  if (!supabaseAdmin) return { ok: false, falta: false, message: 'La base de datos no está configurada en este entorno.' };
  try {
    return { ok: true, data: await consulta() };
  } catch (e) {
    const message = (e as Error).message;
    console.error('[panel] no se pudo leer:', message);
    return { ok: false, falta: faltaMigracion(message), message };
  }
}

async function filas<T>(q: PromiseLike<{ data: unknown; error: { message: string } | null }>): Promise<T[]> {
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return (data ?? []) as T[];
}

const db = () => supabaseAdmin!;

type FilaProyecto = Omit<ProjectWithClient, 'pagado'> & { pagos: { monto: number }[] };
const conPagado = ({ pagos, ...p }: FilaProyecto): ProjectWithClient => ({
  ...p,
  pagado: pagos.reduce((t, x) => t + x.monto, 0),
});

const proyectos = () => db().from('projects').select(`${PROJECT_COLUMNS}, client:clients (id, name, contact_name, email, whatsapp), pagos (monto)`);

export const listarProyectos = () =>
  leer(async () => (await filas<FilaProyecto>(proyectos().order('created_at', { ascending: false }))).map(conPagado));

export const listarClientes = () => leer(() => filas<Client>(db().from('clients').select(CLIENT_COLUMNS).order('name')));

/** Clientes con cuantos proyectos y presupuestos tiene cada uno. */
export const listarClientesConResumen = () =>
  leer(async () =>
    (
      await filas<Client & { projects: { id: string }[]; presupuestos: { id: string }[] }>(
        db().from('clients').select(`${CLIENT_COLUMNS}, projects (id), presupuestos (id)`).order('name')
      )
    ).map(({ projects, presupuestos, ...c }) => ({ ...c, proyectos: projects.length, presupuestos: presupuestos.length }))
  );

/** La ficha de un proyecto: etapas, pagos y correos enviados. `data: null` si no existe. */
export const cargarProyecto = (id: string) =>
  leer(async () => {
    if (!esUuid(id)) return null;
    const [[fila], etapas, pagos, avisos] = await Promise.all([
      filas<FilaProyecto>(proyectos().eq('id', id)),
      filas<ProjectStep>(
        db().from('project_steps').select('id, project_id, position, name, description, status').eq('project_id', id).order('position')
      ),
      filas<Pago>(db().from('pagos').select(PAGO_COLUMNS).eq('project_id', id).order('fecha', { ascending: false })),
      filas<AvisoEnviado>(
        db().from('avisos').select(AVISO_COLUMNS).eq('project_id', id).order('created_at', { ascending: false }).limit(20)
      ),
    ]);
    return fila ? { proyecto: conPagado(fila), etapas, pagos, avisos } : null;
  });

export const cargarCliente = (id: string) =>
  leer(async () => {
    if (!esUuid(id)) return null;
    const [[cliente], suyos, avisos] = await Promise.all([
      filas<Client>(db().from('clients').select(CLIENT_COLUMNS).eq('id', id)),
      filas<FilaProyecto>(proyectos().eq('client_id', id).order('created_at', { ascending: false })),
      filas<AvisoEnviado>(
        db().from('avisos').select(AVISO_COLUMNS).eq('client_id', id).order('created_at', { ascending: false }).limit(20)
      ),
    ]);
    return cliente ? { cliente, proyectos: suyos.map(conPagado), avisos } : null;
  });

export const listarSolicitudes = () =>
  leer(() =>
    filas<Solicitud>(
      db()
        .from('leads')
        .select('id, name, email, whatsapp, project_details, estado, notas, client_id, created_at')
        .order('created_at', { ascending: false })
        .limit(300)
    )
  );

export const listarPagos = () =>
  leer(() =>
    filas<Pago & { project: { id: string; name: string } | null }>(
      db().from('pagos').select(`${PAGO_COLUMNS}, project:projects (id, name)`).order('fecha', { ascending: false })
    )
  );

export const listarAvisos = () =>
  leer(() =>
    filas<AvisoEnviado & { client: { name: string } | null }>(
      db().from('avisos').select(`${AVISO_COLUMNS}, client:clients (name)`).order('created_at', { ascending: false }).limit(200)
    )
  );

export const listarErrores = () =>
  leer(() =>
    filas<ErrorRegistrado>(
      db()
        .from('errores')
        .select('huella, origen, donde, mensaje, veces, primera_vez, ultima_vez, resuelto')
        .order('resuelto')
        .order('ultima_vez', { ascending: false })
        .limit(200)
    )
  );

/** Los numeros del menu. Si no se pueden leer, el menu sale igual, sin ellos. */
export async function contadoresDelPanel() {
  if (!supabaseAdmin) return { solicitudes: 0, errores: 0 };
  const [s, e] = await Promise.all([
    supabaseAdmin.from('leads').select('id', { count: 'exact', head: true }).eq('estado', 'nueva'),
    supabaseAdmin.from('errores').select('huella', { count: 'exact', head: true }).eq('resuelto', false),
  ]);
  return { solicitudes: s.count ?? 0, errores: e.count ?? 0 };
}

/** Lo unico del proyecto que sale en la pagina publica: sin montos, pagos ni notas. */
export type ProyectoPublico = Pick<
  ProjectWithClient,
  'id' | 'name' | 'status' | 'progress' | 'current_step' | 'delivery_date' | 'prototype_url'
> & { client: { name: string; contact_name: string | null } | null };

/**
 * Datos de /seguimiento/[id]: el proyecto, su cliente y la ruta de trabajo.
 *
 * Devuelve null si el id no existe o no es un UUID valido. Esa pagina es publica
 * (el cliente entra sin clave), y lo unico que la protege es que el id sea
 * imposible de adivinar: por eso son UUID y no 1, 2, 3.
 */
export async function getTrackedProject(
  id: string
): Promise<{ project: ProyectoPublico; steps: ProjectStep[] } | null> {
  if (!supabaseAdmin) return null;

  // Postgres responde con error 22P02 si el texto no es un UUID. Se corta antes
  // para no gastar una consulta en cada /seguimiento/loquesea.
  if (!esUuid(id)) return null;

  const { data, error } = await supabaseAdmin
    .from('projects')
    .select('id, name, status, progress, current_step, delivery_date, prototype_url, client:clients (name, contact_name)')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    console.error('No se pudo leer el proyecto:', error.message);
    return null;
  }
  if (!data) return null;

  const { data: steps, error: stepsError } = await supabaseAdmin
    .from('project_steps')
    .select('id, project_id, position, name, description, status')
    .eq('project_id', id)
    .order('position');

  if (stepsError) {
    console.error('No se pudieron leer las etapas:', stepsError.message);
  }

  return {
    project: data as unknown as ProyectoPublico,
    steps: (steps ?? []) as ProjectStep[],
  };
}
