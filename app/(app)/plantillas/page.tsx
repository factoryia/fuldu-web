import { FileText, MessageSquareOff } from "lucide-react";

import {
  BackendError,
  getCampaign,
  getCampaignSettings,
  getMetaAccount,
  getListasDeDifusion,
  getSegmentationOptions,
  listCampaignRecipients,
  listCampaigns,
  getTemplateAutomation,
  listAgents,
  listAutomationExclusions,
  listAutomationPermissions,
  listAutomationSends,
  listTags,
  listTemplates,
} from "@/lib/api";
import { getAccess, requirePage } from "@/lib/access";
import { can, canAny } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { PageHeader } from "@/components/layout/page-header";
import { PageContainer } from "@/components/layout/page-container";
import { CabeceraDeBandeja } from "@/components/canales/pestanas";
import { Alert } from "@/components/ui/alert";
import { EmptyState } from "@/components/ui/empty-state";
import { CambiarCuenta } from "@/components/plantillas/cambiar-cuenta";
import { ConnectMetaForm } from "@/components/plantillas/connect-meta-form";
import { CreateTemplateForm } from "@/components/plantillas/create-template-form";
import { PlantillasTabs, vistaDe, vistasDisponibles } from "@/components/plantillas/plantillas-tabs";
import { TemplateCard } from "@/components/plantillas/template-card";
import { Historial } from "@/components/plantillas/automatizacion/historial";
import { PanelDeAutomatizacion } from "@/components/plantillas/automatizacion/panel";
import { ListasDeDifusion } from "@/components/plantillas/listas/listas-de-difusion";
import { Segmentacion } from "@/components/plantillas/segmentacion/segmentacion";
import { CabeceraDeEnvios, DetalleDeCampana, ListaDeCampanas } from "@/components/plantillas/campanas/envios";
import type { EntradaDeSegmento } from "@/lib/segmentacion";
import type { MessageTemplate, TemplateAutomationState } from "@/types";

export const metadata = { title: "Plantillas" };

/** Cuantas filas trae cada lista del historial; la pantalla lo dice. */
const LIMITE_DEL_HISTORIAL = 100;

/**
 * Las plantillas de WhatsApp del negocio.
 *
 * Si el negocio tiene el cotizador de Crea Patrimonio, la pagina se parte en
 * secciones (?vista=): la lista de plantillas, el seguimiento automatico y su
 * historial. Antes iban una debajo de otra y el seguimiento empezaba despues de
 * todas las tarjetas, con su historial cuatro pantallas mas abajo. Sin el
 * cotizador no hay seguimiento ni historial: la pagina es la lista, como
 * siempre.
 *
 * La segmentacion de chats y los envios segmentados (sus campanas) son dos
 * secciones mas para quien gestiona plantillas, tenga o no el negocio el
 * cotizador: se suman a las otras sin cambiar cuando aparecen. Una vista
 * desconocida o que no se tiene cae en la lista.
 */
