import Link from "next/link";
import { BackendError, getBusiness } from "@/lib/api";
import { getSession } from "@/lib/session";
import { guardarAsistentePersonal } from "@/lib/actions/asistentes-personales";
import {
  capacidadesPersonales, herramientasPersonales, miAsistente, paginaPersonal, preferenciasPersonales,
  type Confirmacion, type ConversacionPersonal, type Cursor, type Ejecucion, type MensajePersonal, type Mio,
} from "@/lib/asistentes-personales";
import {
  campoPersonal, esUuid, ESTADO_ASISTENTE, ESTADO_EJECUCION, ESTADO_ENTREGA,
  leerCursor, NOMBRES_HERRAMIENTAS, RUTA_PERSONAL,
} from "@/lib/estado-asistente-personal";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { Alert } from "@/components/ui/alert";
import { FormularioPersonal } from "@/components/asistentes-personales/formulario";
import { CapacidadesDeComunicacion } from "@/components/asistentes-personales/capacidades";
import { HerramientasPersonales } from "@/components/asistentes-personales/herramientas";
import { AudioPrivado, CopiarComando, SuperficiePrivada } from "@/components/asistentes-personales/privacidad";

export const metadata = { title: "Mi asistente personal" };
const tabs = { preferencias: "Personalización", historial: "Historial privado", confirmaciones: "Confirmaciones", ejecuciones: "Ejecuciones" };
const card = "space-y-3 rounded-xl border border-border bg-card p-4 sm:p-5";
const enlace = "font-medium text-primary underline underline-offset-4";
const fecha = new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Bogota" });

type Query = { vista?: string; conversacion?: string; beforeId?: string; beforeAt?: string };
type Contexto = { businessId: string; actorId: string; assistantId: string; revision: number };

export default async function MiAsistentePersonalPage({ searchParams }: { searchParams: Promise<Query> }) {
  const session = await getSession();
  const businessId = session?.user.businessId;
  const content = session && businessId && !session.support && session.user.role !== "SUPER_ADMIN"
    ? await contenidoPersonal(businessId, session.user.userId, searchParams)
        .catch((error: unknown) => <AlertaPrivada error={error} />)
    : <Alert variant="error">Tu sesión no tiene acceso al espacio personal.</Alert>;

  return <PageContainer content>
    <PageHeader title="Mi asistente personal" description="Personaliza tu asistente y consulta tu actividad privada de WhatsApp." />
    {content}
  </PageContainer>;
}

async function contenidoPersonal(businessId: string, actorId: string, searchParams: Promise<Query>) {
  const business = await getBusiness(businessId);
  if (!business.modules?.includes("PERSONAL_ASSISTANTS")) {
    return <Alert variant="info">El módulo está deshabilitado para este negocio.</Alert>;
  }

  const mine = await miAsistente(businessId);
  const query = await searchParams;
  if (!mine.profile) {
    return <section className={card}><h2 className="font-medium">Aún no tienes un asistente personal</h2>
      <p className="text-sm text-muted-foreground">Solicita a un administrador del negocio que configure tu acceso.</p></section>;
  }

  const {id, revision} = mine.profile.assistant;
  const ctx = {businessId, actorId, assistantId: id, revision};
  const view = query.vista && Object.hasOwn(tabs, query.vista) ? query.vista : "preferencias";
  return <SuperficiePrivada key={actorId + ":" + businessId + ":" + id}>
    <EstadoPersonal mine={mine} />
    <nav aria-label="Mi asistente personal" className="flex flex-wrap gap-2">
      {Object.entries(tabs).map(([key, label]) => (
        <Link prefetch={false} key={key} aria-current={view === key ? "page" : undefined}
          href={ruta({vista: key})} className={view === key
            ? "rounded-lg bg-primary/10 px-3 py-2 text-sm font-medium text-primary"
            : "rounded-lg border border-border px-3 py-2 text-sm hover:bg-accent"}>{label}</Link>
      ))}
    </nav>
    {await panel(ctx, view, query)}
  </SuperficiePrivada>;
}

function EstadoPersonal({mine}: {mine: Mio}) {
  const profile = mine.profile!;
  const binding = profile.binding;
  const operativo = profile.assistant.status === "ACTIVE" && binding?.status === "ACTIVE" && mine.line;
  return <section className={card}>
    <h2 className="font-medium">Acceso por WhatsApp</h2>
    <div className="grid gap-2 text-sm sm:grid-cols-2">
      <p>Asistente · <strong>{ESTADO_ASISTENTE[profile.assistant.status]}</strong></p>
      <p>Vinculación · <strong>{binding ? ESTADO_ASISTENTE[binding.status] : "Sin asignar"}</strong></p>
      {binding && <p>Tu número autorizado · {binding.phone}</p>}
      {binding && <p>Línea receptora · {mine.line ? mine.line.phone ?? "WhatsApp empresarial (consulta el número con tu administrador)" : "No disponible"}</p>}
    </div>
    <p className="text-sm text-muted-foreground">{operativo ? "Tu acceso está activo en la línea indicada." : "El acceso por WhatsApp no está operativo. Puedes seguir consultando tu actividad privada."}</p>
  </section>;
}

