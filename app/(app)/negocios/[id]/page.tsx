import { notFound, redirect } from "next/navigation";
import { AlertTriangle, ArrowLeft, ScrollText } from "lucide-react";
import Link from "next/link";

// Las tres pestanas que miran datos del inquilino van por /api/platform/**:
// desde que existe la sesion de soporte, la puerta del negocio pide el negocio
// propio o una sesion viva, y esta pantalla no es ninguna de las dos cosas -es
// la plataforma mirando a un cliente-. La consulta es la misma; lo que cambia es
// que la URL dice por donde se entro.
import {
  BackendError,
  getBusinessProfile,
  getCustomerTypeClassification,
  getDispatchRouting,
  getConsumoIaAsPlatform,
  getBusinessGovernance,
  getPlatformAgentsInheritancePreview,
  getPlatformBusinessAgentTools,
  listPlatformBusinessAgents,
  listPlatformAgentToolCategories,
  listAuditEventsAsPlatform,
  listRecargasIa,
  listPlans,
  listPlatformAssistantTools,
  listTeamAsPlatform,
} from "@/lib/api";
import { getUser } from "@/lib/session";
import type { BusinessProfile } from "@/types";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { AuditLogTable } from "@/components/ajustes/audit-log-table";
import { StatusBadge } from "@/components/negocios/status-badge";
import { FichaTabs, vistaDe } from "@/components/negocios/ficha/ficha-tabs";
import { GeneralTab } from "@/components/negocios/ficha/general-tab";
import { getSession } from "@/lib/session";
import { disponibilidadPersonal, operacionesPersonales } from "@/lib/asistentes-personales";
import { ModuloAsistentesPersonales } from "@/components/asistentes-personales/plataforma";
import { ModulosTab } from "@/components/negocios/ficha/modulos-tab";
import { HerramientasTab } from "@/components/negocios/ficha/herramientas-tab";
import { HerramientasDeAgentesTab } from "@/components/negocios/ficha/herramientas-de-agentes-tab";
import { AgentesTab } from "@/components/negocios/ficha/agentes-tab";
import { PlanTab } from "@/components/negocios/ficha/plan-tab";
import { CanalesTab } from "@/components/negocios/ficha/canales-tab";
import { EquipoTab } from "@/components/negocios/ficha/equipo-tab";
import { IaTab } from "@/components/negocios/ficha/ia-tab";

export const metadata = { title: "Ficha del negocio" };

/**
 * La ficha de un negocio, para quien da soporte a la plataforma.
 *
 * Es la pantalla que se abre cuando un cliente escribe "tengo un problema con
 * mi cuenta": quien es, si esta activo, quien es el dueno, cuando se movio algo,
 * que modulos tiene, por donde recibe, cual de sus canales se cayo, quien tiene
 * acceso y que ha pasado ultimamente. La idea es no tener que abrir la base de
 * datos para contestar ninguna de esas.
 *
 * <h3>Lo que esta pantalla NO hace</h3>
 *
 * No edita el contenido del negocio. No hay prompt, ni conocimiento, ni
 * catalogo, ni ajustes de operacion, y no es que falten: el panel de plataforma
 * administra la relacion entre la plataforma y el negocio, no lo que el negocio
 * escribio. Cambiarle a un cliente su manual del agente desde un panel que el no
 * ve es una modificacion que no pidio y de la que puede enterarse tarde.
 *
 * Tampoco hay plan, ni saldo, ni pagos: el plan se guarda pero no lleva precio y
 * no hay pasarela conectada. Sale como lectura en General.
 *
 * <h3>Una consulta por pestana, no cinco por carga</h3>
 *
 * La pestana viaja en la URL y cada una pide solo lo suyo. General, Modulos y
 * Canales salen de la misma llamada -son la misma foto y se pintan juntas-;
 * Equipo y Registro tienen sus propios endpoints, que ya existian, y solo se
 * llaman cuando se abren. Traerlo todo siempre significaria pedir la bitacora
 * entera de un cliente -con sus correos y sus IPs- para ensenar su nombre.
 *
 * <h3>Sobre el guardia de aqui</h3>
 *
 * Es de experiencia, no de seguridad. Quien no sea super admin no deberia ver
 * esta pantalla, pero quien la abra a mano se encuentra un 403 del backend, que
 * es donde vive el permiso de verdad: cada endpoint que la alimenta lo
 * comprueba por su cuenta.
 */