export default async function TemplatesPage({
  searchParams,
}: {
  searchParams: Promise<{
    vista?: string;
    campana?: string;
    /** Llegar a Segmentar chats con una lista ya buscada (desde Clientes). */
    etiqueta?: string;
    canal?: string;
    desde?: string;
    elegir?: string;
    origen?: string;
  }>;
}) {
  const user = await getUser();

  // Un super admin administra negocios, no las plantillas de ninguno: las
  // plantillas pertenecen a la cuenta de Meta de cada empresa.
  if (!user?.businessId) {
    return (
      <PageContainer>
        <EmptyState
          icon={FileText}
          title="Sin negocio asignado"
          description="Las plantillas pertenecen a la cuenta de WhatsApp Business de cada empresa, y tu usuario no pertenece a ninguna."
        />
      </PageContainer>
    );
  }

  await requirePage("GET_PLANTILLAS");
  const businessId = user.businessId;
  const acceso = await getAccess();
  // Cada cosa de la pantalla con su permiso (permisos v2).
  const canManage = can(acceso, "PUT_PLANTILLAS");
  const puedeCrear = can(acceso, "POST_PLANTILLAS");
  const puedeBorrar = can(acceso, "DELETE_PLANTILLAS");
  const puedeAutomatizar = can(acceso, "PUT_AUTOMATIZACION");

  const account = await withValidSession(() => getMetaAccount(businessId));

  if (!account) {
    return (
      <PageContainer>
        <CabeceraDeBandeja
          activa="plantillas"
          plantillas
          automatico={can(acceso, "GET_AJUSTES_CONVERSACIONES")}
        />
        <PageHeader
          title="Plantillas"
          description="Los mensajes con los que puedes escribir primero a un cliente."
        />
        {canManage ? (
          <div className="mt-8">
            <ConnectMetaForm businessId={businessId} />
          </div>
        ) : (
          <div className="mt-8 mx-auto max-w-md">
            <EmptyState
              icon={MessageSquareOff}
              title="Cuenta de WhatsApp sin conectar"
              description="El dueno del negocio todavia no ha vinculado la cuenta de WhatsApp Business. Hasta entonces no hay plantillas que mostrar."
            />
          </div>
        )}
      </PageContainer>
    );
  }

  // La lista sale de Meta en vivo y es la consulta lenta. El historial y la
  // segmentacion no la usan, asi que alli no se pide; en las demas va en
  // paralelo con el estado del seguimiento.
  const params = await searchParams;
  const pedida = params.vista;
  const sinLista =
    pedida === "historial" || pedida === "listas" || pedida === "segmentacion" || pedida === "envios";
  const [seguimiento, primeraCarga] = await Promise.all([
    cargarSeguimiento(businessId),
    sinLista ? null : cargarPlantillas(businessId),
  ]);
  const vistas = vistasDisponibles(seguimiento.estado?.available ?? false, {
    historial: can(acceso, "GET_AUTOMATIZACION"),
    listas: can(acceso, "GET_LISTAS_DIFUSION"),
    segmentacion: canAny(acceso, "GET_ENVIOS_MASIVOS", "GET_LISTAS_DIFUSION"),
    envios: can(acceso, "GET_ENVIOS_MASIVOS"),
  });
  const vista = vistaDe(pedida, vistas);
  // Si pidio una seccion sin lista y no la tiene, cae en la lista: hay que pedirla.
  const lista =
    vista === "historial" || vista === "listas" || vista === "segmentacion" || vista === "envios"
      ? null
      : (primeraCarga ?? (await cargarPlantillas(businessId)));

  const crear = puedeCrear ? <CreateTemplateForm businessId={businessId} /> : undefined;
  const hayLista = lista !== null && (lista.templates.length > 0 || lista.error !== null);
  // Si el seguimiento no cargo y se venia a verlo, se dice arriba; en la lista
  // va al final, que la mayoria de negocios no lo tiene.
  const veniaAlSeguimiento = pedida === "seguimiento" || pedida === "historial";

  return (
    <PageContainer>
      <CabeceraDeBandeja
          activa="plantillas"
          plantillas
          automatico={can(acceso, "GET_AJUSTES_CONVERSACIONES")}
        />
      <PageHeader
        title="Plantillas"
        description="Los mensajes con los que puedes escribir primero a un cliente o retomar una conversacion pasadas 24 horas."
        action={vista === "plantillas" && hayLista ? crear : undefined}
      />

      {vistas.length > 1 && <PlantillasTabs activa={vista} vistas={vistas} />}

      {seguimiento.error && veniaAlSeguimiento && (
        <Alert variant="error" className="mb-6">
          {seguimiento.error}
        </Alert>
      )}

      {vista === "plantillas" && lista && (
        <>
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <p>
              Cuenta de WhatsApp Business <span className="font-mono">{account.wabaId}</span>
            </p>
            {canManage && <CambiarCuenta businessId={businessId} wabaId={account.wabaId} />}
          </div>

          {lista.error && (
            <Alert variant="error" className="mt-6">
              {lista.error}
            </Alert>
          )}

          <h2 className="sr-only">Plantillas de WhatsApp</h2>
          {!lista.error && lista.templates.length === 0 ? (
            <div className="mt-10 mx-auto max-w-md">
              <EmptyState
                icon={FileText}
                title="Todavia no hay plantillas"
                description={
                  puedeCrear
                    ? "Crea la primera. Meta la revisa antes de que puedas usarla, y eso suele tardar unos minutos."
                    : "El dueno del negocio aun no ha creado ninguna."
                }
                action={crear}
              />
            </div>
          ) : (
            <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {lista.templates.map((t) => (
                <TemplateCard
                  key={t.name + t.language}
                  businessId={businessId}
                  template={t}
                  canManage={puedeBorrar}
                />
              ))}
            </div>
          )}

          {seguimiento.error && !veniaAlSeguimiento && (
            <Alert variant="error" className="mt-10">
              {seguimiento.error}
            </Alert>
          )}
        </>
      )}

      {vista === "seguimiento" && seguimiento.estado && lista && (
        <SeguimientoAutomatico
          businessId={businessId}
          canManage={puedeAutomatizar}
          estado={seguimiento.estado}
          plantillas={lista.error ? null : lista.templates}
        />
      )}

      {vista === "historial" && <HistorialDeEnvios businessId={businessId} />}

      {vista === "listas" && <ListasDeDifusionDelNegocio businessId={businessId} />}

      {vista === "segmentacion" && (
        <SegmentacionDeChats
          businessId={businessId}
          pedida={
            typeof params.etiqueta === "string" && params.etiqueta
              ? {
                  etiqueta: params.etiqueta,
                  canal: typeof params.canal === "string" && params.canal ? params.canal : null,
                  desde: params.desde ?? "",
                  elegirTodos: params.elegir === "todos",
                  origen: typeof params.origen === "string" ? params.origen : null,
                }
              : null
          }
        />
      )}

      {vista === "envios" && (
        <EnviosSegmentados
          businessId={businessId}
          campanaId={typeof params.campana === "string" && params.campana ? params.campana : null}
        />
      )}
    </PageContainer>
  );
}