function AlertaPrivada({error}: {error: unknown}) {
  const denied = error instanceof BackendError && [401, 403].includes(error.status);
  return <Alert variant="error">{denied ? "Tu sesión no tiene acceso a este contenido." : "No se pudo consultar la información. Actualiza la página para intentarlo de nuevo."}</Alert>;
}

async function panel(ctx: Contexto, vista: string, query: Query) {
  try {
    const cursor = leerCursor(query.beforeAt, query.beforeId);
    if (vista === "historial") return await historial(ctx, query.conversacion, cursor);
    if (vista === "confirmaciones") return await confirmaciones(ctx, cursor);
    if (vista === "ejecuciones") return await ejecuciones(ctx, cursor);
    return await preferencias(ctx);
  } catch (error) {
    return <AlertaPrivada error={error} />;
  }
}

async function preferencias(ctx: Contexto) {
  const {businessId, assistantId, actorId, revision} = ctx;
  const [p, tools, capabilities] = await Promise.all([
    preferenciasPersonales(businessId, assistantId),
    herramientasPersonales(businessId, assistantId).catch(() => null),
    capacidadesPersonales(businessId, assistantId).catch(() => null),
  ]);
  const modes = capabilities?.allowedResponseModes ?? ["TEXT"];
  const selectedMode = modes.includes(p.responseMode) ? p.responseMode : "TEXT";
  const textAreas = [
    {name: "personality", label: "Personalidad", value: p.personality, max: 1000},
    {name: "instructions", label: "Instrucciones personalizadas", value: p.instructions, max: 4000},
    {name: "interactionPreferences", label: "Preferencias de interacción", value: p.interactionPreferences, max: 1000},
  ];
  return <>
    <CapacidadesDeComunicacion profile={capabilities} />
    <section className={card}>
      <h2 className="font-medium">Preferencias privadas</h2>
      <FormularioPersonal submit={guardarAsistentePersonal.bind(null, businessId, actorId, assistantId, "preferencias")} label="Guardar preferencias" disabled={!capabilities}>
        <input type="hidden" name="revision" value={revision} />
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-sm"><span>Nombre del asistente</span>
            <input name="name" required maxLength={100} defaultValue={p.name} className={campoPersonal} />
          </label>
          <label className="space-y-1 text-sm"><span>Tono de comunicación</span>
            <input name="tone" maxLength={200} defaultValue={p.tone ?? ""} className={campoPersonal} />
          </label>
        </div>
        {textAreas.map((field) => <label key={field.name} className="block space-y-1 text-sm">
          <span>{field.label}</span>
          <textarea name={field.name} maxLength={field.max} defaultValue={field.value ?? ""} className={campoPersonal} rows={3} />
          <span className="text-xs text-muted-foreground">Máximo {field.max.toLocaleString("es-CO")} caracteres.</span>
        </label>)}
        <label className="block space-y-1 text-sm"><span>Modalidad de respuesta</span>
          <select name="responseMode" key={String(modes.length)} defaultValue={selectedMode} className={campoPersonal}>
            <option value="TEXT">Texto · respuestas escritas</option>
            {modes.includes("AUDIO") && <option value="AUDIO">Audio · notas de voz cuando el contenido lo permita</option>}
            {modes.includes("AUTO") && <option value="AUTO">Automático · se adapta al mensaje</option>}
          </select>
        </label>
        {selectedMode !== p.responseMode && <p className="text-xs text-muted-foreground">
          Tu preferencia anterior se conserva hasta que guardes otra. Si guardas este formulario, eliges Texto.
        </p>}
        <p className="text-xs text-muted-foreground">Enlaces, confirmaciones y errores pueden enviarse por escrito. El modelo de IA es el configurado por el negocio.</p>
      </FormularioPersonal>
    </section>
    {tools ? <HerramientasPersonales businessId={businessId} actorId={actorId} assistantId={assistantId} tools={tools} editable /> :
      <Alert variant="error">No se pudieron consultar las herramientas disponibles.</Alert>}
  </>;
}

function ruta(query: Query) {
  return { pathname: RUTA_PERSONAL, query };
}

function Paginacion({query, next}: {query: Query; next: Cursor | null}) {
  return <div className="flex flex-wrap gap-4 text-sm">
    {query.beforeId && <Link prefetch={false} className={enlace} href={ruta({vista: query.vista, conversacion: query.conversacion})}>Volver a los más recientes</Link>}
    {next && <Link prefetch={false} className={enlace} href={ruta({...query, ...next})}>Ver anteriores</Link>}
  </div>;
}

