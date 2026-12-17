import Link from "next/link";
import { BackendError, getBusiness, listAssistantChannels, listChannels, listTeam } from "@/lib/api";
import { requirePage } from "@/lib/access";
import { can } from "@/lib/permissions";
import { capacidadesPersonales, detallePersonal, herramientasPersonales, listarPersonales, sesionPersonal, type Detalle } from "@/lib/asistentes-personales";
import { guardarAsistentePersonal } from "@/lib/actions/asistentes-personales";
import { ESTADO_ASISTENTE, RUTA_ADMIN_PERSONAL, campoPersonal, esUuid } from "@/lib/estado-asistente-personal";
import { getSession } from "@/lib/session";
import { Alert } from "@/components/ui/alert";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { FormularioPersonal } from "@/components/asistentes-personales/formulario";
import { CapacidadesDeComunicacion } from "@/components/asistentes-personales/capacidades";
import { HerramientasPersonales } from "@/components/asistentes-personales/herramientas";
import { Vinculacion } from "@/components/asistentes-personales/vinculacion";

export const metadata = { title: "Asistentes personales" };
const card = "space-y-3 rounded-xl border border-border bg-card p-4 sm:p-5";
const link = "font-medium text-primary underline underline-offset-4";

export default async function AsistentesPersonalesPage({searchParams}: {
  searchParams: Promise<{ asistente?: string }>;
}) {
  const page = await getSession();
  return (
    <PageContainer content>
      <PageHeader title="Asistentes personales" description="Configura asistentes individuales y sus accesos de WhatsApp." />
      <div className="space-y-4">
        <Link className={link} href="/ajustes/asistente">Volver al asistente general</Link>
        {!page?.user.businessId || page.support
          ? <Alert variant="error">Tu sesión no tiene acceso a esta administración.</Alert>
          : <Administracion query={await searchParams} />}
      </div>
    </PageContainer>
  );
}