/**
 * Las campanas de plantillas (envios unicos): la lista, o una campana con su
 * progreso (`&campana=`). Los ajustes solo se leen para saber si el negocio
 * esta habilitado. Solo llega quien gestiona plantillas (lo decide
 * `vistasDisponibles`, y el backend lo vuelve a exigir). No pide la lista de
 * Meta: las plantillas se eligen al preparar un envio.
 */
async function EnviosSegmentados({ businessId, campanaId }: { businessId: string; campanaId: string | null }) {
  const ajustes = await withValidSession(() => getCampaignSettings(businessId)).catch((e: unknown) =>
    e instanceof BackendError ? e.message : "No se pudieron cargar los ajustes de las campanas.",
  );
  const habilitado = typeof ajustes === "string" ? false : ajustes.enabled;

  if (campanaId) {
    const [campana, destinatarios] = await Promise.all([
      withValidSession(() => getCampaign(businessId, campanaId)).catch((e: unknown) =>
        e instanceof BackendError && (e.status === 404 || e.status === 400)
          ? null
          : e instanceof BackendError
            ? e.message
            : "No se pudo cargar la campana.",
      ),
      withValidSession(() => listCampaignRecipients(businessId, campanaId, { limit: 50 })).catch(() => null),
    ]);
    return (
      <div className="space-y-6">
        <CabeceraDeEnvios habilitado={habilitado} />
        {campana === null ? (
          <Alert variant="error" title="Esa campana no existe">
            Puede que el enlace sea de otro negocio o que este mal copiado.
          </Alert>
        ) : typeof campana === "string" ? (
          <Alert variant="error">{campana}</Alert>
        ) : (
          <>
            {destinatarios === null && (
              <Alert variant="error">No se pudieron cargar los destinatarios. Recarga la pagina para intentarlo.</Alert>
            )}
            <DetalleDeCampana businessId={businessId} inicial={campana} destinatariosIniciales={destinatarios ?? []} />
          </>
        )}
      </div>
    );
  }

  const campanas = await withValidSession(() => listCampaigns(businessId, 30)).catch((e: unknown) =>
    e instanceof BackendError ? e.message : "No se pudieron cargar las campanas.",
  );
  return (
    <div className="space-y-6">
      <CabeceraDeEnvios habilitado={habilitado} />
      {typeof campanas === "string" ? (
        <Alert variant="error">{campanas}</Alert>
      ) : (
        <section aria-labelledby="campanas-titulo" className="space-y-3">
          <h3 id="campanas-titulo" className="text-sm font-medium">
            Campanas
          </h3>
          <ListaDeCampanas campanas={campanas} />
        </section>
      )}
      {/* El panel "Horario y ritmo" (AjustesDeCampanas) no se ofrece mientras las
          campanas sean de envio unico: valen los ajustes guardados o los de por
          defecto, dentro del limite de la plataforma, y la revision de cada envio
          los ensena. El componente y su endpoint siguen. */}
    </div>
  );
}

/**
 * Buscar y seleccionar chats por segmento. Solo llega quien gestiona
 * plantillas (lo decide `vistasDisponibles`, y el backend lo vuelve a exigir).
 * Aqui no se envia nada.
 */