export default async function FichaNegocioPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ vista?: string; page?: string }>;
}) {
  const [{ id }, filtros, user] = await Promise.all([params, searchParams, getUser()]);

  // A la raiz y no a una ruta fija: es ella la que sabe donde aterriza cada rol.
  if (user?.role !== "SUPER_ADMIN") redirect("/");

  const vista = vistaDe(filtros.vista);

  const perfil = await pedir(() => getBusinessProfile(id));

  return (
    <PageContainer>
      <Link
        href="/negocios"
        className="mb-4 inline-flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" aria-hidden />
        Negocios
      </Link>

      <PageHeader
        title={perfil.name}
        description={`${perfil.slug} · alta el ${fechaCorta(perfil.createdAt)}`}
        action={<StatusBadge status={perfil.status} />}
      />

      <FichaTabs businessId={id} activa={vista} />

      {vista === "general" && <GeneralTab perfil={perfil} />}
      {vista === "plan" && <Plan businessId={id} perfil={perfil} />}
      {vista === "modulos" && <Modulos businessId={id} perfil={perfil} />}
      {vista === "herramientas-agentes" && <HerramientasDeAgentes businessId={id} />}
      {vista === "agentes" && <Agentes businessId={id} />}
      {vista === "herramientas" && <Herramientas businessId={id} />}
      {vista === "ia" && <Ia businessId={id} />}
      {vista === "canales" && <CanalesTab businessId={id} canales={perfil.channels} />}
      {vista === "equipo" && <Equipo businessId={id} />}
      {vista === "registro" && <Registro businessId={id} page={Number(filtros.page ?? 0) || 0} />}
    </PageContainer>
  );
}

/**
 * El plan del negocio y el catalogo con el que cambiarlo.
 *
 * El catalogo se pide SOLO en esta pestana y solo los activos: es la lista con
 * la que se puede asignar, y traerla al abrir la ficha significaria pedir el
 * catalogo entero cada vez que alguien mira los canales de un cliente. El plan
 * actual ya viene en la ficha, asi que General se pinta sin este viaje.
 */
async function Plan({ businessId, perfil }: { businessId: string; perfil: BusinessProfile }) {
  const disponibles = await pedir(() => listPlans(false));

  return (
    <PlanTab
      businessId={businessId}
      plan={perfil.plan}
      assignedAt={perfil.planAssignedAt}
      disponibles={disponibles}
    />
  );
}

/**
 * Los modulos y el interruptor de la clasificacion inteligente de clientes
 * (V285). El estado del interruptor se pide SOLO en esta pestana; si no se
 * puede leer, la tarjeta lo dice y la lista de modulos sigue funcionando.
 */
async function Modulos({ businessId, perfil }: { businessId: string; perfil: BusinessProfile }) {
  const session = await getSession();
  const personal = session?.user.role === "SUPER_ADMIN" && !session.support;
  const [clasificacion, despacho, disponibilidad, operaciones] = await Promise.all([
    getCustomerTypeClassification(businessId).catch((e: unknown) =>
      e instanceof BackendError ? e.message : "No se pudo leer el estado de la clasificacion inteligente.",
    ),
    getDispatchRouting(businessId).catch((e: unknown) =>
      e instanceof BackendError ? e.message : "No se pudo leer el estado de la asignacion por destino.",
    ),
    personal ? disponibilidadPersonal(businessId).catch(() => null) : null,
    personal ? operacionesPersonales(businessId).catch(() => null) : null,
  ]);
  return (
    <div className="space-y-4">
      <ModulosTab
        businessId={businessId}
        actuales={perfil.modules}
        clasificacion={clasificacion}
        despacho={despacho}
      />
      {personal && <ModuloAsistentesPersonales businessId={businessId} actorId={session.user.userId}
        enabled={disponibilidad?.enabled ?? null} operations={operaciones} />}
    </div>
  );
}

/**
 * Que herramientas puede llegar a tener el asistente de este negocio.
 *
 * Se piden SOLO en esta pestana y por lo mismo que el catalogo de planes: la
 * lista sale del backend -que sabe cuales existen y cuales aplican a este
 * negocio- y traerla al abrir la ficha significaria pedirla cada vez que
 * alguien mira los canales de un cliente.
 */
async function Herramientas({ businessId }: { businessId: string }) {
  const herramientas = await pedir(() => listPlatformAssistantTools(businessId));
  return <HerramientasTab businessId={businessId} iniciales={herramientas} />;
}

/**
 * Que herramientas del catalogo tienen disponibles los agentes de clientes de
 * este negocio (fase 3). Solo en esta pestana, como las demas: la ficha y las
 * categorias del catalogo, que es como se agrupan.
 */
async function HerramientasDeAgentes({ businessId }: { businessId: string }) {
  const [ficha, categorias, gobierno] = await Promise.all([
    pedir(() => getPlatformBusinessAgentTools(businessId)),
    pedir(() => listPlatformAgentToolCategories()),
    // El modo y sus requisitos (fase 5). Si no se puede calcular, la pestana se ensena igual.
    getBusinessGovernance(businessId).catch(() => null),
  ]);
  return (
    <HerramientasDeAgentesTab businessId={businessId} inicial={ficha} categorias={categorias} gobierno={gobierno} />
  );
}

/**
 * Los agentes del negocio con sus propiedades y sus herramientas, y la herencia
 * de los que ya existian (fase 4). Solo en esta pestana. La vista previa de la
 * herencia solo lee: nada se ejecuta al abrir.
 */