async function Administracion({query}: {query: {asistente?: string}}) {
  const access = await requirePage("GET_ASISTENTE_AJUSTES");
  const { user } = await sesionPersonal();
  const businessId = user.businessId!;
  const actorId = user.userId;
  let base;
  try {
    base = await getBusiness(businessId);
  } catch {
    return <Alert variant="error">No se pudo consultar el negocio.</Alert>;
  }
  if (!base.modules?.includes("PERSONAL_ASSISTANTS")) return <Alert variant="info">El módulo está deshabilitado para este negocio.</Alert>;
  const [rows, team, channels] = await Promise.all([
    listarPersonales(businessId).catch((error: unknown) => error),
    listTeam(businessId).catch(() => null),
    listChannels(businessId).catch(() => null),
  ]);
  if (!Array.isArray(rows)) return <Alert variant="error">{rows instanceof BackendError && rows.status === 403
    ? "No tienes permiso para consultar los asistentes de este negocio." : "No se pudo cargar la lista de asistentes."}</Alert>;
  const canReadBinding = can(access, "GET_ASISTENTE_CANALES");
  const canCreate = can(access, "PUT_ASISTENTE_AJUSTES");
  const canPost = can(access, "POST_ASISTENTE_CANALES");
  const canPut = can(access, "PUT_ASISTENTE_CANALES");
  const canDelete = can(access, "DELETE_ASISTENTE_CANALES");
  const people = team?.filter((person) => person.enabled && !rows.some((row) => row.ownerId === person.id));
  const lines = (channels ?? []).filter((row) => ["META", "YCLOUD"].includes(row.provider) && !row.tokenVencido)
    .map((row, index) => ({id: row.id, label: row.provider === "YCLOUD" && row.accountRef
      ? row.accountRef : row.senderRef?.startsWith("+") ? row.senderRef : "WhatsApp · línea " + (index + 1)}));
  const ownerName = (id: string) => id === actorId ? user.name : team?.find((person) => person.id === id)?.name ?? "Titular del negocio";
  const selected = typeof query.asistente === "string" && esUuid(query.asistente)
    ? rows.find((row) => row.id === query.asistente) : rows[0];
  const [details, tools, legacy, capabilities] = selected ? await Promise.all([
    detallePersonal(businessId, selected.id).catch(() => null),
    herramientasPersonales(businessId, selected.id).catch(() => null),
    canReadBinding && canPost && canDelete ? listAssistantChannels(businessId).catch(() => null) : null,
    capacidadesPersonales(businessId, selected.id).catch(() => null),
  ]) : [null, null, null, null];
  const row = details?.assistant ?? selected;
  const binding = details?.binding;
  const vigente = !!binding && binding.status !== "REVOKED";

  return <>
    {canCreate && <section className={card}>
      <h2 className="font-medium">Crear asistente personal</h2>
      {people == null ? <Alert variant="error">No se pudo cargar el equipo. Comprueba tu permiso para consultar miembros.</Alert> :
        people.length === 0 ? <p className="text-sm text-muted-foreground">Todos los miembros disponibles ya tienen asistente.</p> :
          <FormularioPersonal submit={guardarAsistentePersonal.bind(null, businessId, actorId, null, "crear")} label="Crear asistente"
            confirmacion="Confirmo el titular. El asistente se creará suspendido y podrá configurarse desde el listado.">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-sm"><span>Titular</span>
                <select name="ownerId" required defaultValue="" className={campoPersonal}>
                  <option value="">Selecciona un miembro</option>
                  {people.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}
                </select>
              </label>
              <label className="space-y-1 text-sm"><span>Nombre inicial del asistente</span>
                <input name="name" className={campoPersonal} required maxLength={100} />
              </label>
            </div>
          </FormularioPersonal>}
    </section>}
    <section className={card}>
      <h2 className="font-medium">Asistentes del negocio</h2>
      {!rows.length ? <p className="text-sm text-muted-foreground">Aún no hay asistentes configurados.</p> :
        <ul className="divide-y divide-border">
          {rows.map((item) => <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
            <Link className={link} aria-current={item.id === selected?.id ? "true" : undefined} prefetch={false}
              href={{ pathname: RUTA_ADMIN_PERSONAL, query: { asistente: item.id } }}>{ownerName(item.ownerId)}</Link>
            <span>{ESTADO_ASISTENTE[item.status]}</span>
          </li>)}
        </ul>}
    </section>
    {query.asistente && !selected && <Alert variant="error">El asistente solicitado no está disponible en este negocio.</Alert>}
    {row && <div className="space-y-4" key={row.id}>
      <section className={card}>
        <h2 className="font-medium">Administrar a {ownerName(row.ownerId)}</h2>
        <p className="text-sm">Asistente <strong>{ESTADO_ASISTENTE[row.status]}</strong></p>
        <EstadoDelVinculo details={details} visible={canReadBinding || row.ownerId === actorId} linea={lines.find((line) => line.id === binding?.channelId)?.label} />
        {details && canCreate && row.status !== "REVOKED" && (
          <FormularioPersonal submit={guardarAsistentePersonal.bind(null, businessId, actorId, row.id, "estado")}
            label={row.status === "ACTIVE" ? "Suspender asistente" : "Activar asistente"}
            confirmacion={row.status === "ACTIVE" ? "Confirmo que se detendrán las solicitudes personales de este asistente." : undefined}>
            <input type="hidden" name="revision" value={row.revision} />
            <input type="hidden" name="status" value={row.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE"} />
          </FormularioPersonal>
        )}
        {details && vigente && (canPut || canDelete) && (
          <div className="grid gap-4 border-t border-border pt-3 sm:grid-cols-2">
            {canPut && <EstadoVinculo businessId={businessId} actorId={actorId} id={row.id} revision={row.revision}
              estado={binding.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE"} />}
            {canDelete && <EstadoVinculo businessId={businessId} actorId={actorId} id={row.id} revision={row.revision} estado="REVOKED" />}
          </div>
        )}
      </section>
      {details && row.status !== "REVOKED" && (vigente ? canPut : canPost && canReadBinding) && (
        <section className={card}>
          <h2 className="font-medium">{vigente ? "Cambiar número o línea" : "Asignar WhatsApp manualmente"}</h2>
          {lines.length === 0 ? <p className="text-sm text-muted-foreground">No hay líneas de WhatsApp disponibles para seleccionar.</p> :
            <Vinculacion businessId={businessId} actorId={actorId} assistantId={row.id} revision={row.revision}
              titular={ownerName(row.ownerId)} lineas={lines} inicial={vigente ? binding : undefined} />}
        </section>
      )}
      {details && !vigente && row.status !== "REVOKED" && canReadBinding && canPost && canDelete && (
        <section className={card}>
          <h2 className="font-medium">Trasladar un acceso del asistente general</h2>
          {legacy === null ? <Alert variant="error">No se pudieron cargar los números del asistente general.</Alert> :
            !legacy.some((item) => item.revision !== undefined) || !lines.length
              ? <p className="text-sm text-muted-foreground">No hay accesos generales o líneas disponibles para el traslado.</p>
              : <Vinculacion businessId={businessId} actorId={actorId} assistantId={row.id} revision={row.revision}
                  titular={ownerName(row.ownerId)} lineas={lines} legacy={legacy} />}
        </section>
      )}
      <CapacidadesDeComunicacion profile={capabilities} admin={{
        businessId, actorId, assistantId: row.id, canEdit: canCreate && row.status !== "REVOKED",
      }} />
      {tools ? <HerramientasPersonales businessId={businessId} actorId={actorId} assistantId={row.id}
        tools={tools} editable={canCreate || row.ownerId === actorId} /> :
        <Alert variant="error">No se pudieron consultar las herramientas disponibles.</Alert>}
    </div>}
  </>;
}

function EstadoDelVinculo({details, visible, linea}: {details: Detalle | null; visible: boolean; linea?: string}) {
  if (!details || !visible) return <p className="text-sm text-muted-foreground">Vinculación no disponible con tu acceso.</p>;
  const binding = details.binding;
  if (!binding) return <p className="text-sm">Sin número personal asignado.</p>;
  const operativo = details.assistant.status === "ACTIVE" && binding.status === "ACTIVE" && linea;
  return <div className="grid gap-1 text-sm">
    <p>Vínculo <strong>{ESTADO_ASISTENTE[binding.status]}</strong> · {operativo ? "Operativo" : "No está operativo"}</p>
    <p>Número personal autorizado · {binding.phone}</p>
    <p>Línea empresarial receptora · {linea ?? "Sin disponibilidad confirmada"}</p>
  </div>;
}

function EstadoVinculo({businessId, actorId, id, revision, estado}: {
  businessId: string; actorId: string; id: string; revision: number; estado: "ACTIVE" | "SUSPENDED" | "REVOKED";
}) {
  const label = estado === "ACTIVE" ? "Reactivar vínculo" : estado === "SUSPENDED" ? "Suspender vínculo" : "Revocar vínculo";
  return <FormularioPersonal submit={guardarAsistentePersonal.bind(null, businessId, actorId, id, "estadoVinculo")}
    label={label} destructive={estado === "REVOKED"}
    confirmacion={estado === "ACTIVE" ? undefined : "Confirmo la interrupción del acceso por este número. El titular conservará su historial privado."}>
    <input type="hidden" name="revision" value={revision} />
    <input type="hidden" name="status" value={estado} />
  </FormularioPersonal>;
}