async function historial(ctx: Contexto, conversation: string | undefined, cursor?: Cursor) {
  const {businessId, assistantId} = ctx;
  if (conversation && !esUuid(conversation)) return <Alert variant="error">La conversación solicitada no está disponible.</Alert>;
  if (!conversation) {
    const page = await paginaPersonal<ConversacionPersonal>(businessId, assistantId, "conversations", cursor);
    return <section className={card}>
      <h2 className="font-medium">Conversaciones privadas</h2>
      {!page.items.length && <p className="text-sm text-muted-foreground">Todavía no hay conversaciones personales.</p>}
      <ul className="divide-y divide-border">
        {page.items.map((row) => <li key={row.id} className="py-2 text-sm">
          <Link prefetch={false} className={enlace} href={ruta({vista: "historial", conversacion: row.id})}>
            Conversación del {fecha.format(new Date(row.createdAt))}
          </Link>
        </li>)}
      </ul>
      <Paginacion query={{vista: "historial", ...cursor}} next={page.next} />
    </section>;
  }

  const page = await paginaPersonal<MensajePersonal>(businessId, assistantId, "conversations/" + conversation + "/messages", cursor);
  return <section className={card}>
    <Link prefetch={false} className={enlace + " text-sm"} href={ruta({vista: "historial"})}>Volver a conversaciones</Link>
    <h2 className="font-medium">Mensajes de WhatsApp</h2>
    {!page.items.length && <p className="text-sm text-muted-foreground">No hay mensajes en esta página.</p>}
    <ul className="space-y-3">
      {page.items.map((row) => (
        <li key={row.id} className="space-y-2 rounded-lg border border-border p-3 text-sm">
          <div className="flex flex-wrap justify-between gap-2">
            <strong>{row.role === "USER" ? "Tú" : "Tu asistente"}</strong>
            <time dateTime={row.createdAt} className="text-muted-foreground">{fecha.format(new Date(row.createdAt))}</time>
          </div>
          {row.content && <p className="whitespace-pre-wrap break-words">{row.content}</p>}
          {row.mediaType?.startsWith("audio/") && <AudioPrivado mime={row.mediaType}
            url={"/api/mi-asistente-personal/audio?" + new URLSearchParams({asistente: assistantId, conversacion: conversation, mensaje: row.id})} />}
          {row.transcript && <p className="whitespace-pre-wrap break-words text-muted-foreground">Transcripción · {row.transcript}</p>}
        </li>
      ))}
    </ul>
    <Paginacion query={{vista: "historial", conversacion: conversation, ...cursor}} next={page.next} />
  </section>;
}

async function confirmaciones(ctx: Contexto, cursor?: Cursor) {
  const page = await paginaPersonal<Confirmacion>(ctx.businessId, ctx.assistantId, "confirmations", cursor);
  return <section className={card}>
    <h2 className="font-medium">Confirmaciones pendientes</h2>
    <p className="text-sm text-muted-foreground">Envía el comando desde tu WhatsApp autorizado. Copiarlo aquí no ejecuta la operación.</p>
    {!page.items.length && <p className="text-sm">No tienes confirmaciones pendientes.</p>}
    <ul className="space-y-3">
      {page.items.map((row) => <li key={row.id} className="space-y-2 rounded-lg border border-border p-3 text-sm">
        <h3 className="font-medium">{NOMBRES_HERRAMIENTAS[row.tool] ?? "Operación propuesta"}</h3>
        <p className="whitespace-pre-wrap break-words">{row.exactContent}</p>
        <p className="text-xs text-muted-foreground">Pendiente · Creada {fecha.format(new Date(row.createdAt))} · Expira {fecha.format(new Date(row.expiresAt))}</p>
        <CopiarComando command={"CONFIRMAR " + row.id} />
        <CopiarComando command={"CANCELAR " + row.id} />
      </li>)}
    </ul>
    <Paginacion query={{vista: "confirmaciones", ...cursor}} next={page.next} />
  </section>;
}

async function ejecuciones(ctx: Contexto, cursor?: Cursor) {
  const page = await paginaPersonal<Ejecucion>(ctx.businessId, ctx.assistantId, "executions", cursor);
  return <section className={card}>
    <h2 className="font-medium">Ejecuciones personales</h2>
    {!page.items.length && <p className="text-sm text-muted-foreground">Aún no hay actividad en esta página.</p>}
    <ul className="divide-y divide-border">
      {page.items.map((row) => <li key={row.id} className="space-y-1 py-2 text-sm">
        <strong>{ESTADO_EJECUCION[row.status] ?? "Estado no disponible"}</strong>
        <p className="text-muted-foreground">{fecha.format(new Date(row.receivedAt))}
          {row.deliveryStatus && ESTADO_ENTREGA[row.deliveryStatus] ? " · " + ESTADO_ENTREGA[row.deliveryStatus] : ""}</p>
        {row.status === "UNCERTAIN" && <p>Revisa en WhatsApp si el envío se realizó antes de intentar otra vez.</p>}
      </li>)}
    </ul>
    <Paginacion query={{vista: "ejecuciones", ...cursor}} next={page.next} />
  </section>;
}