async function Agentes({ businessId }: { businessId: string }) {
  const [agentes, herencia, gobierno] = await Promise.all([
    pedir(() => listPlatformBusinessAgents(businessId)),
    // Si no se puede calcular, la lista se ensena igual.
    getPlatformAgentsInheritancePreview(businessId).catch(() => null),
    getBusinessGovernance(businessId).catch(() => null),
  ]);
  return (
    <AgentesTab businessId={businessId} inicial={agentes} herencia={herencia} modo={gobierno?.modo ?? null} />
  );
}

/**
 * El cupo de IA del negocio y sus recargas. Solo en esta pestana, por lo mismo
 * que las demas: nadie tiene que sumar un mes de consumo para ver los canales.
 */
async function Ia({ businessId }: { businessId: string }) {
  const [consumo, recargas] = await Promise.all([
    pedir(() => getConsumoIaAsPlatform(businessId)),
    pedir(() => listRecargasIa(businessId)),
  ]);
  return <IaTab businessId={businessId} consumo={consumo} recargas={recargas} />;
}

/**
 * El equipo del negocio.
 *
 * Llama al endpoint que ya sirve la pantalla de Equipo del dueno, que deja pasar
 * al super admin y devuelve solo campos publicos. No se creo uno nuevo: un
 * segundo listado de usuarios seria un segundo sitio donde comprobar que no se
 * escapa un dato sensible, y el segundo es el que se olvida.
 */
async function Equipo({ businessId }: { businessId: string }) {
  const equipo = await pedir(() => listTeamAsPlatform(businessId));
  return <EquipoTab businessId={businessId} equipo={equipo} />;
}

/**
 * La bitacora del negocio, la misma que ve su dueno.
 *
 * Aqui aparecen tambien los cambios que hizo la plataforma —encender un modulo,
 * desconectar un canal—, firmados como soporte. No se filtran ni se esconden:
 * una bitacora que omite los accesos de quien la construye no es una bitacora.
 *
 * Sin filtros de persona ni de modulo, a diferencia de la pantalla del dueno:
 * quien abre esto viene a ver que paso ultimamente en una cuenta concreta, no a
 * auditarla a fondo. La paginacion si, que es lo que permite seguir bajando.
 */
async function Registro({ businessId, page }: { businessId: string; page: number }) {
  let pagina;
  try {
    // Sin pasar por `pedir`: cuando esto corre, la ficha ya se cargo, asi que
    // el negocio existe y la sesion vale. Un fallo aqui es de la consulta de la
    // bitacora y solo se lleva por delante esta pestana. Ademas `pedir` puede
    // lanzar el corte de Next -notFound, redirect- y este catch se lo tragaria.
    pagina = await listAuditEventsAsPlatform(businessId, { page });
  } catch {
    return (
      <div className="rounded-xl border border-border bg-card">
        <EmptyState
          icon={AlertTriangle}
          title="No pudimos cargar el registro"
          description="Vuelve a intentarlo en un momento. Los eventos siguen guardados: esto solo afecta a la consulta."
        />
      </div>
    );
  }

  if (pagina.items.length === 0) {
    return (
      <div className="rounded-xl border border-border bg-card">
        <EmptyState
          icon={ScrollText}
          title="Todavia no hay actividad registrada"
          description="Aqui apareceran los cambios de configuracion, de equipo y de canales de este negocio, incluidos los que haga la plataforma."
        />
      </div>
    );
  }

  return <AuditLogTable pagina={pagina} basePath={`/negocios/${businessId}`} />;
}

/**
 * Una consulta de la ficha, con el 404 tratado como lo que es aqui.
 *
 * No se usa {@code withValidSession}, y esa es la unica diferencia que importa:
 * aquel convierte el 404 en cerrar sesion, y esta bien donde nacio -para el
 * dueno de un negocio, "tu negocio no existe" significa que su sesion quedo
 * huerfana-. Aqui no: el super admin mira la cuenta de OTRO, y un id que no
 * existe no dice nada sobre su sesion. Pasandolo por alli, teclear mal un
 * identificador echaba a soporte del panel.
 *
 * El 401 si sigue significando lo mismo -esta sesion ya no vale- y se trata
 * igual que en el resto del panel.
 */
async function pedir<T>(consulta: () => Promise<T>): Promise<T> {
  try {
    return await consulta();
  } catch (e) {
    if (e instanceof BackendError && e.status === 401) {
      redirect("/logout?motivo=expirada");
    }
    // Un id que no existe no es un fallo de la pantalla: la frontera de error
    // diria "no se pudo cargar" y mandaria a reintentar algo que nunca va a
    // funcionar.
    if (e instanceof BackendError && e.status === 404) notFound();
    throw e;
  }
}

function fechaCorta(iso: string): string {
  return new Intl.DateTimeFormat("es-CO", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "America/Bogota",
  }).format(new Date(iso));
}