async function SegmentacionDeChats({
  businessId,
  pedida,
}: {
  businessId: string;
  /** Lo que vino en la URL; se usa solo si la etiqueta y el numero son del negocio. */
  pedida: EntradaDeSegmento | null;
}) {
  const [opciones, etiquetas] = await Promise.all([
    withValidSession(() => getSegmentationOptions(businessId)).catch((e: unknown) =>
      e instanceof BackendError ? e.message : "No se pudo cargar la segmentacion de chats.",
    ),
    withValidSession(() => listTags()).catch(() => null),
  ]);

  if (typeof opciones === "string") {
    return <Alert variant="error">{opciones}</Alert>;
  }
  if (etiquetas === null) {
    return <Alert variant="error">No se pudieron cargar las etiquetas del negocio.</Alert>;
  }
  // La URL la puede escribir cualquiera: la etiqueta tiene que ser de este
  // negocio, el numero uno de sus numeros y la fecha una fecha. Si no, se
  // abre la segmentacion como siempre.
  const entrada =
    pedida &&
    etiquetas.some((t) => t.id === pedida.etiqueta) &&
    (pedida.canal === null || opciones.channels.some((c) => c.id === pedida.canal)) &&
    /^\d{4}-\d{2}-\d{2}$/.test(pedida.desde)
      ? pedida
      : undefined;
  return <Segmentacion businessId={businessId} opciones={opciones} etiquetas={etiquetas} entrada={entrada} />;
}

/**
 * Las listas de difusion: la base de clientes importada, para mantenerla al
 * dia. Solo quien gestiona plantillas (lo decide `vistasDisponibles`, y el
 * backend lo vuelve a exigir).
 */
async function ListasDeDifusionDelNegocio({ businessId }: { businessId: string }) {
  const [listas, opciones] = await Promise.all([
    withValidSession(() => getListasDeDifusion(businessId)).catch((e: unknown) =>
      e instanceof BackendError ? e.message : "No se pudieron cargar las listas.",
    ),
    withValidSession(() => getSegmentationOptions(businessId)).catch(() => null),
  ]);
  if (typeof listas === "string") {
    return <Alert variant="error">{listas}</Alert>;
  }
  return <ListasDeDifusion businessId={businessId} listas={listas} canales={opciones?.channels ?? []} />;
}

/**
 * La lista de Meta. Si su API falla, la pagina no debe romperse entera: se
 * explica y se deja el resto utilizable.
 */
async function cargarPlantillas(
  businessId: string,
): Promise<{ templates: MessageTemplate[]; error: string | null }> {
  try {
    return { templates: await withValidSession(() => listTemplates(businessId)), error: null };
  } catch (e) {
    return {
      templates: [],
      error: e instanceof BackendError ? e.message : "No se pudieron cargar las plantillas desde Meta.",
    };
  }
}

/** El estado del seguimiento. Si falla, la lista de plantillas sigue funcionando. */
async function cargarSeguimiento(
  businessId: string,
): Promise<{ estado: TemplateAutomationState | null; error: string | null }> {
  try {
    return { estado: await withValidSession(() => getTemplateAutomation(businessId)), error: null };
  } catch (e) {
    return {
      estado: null,
      error: e instanceof BackendError ? e.message : "No se pudo cargar el seguimiento automatico.",
    };
  }
}

/**
 * El seguimiento automatico de Crea Patrimonio. Las etiquetas y los agentes
 * solo los pide quien puede configurarlo; si no llegan se dice, en vez de
 * ensenar las listas vacias como si no hubiera ninguno.
 */
async function SeguimientoAutomatico({
  businessId,
  canManage,
  estado,
  plantillas,
}: {
  businessId: string;
  canManage: boolean;
  estado: TemplateAutomationState;
  plantillas: MessageTemplate[] | null;
}) {
  const [etiquetas, agentes] = canManage
    ? await Promise.all([
        withValidSession(() => listTags()).catch(() => null),
        withValidSession(() => listAgents(businessId)).catch(() => null),
      ])
    : [[], []];

  return (
    <PanelDeAutomatizacion
      businessId={businessId}
      estado={estado}
      canManage={canManage}
      plantillas={plantillas}
      etiquetas={etiquetas}
      agentes={agentes}
    />
  );
}

/**
 * El historial lleva telefonos de clientes: solo llega aqui quien gestiona
 * plantillas (lo decide `vistasDisponibles`, y el backend lo vuelve a exigir).
 */
async function HistorialDeEnvios({ businessId }: { businessId: string }) {
  const [envios, permisos, exclusiones] = await Promise.all([
    withValidSession(() => listAutomationSends(businessId, LIMITE_DEL_HISTORIAL)).catch(() => null),
    withValidSession(() => listAutomationPermissions(businessId, LIMITE_DEL_HISTORIAL)).catch(() => null),
    withValidSession(() => listAutomationExclusions(businessId, LIMITE_DEL_HISTORIAL)).catch(() => null),
  ]);

  return (
    <Historial
      businessId={businessId}
      envios={envios}
      permisos={permisos}
      exclusiones={exclusiones}
      limite={LIMITE_DEL_HISTORIAL}
    />
  );
}
