import "server-only";

import { alBackend } from "@/lib/al-backend";
import { getSession } from "@/lib/session";
import type { ImagenDelAsistente } from "@/lib/asistente/memoria";
import type {
  CatalogFilters,
  CatalogPage as PromotionCatalogPage,
  Promotion,
  PromotionChange,
  PromotionDetail,
  PromotionOptions,
  PromotionResolution,
  PromotionReview,
  PromotionSaveResult,
} from "@/lib/admin/promociones";
import type {
  CommercialCondition,
  CommercialConditionPreview,
  CommercialConditionRequest,
  CustomerTypeOption,
} from "@/lib/admin/condiciones-comerciales";
import type { InboxEstado } from "@/lib/inbox-nav";
import type { PanelCatalogPage, PanelQuote } from "@/lib/admin/pedido-del-panel";
import type {
  AgentExecutionRow,
  AgentToolCatalogInput,
  AgentToolCatalogItem,
  AgentToolCategory,
  AgentToolDetail,
  AgentToolInheritancePlan,
  AgentToolInheritanceResult,
  AgentTools,
  AgentToolsChange,
  AgentsInheritancePreview,
  AgentsInheritanceResult,
  AgentGovernanceMode,
  AgentToolResolution,
  GovernanceBatchResult,
  GovernanceOverview,
  GovernancePreparation,
  GovernanceStep,
  ModuleException,
  ShadowDifference,
  ShadowDifferenceKey,
  ShadowDifferenceStatus,
  PlatformAgentDetail,
  PlatformAgentSummary,
  BusinessAgentTools,
  BusinessAgentToolsInput,
  AgentsAnalytics,
  AnalyticsPage,
  AttentionAnalytics,
  AttentionGroup,
  CommerceAnalytics,
  CommerceProductRow,
  InventoryAnalytics,
  StockMovementRow,
  ConexionLucia,
  PedidoEnLucia,
  ConexionSiigo,
  OpcionesDeSiigo,
  PedidoEnSiigo,
  ProductosDeSiigo,
  Campaign,
  ConsolidadoDelPedido,
  EstadoDelPedido,
  DocumentoDelTraslado,
  PedidoDeAbastecimiento,
  TrasladoDelPedido,
  AjustesDeAbastecimiento,
  MetodoDelSugerido,
  MiSedeDeAbastecimiento,
  MisSedesDeRecepcion,
  SedeDeRecepcion,
  ProveedorParaGuardar,
  ProveedorDeRecepcion,
  InsumoDeRecepcion,
  RecepcionDeProveedor,
  FacturaDeRecepcion,
  LineaParaRecepcion,
  PedidoSugerido,
  ResumenDelPedido,
  SedeDeUsuario,
  CampaignPreview,
  CampaignRecipient,
  CampaignRecipientStatus,
  CampaignRequest,
  CampaignSchedule,
  CampaignSettings,
  CampaignTemplateOption,
  PlatformCampaignSettings,
  PlatformCampaignSettingsInput,
  LimiteDeStock,
  SegmentationOptions,
  SegmentContactSearch,
  SegmentConversation,
  SegmentSearchResult,
  SegmentTagMatch,
  AutomationBodyParam,
  AutomationSendRow,
  AutomationTemplateCheck,
  ContactExclusionRow,
  ContactPermissionRow,
  ExclusionScope,
  PermissionQuestionVersion,
  TemplateAutomationConfig,
  TemplateAutomationState,
  BloqueoDeFecha,
  DiaDeHorario,
  HorarioDelNegocio,
  ReglasDeReserva,
  UsoDeWhatsapp,
  ModeloDeIa,
  PruebaDeModelo,
  ApiKey,
  AssistantChannel,
  AssistantTool,
  DailySummaryLastExecution,
  DailySummarySettings,
  DailySummarySourceOrder,
  DailySummarySources,
  Learning,
  LearningStatus,
  ApiError,
  CreatedApiKey,
  Business,
  Conversation,
  InboxProvider,
  Integration,
  LoginResponse,
  SecondFactorEstado,
  TiendaConectada,
  SincronizacionDeTienda,
  SecondFactorInicio,
  Message,
  MessageTemplate,
  MetaAccount,
  Setup,
  Tag,
  TeamMember,
  TemplateCategory,
  KnowledgeDocument,
  PaymentInstrument,
  KnowledgeSearchResult,
  AiAgent,
  AgentAction,
  AgentDraft,
  AgentTone,
  AgentPreview,
  InboxMetrics,
  InboxNow,
  Appointment,
  Reservation,
  DecorationPackage,
  ReservationConfirmation,
  ReservationSource,
  ReservationStatus,
  NotePage,
  ImportacionDeConversaciones,
  AgentChannel,
  InboxChannel,
  QuickReply,
  RespuestaEnBloque,
  AutoCloseSettings,
  AgentFollowUps,
  AgentFollowUpMode,
  AgentDataFields,
  DataFieldsOverview,
  DeactivationSettings,
  AgentResumeSettings,
  ContextResetSettings,
  VoiceLearningSettings,
  PqrsEmailConfig,
  EmailLogEntry,
  AuditPage,
  AuthEventPage,
  PlatformAssistantTool,
  PlatformAuthEventPage,
  DataConsentSettings,
  DataConsentInput,
  EmailOauthSetup,
  MetaConnected,
  MetaNumberCandidate,
  MetaSetup,
  WhatsAppNumber,
  SocialChannel,
  SocialSetup,
  PqrsCase,
  PqrsModule,
  PqrsStatus,
  PqrsType,
  PqrsReporter,
  PqrsSource,
  Vacancy,
  Branch,
  BranchInput,
  SiteFragment,
  SiteMessage,
  SiteModel,
  SiteProject,
  SiteSandbox,
  SiteUsage,
  SitePublishState,
  SitePublication,
  SiteDomain,
  PackPermissions,
  PermissionPack,
  MeAccess,
  InboxPage,
  InboxCounts,
  MessagePage,
  Wallet,
  EscalationSettings,
  EscalationInput,
  EscalationTest,
  InstagramAutoReplySettings,
  InstagramAutoReplyInput,
  PostAgent,
  ExcludedHashtags,
  RespuestasDeLaRed,
  PostKeyword,
  SocialPost,
  SocialComment,
  SocialImport,
  SocialDiagnostico,
  Product,
  ProductFacets,
  DisponibilidadDePromociones,
  ProductPage,
  ProductSummary,
  CatalogPriorities,
  CatalogPriorityLevel,
  ProductCategoryNode,
  ProductoConCategoria,
  ProductCollection,
  ProductInput,
  ProductImport,
  RevisionDeImportacion,
  ConfirmacionDeImportacion,
  Storefront,
  StorefrontTheme,
  StorefrontThemeInput,
  SupportRequest,
  SupportReport,
  SupportReportInput,
  BusinessSupportReport,
  SupportRequestStatus,
  SupportAppointment,
  SupportBoard,
  SupportRequestDetail,
  SupportEvidence,
  SupportStaff,
  ScheduleSupportInput,
  SupportSession,
  OpenSupportSession,
  ConversationAccess,
  StartedSupportSession,
  StartSupportSessionInput,
  NotificationInbox,
  PlatformOverview,
  BusinessDirectory,
  BusinessProfile,
  BusinessStatus,
  ProductModule,
  Plan,
  PlanInput,
  PlanBusinesses,
  BusinessPlan,
  PlanSubscription,
  PlanSubscriptionView,
  PlanCharge,
  PlatformSubscriptions,
  PlatformSubscriptionRow,
  Evento,
  EventoInput,
  AnuncioVisto,
  ReglaCampana,
  ReglaCampanaInput,
  AgentState,
  MetaWebhooks,
  WebhookEvento,
  SuperAdmin,
  SuperAdminAction,
  SuperAdminRoster,
  SuperAdminActivityPage,
  ConsumoIa,
  RecargaIa,
  Order,
  OrderStatus,
  OrderPayment,
  OrderCustomerNotice,
  OrderNoticeTemplate,
  ManualPaymentMethod,
  PaymentRejectionReason,
  SalesOverview,
  SalesDaily,
  PqrsMetrics,
  ReservationMetrics,
  PublicOrder,
  ShippingRate,
  ShippingRateInput,
  PasoDelTraslado,
  Customer,
  CustomerBroadcastList,
  CustomerCity,
  CustomerFilters,
  CustomerImportPreview,
  CustomerImportResult,
  CustomerPage,
  CustomerType,
  CustomerCommercialDetails,
  CustomerTypeAssignment,
  WholesaleProgram,
  CustomerTypeClassificationStatus,
  CustomerTypeSuggestionDetail,
  CustomerTypeSuggestionPage,
  EstadoDeSugerencia,
  ModoDeClasificacion,
  CustomersFromChats,
  CustomerAgentAssignment,
  CustomerAgentOption,
} from "@/types";

const BASE_URL = process.env.BACKEND_URL ?? "http://localhost:8080";

/** Error con el codigo HTTP, para que quien llama decida como reaccionar. */
export class BackendError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    /** Segundos de la cabecera Retry-After, si el backend la mando (F9: confirmacion en curso). */
    readonly retryAfter?: number,
    /** El cuerpo entero del error, si traia mas que el mensaje (un 409 TOTAL_CAMBIO trae la cotizacion de ahora). */
    readonly cuerpo?: unknown,
  ) {
    super(message);
    this.name = "BackendError";
  }
}

/** Retry-After en segundos; null si no viene o no es un numero entero. */
function reintentarEn(response: Response): number | undefined {
  const valor = response.headers.get("Retry-After");
  return valor && /^\d+$/.test(valor.trim()) ? Number(valor.trim()) : undefined;
}

export async function request<T>(
  path: string,
  init: RequestInit & { auth?: boolean } = {},
): Promise<T> {
  const { auth = true, ...rest } = init;

  const headers = new Headers(rest.headers);
  headers.set("Content-Type", "application/json");

  if (auth) {
    const session = await getSession();
    if (!session) throw new BackendError(401, "no_session", "Sesion no iniciada");
    headers.set("Authorization", `Bearer ${session.token}`);
  }

  let response: Response;
  try {
    response = await alBackend(`${BASE_URL}${path}`, {
      ...rest,
      headers,
      // Datos de tenants: nunca se cachean entre peticiones.
      cache: "no-store",
    });
  } catch (cause) {
    // El backend no responde (caido, o mal la variable BACKEND_URL).
    throw new BackendError(503, "backend_unreachable", "No se pudo contactar el servidor");
  }

  if (!response.ok) {
    let body: Partial<ApiError> = {};
    try {
      body = (await response.json()) as ApiError;
    } catch {
      /* el backend no siempre devuelve cuerpo (401 del filtro JWT) */
    }
    throw new BackendError(
      response.status,
      body.error ?? `http_${response.status}`,
      body.message ?? "Error inesperado del servidor",
      undefined,
      body,
    );
  }

  return (await sinCuerpoOJson(response)) as T;
}

/**
 * La respuesta, cuando puede no traer cuerpo.
 *
 * <h3>El fallo que arregla</h3>
 *
 * Antes solo se contemplaba el 204. Pero un handler de Spring que devuelve
 * {@code void} responde <b>200 con el cuerpo vacio</b>, no 204, y sobre eso se
 * llamaba a {@code response.json()}: reventaba con un SyntaxError DESPUES de
 * que el servidor ya hubiera hecho el trabajo. Quien llamaba lo recogia como
 * un fallo cualquiera y ensenaba "no se pudo", con la operacion ya hecha.
 *
 * Se veia al quitar un numero del asistente —se borraba y la pantalla decia
 * que no—, pero el helper es de todos: hay diez endpoints que contestan asi
 * ({@code logout}, apagar el segundo factor, borrar una API key, desconectar
 * una pasarela, cerrar una intervencion de soporte...). En `logout` nunca se
 * noto porque sus dos llamadas lo envuelven en un catch vacio a proposito.
 *
 * <h3>Por que por texto y no con un try alrededor de json()</h3>
 *
 * Porque hay que distinguir "no hay cuerpo" de "el cuerpo esta roto". Un
 * try/catch se tragaria los dos, y un JSON corrupto del servidor pasaria por
 * una respuesta vacia: la pantalla se quedaria en blanco sin decir nada y el
 * fallo real no aparecia por ningun lado. Vacio devuelve undefined; roto sigue
 * lanzando.
 */
async function sinCuerpoOJson(response: Response): Promise<unknown> {
  // Estos no pueden traer cuerpo por definicion: ni se leen.
  if (response.status === 204 || response.status === 205) return undefined;

  const texto = await response.text();
  if (texto.trim() === "") return undefined;
  return JSON.parse(texto);
}

// ---------- Autenticacion ----------

/**
 * El segundo paso: el reto que devolvio `login` mas el codigo del telefono.
 * 401 `invalid_code` si el codigo no vale; 401 `challenge_expired` si el reto
 * murio y hay que volver a poner la contrasena.
 */
export function completeSecondFactor(challengeId: string, code: string) {
  return request<LoginResponse>("/api/auth/second-factor", {
    method: "POST",
    auth: false,
    body: JSON.stringify({ challengeId, code }),
  });
}

// ------------------------------------------------ verificacion en dos pasos

export function getSecondFactor() {
  return request<SecondFactorEstado>("/api/me/second-factor");
}

export function startSecondFactor() {
  return request<SecondFactorInicio>("/api/me/second-factor", { method: "POST" });
}

export function confirmSecondFactor(code: string) {
  return request<{ recoveryCodes: string[] }>("/api/me/second-factor/confirm", {
    method: "POST",
    body: JSON.stringify({ code }),
  });
}

export function newRecoveryCodes(code: string) {
  return request<{ recoveryCodes: string[] }>("/api/me/second-factor/recovery-codes", {
    method: "POST",
    body: JSON.stringify({ code }),
  });
}

export function disableSecondFactor(code: string) {
  return request<void>("/api/me/second-factor/disable", {
    method: "POST",
    body: JSON.stringify({ code }),
  });
}

export function login(email: string, password: string) {
  return request<LoginResponse>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
    auth: false,
  });
}

/**
 * Cierra en el backend la sesion con la que se llama.
 *
 * Borrar la cookie deja al navegador sin credencial, pero el JWT sigue firmado
 * y valido hasta doce horas: una cookie httpOnly no la lee el JavaScript, pero
 * se ve entera en las herramientas de desarrollo. Esto es lo que la retira de
 * verdad.
 */
export function logout() {
  return request<void>("/api/auth/logout", { method: "POST" });
}

// ---------- Recuperacion de contrasena ----------

/**
 * Pide el correo de recuperacion. Responde 204 SIEMPRE, exista o no la
 * cuenta: el backend no cuenta quien tiene una, asi que un error aqui es un
 * problema del servidor, nunca una pista sobre el correo.
 */
export function requestPasswordReset(email: string) {
  return request<void>("/api/auth/password/forgot", {
    method: "POST",
    body: JSON.stringify({ email }),
    auth: false,
  });
}

/** Cambia la contrasena con la llave del correo (o de una invitacion al equipo). */
export function resetPassword(token: string, password: string) {
  return request<void>("/api/auth/password/reset", {
    method: "POST",
    body: JSON.stringify({ token, password }),
    auth: false,
  });
}

/** Cambia el codigo de 6 digitos por una llave de reset de un solo uso. */
export function verifyResetCode(email: string, code: string) {
  return request<{ token: string }>("/api/auth/verify", {
    method: "POST",
    body: JSON.stringify({ email, code }),
    auth: false,
  });
}

// ---------- Negocios ----------

export function listBusinesses() {
  return request<Business[]>("/api/businesses");
}

export function getBusiness(id: string) {
  return request<Business>(`/api/businesses/${id}`);
}

export interface CreateBusinessInput {
  name: string;
  slug: string;
  ownerName: string;
  ownerEmail: string;
  ownerPassword: string;
  provider: InboxProvider;
  /** Obligatorio con YCLOUD; se ignora con META. */
  apiKey?: string;
  /** Numero remitente en E.164. Obligatorio con YCLOUD. */
  senderPhone?: string;
}

export function createBusiness(input: CreateBusinessInput) {
  return request<Business>("/api/businesses", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

/**
 * Conecta un negocio que quedo PENDING.
 *
 * Con proveedores del cliente hay que reenviar las credenciales: el backend no
 * las guarda hasta haberlas validado, asi que no puede reintentar por su cuenta.
 */
export function connectInbox(id: string, credentials?: { apiKey?: string; senderPhone?: string }) {
  return request<Business>(`/api/businesses/${id}/connect`, {
    method: "POST",
    body: JSON.stringify(credentials ?? {}),
  });
}

// ---------- Bandeja ----------

/**
 * Una pagina de la bandeja.
 *
 * Con `channelId`, la bandeja de UN canal; con `tagId`, la de una etiqueta; con
 * los dos, la de esa etiqueta en ese canal. El servidor filtra, pagina y
 * cuenta; aqui no se filtra nada. Los dos ids viajan al servidor y se
 * comprueban alli contra el negocio de la sesion.
 *
 * Con `estado`, solo los hilos abiertos o solo los archivados, filtrados
 * tambien por el servidor. Sin el, los dos mezclados, como siempre: es lo que
 * esperan Inicio y Seguimiento.
 */
export function listConversationsPage(
  businessId: string,
  opts: {
    channelId?: string;
    tagId?: string;
    estado?: InboxEstado;
    limit?: number;
    before?: string;
    beforeId?: string;
    /**
     * Si false, el servidor no corre las tres agregaciones (abiertas / sin
     * leer / archivadas). La lista pinta igual; las insignias van por
     * {@link getInboxCounts}.
     */
    counts?: boolean;
    /** Texto a buscar DENTRO de los mensajes. Con el, el resto de filtros sobra. */
    texto?: string;
    /** Los chats de prueba en vez de los de clientes. El servidor pide PUT_AGENTES. */
    pruebas?: boolean;
  } = {},
) {
  const q = new URLSearchParams({
    businessId,
    limit: String(opts.limit ?? 10),
  });
  if (opts.texto) q.set("q", opts.texto);
  if (opts.pruebas) q.set("pruebas", "true");
  if (opts.channelId) q.set("channelId", opts.channelId);
  if (opts.tagId) q.set("tagId", opts.tagId);
  if (opts.estado) q.set("estado", opts.estado);
  if (opts.before) q.set("before", opts.before);
  if (opts.beforeId) q.set("beforeId", opts.beforeId);
  if (opts.counts === false) q.set("counts", "false");
  return request<InboxPage>(`/api/inbox/conversations?${q}`);
}

/**
 * Solo las insignias del menu (abiertas / sin leer / archivadas).
 *
 * Tres conteos SQL: no trae hilos ni previsualizaciones. El shell lo usa en
 * cada pantalla; pedir la bandeja entera solo por el numero era lo lento.
 */
export function getInboxCounts(businessId: string) {
  return request<InboxCounts>(
    `/api/inbox/counts?businessId=${encodeURIComponent(businessId)}`,
  );
}

export async function listConversations(businessId: string, limit = 50) {
  const page = await listConversationsPage(businessId, { limit });
  return page.items;
}

export function getConversation(id: string) {
  return request<Conversation>(`/api/inbox/conversations/${id}`);
}

/**
 * Una pagina del hilo.
 *
 * Sin cursor: los {@code limit} mas recientes. Con {@code before}/{@code beforeId}
 * del mensaje mas viejo ya cargado: la pagina inmediatamente anterior. Asi se
 * abre rapido y el historial viejo solo se trae al subir.
 */
export function listMessagesPage(
  conversationId: string,
  opts: { limit?: number; before?: string; beforeId?: string } = {},
) {
  const q = new URLSearchParams({
    limit: String(opts.limit ?? 40),
  });
  if (opts.before) q.set("before", opts.before);
  if (opts.beforeId) q.set("beforeId", opts.beforeId);
  return request<MessagePage>(
    `/api/inbox/conversations/${conversationId}/messages?${q}`,
  );
}

/** Atajo: solo los items de la primera pagina. */
export async function listMessages(conversationId: string, limit = 40) {
  const page = await listMessagesPage(conversationId, { limit });
  return page.items;
}

/**
 * Responde en una conversacion.
 *
 * `mediaKey` es la clave que devolvio /api/files. Solo viaja la clave: el
 * servidor lee del almacen que tipo de archivo es, para que el navegador no
 * pueda mentir sobre lo que esta mandando.
 */
/** Nota interna: queda en el hilo y no sale hacia el cliente. */
export function addNote(conversationId: string, content: string) {
  return request<Message>(`/api/inbox/conversations/${conversationId}/notes`, {
    method: "POST",
    body: JSON.stringify({ content }),
  });
}

export function sendReplyWithMedia(conversationId: string, content: string, mediaKey: string) {
  return request<Message>(`/api/inbox/conversations/${conversationId}/messages`, {
    method: "POST",
    body: JSON.stringify({ content, mediaKey }),
  });
}

export function sendReply(
  conversationId: string,
  content: string,
  extra?: { to?: string; cc?: string; subject?: string; fromChannelId?: string },
) {
  return request<Message>(`/api/inbox/conversations/${conversationId}/messages`, {
    method: "POST",
    body: JSON.stringify({
      content,
      to: extra?.to,
      cc: extra?.cc,
      subject: extra?.subject,
      fromChannelId: extra?.fromChannelId,
    }),
  });
}

/** POST /api/inbox/compose — un correo nuevo, no una respuesta. */
export function composeEmail(input: {
  to: string;
  subject: string;
  content: string;
  cc?: string;
  fromChannelId?: string;
}) {
  return request<Conversation>("/api/inbox/compose", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

/** Sin agentId, el asesor se la asigna a si mismo. */
export function assignConversation(conversationId: string, agentId?: string) {
  return request<Conversation>(`/api/inbox/conversations/${conversationId}/assign`, {
    method: "POST",
    body: JSON.stringify(agentId ? { agentId } : {}),
  });
}

/** El nombre de la persona en este hilo. El telefono o el correo no cambian. */
export function renameContact(conversationId: string, name: string) {
  return request<Conversation>(`/api/inbox/conversations/${conversationId}/name`, {
    method: "POST",
    body: JSON.stringify({ name }),
  });
}

export function setPriority(
  conversationId: string,
  priority: "ALTA" | "MEDIA" | "BAJA" | null,
) {
  return request<Conversation>(`/api/inbox/conversations/${conversationId}/priority`, {
    method: "POST",
    body: JSON.stringify({ priority }),
  });
}

/** Resume el chat para el equipo. Lanza si el modelo no contesta (503). */
export function summarizeConversation(conversationId: string) {
  return request<{ summary: string }>(`/api/inbox/conversations/${conversationId}/summary`, {
    method: "POST",
  });
}

/** Si el agente contesta en este chat y, si no, por que. */
export function getAgentState(conversationId: string) {
  return request<AgentState>(`/api/inbox/conversations/${conversationId}/agent`);
}

/** Enciende o apaga el agente en este chat. Encender quita tambien las pausas. */
export function setConversationAgent(conversationId: string, enabled: boolean) {
  return request<AgentState>(`/api/inbox/conversations/${conversationId}/agent`, {
    method: "POST",
    body: JSON.stringify({ enabled }),
  });
}

/** Suelta la conversacion: sin asesor asignado vuelve a atenderla la IA. */
export function releaseConversation(conversationId: string) {
  return request<Conversation>(`/api/inbox/conversations/${conversationId}/release`, {
    method: "POST",
  });
}

/** POST /api/inbox/conversations/:id/read — deja el hilo como visto. */
export function markConversationRead(conversationId: string) {
  return request<Conversation>(`/api/inbox/conversations/${conversationId}/read`, {
    method: "POST",
  });
}

/** POST /api/inbox/conversations/read — varias de una vez. */
export function markConversationsRead(ids: string[]) {
  return request<void>("/api/inbox/conversations/read", {
    method: "POST",
    body: JSON.stringify({ ids }),
  });
}

/**
 * Archiva la conversacion.
 *
 * Si lleva etiquetas "No archivar", el servidor contesta 409
 * `archive_protected` y no toca nada, salvo que `removeProtectedTags` diga que
 * la persona ya confirmo que se le quiten: entonces archiva y se las quita.
 */
export function resolveConversation(
  conversationId: string,
  { removeProtectedTags = false }: { removeProtectedTags?: boolean } = {},
) {
  return request<Conversation>(`/api/inbox/conversations/${conversationId}/resolve`, {
    method: "POST",
    // Sin cuerpo cuando no hay nada que confirmar: es la peticion de siempre.
    ...(removeProtectedTags ? { body: JSON.stringify({ removeProtectedTags: true }) } : {}),
  });
}

export function reopenConversation(conversationId: string) {
  return request<Conversation>(`/api/inbox/conversations/${conversationId}/reopen`, {
    method: "POST",
  });
}

// ---------- Equipo ----------

/**
 * El equipo de un negocio, para la ficha de plataforma.
 *
 * Ruta distinta de {@link listTeam} y a proposito. Aquella es la puerta del
 * inquilino -el dueno mirando lo suyo- y desde que existe la sesion de soporte
 * solo se entra por ella con el negocio propio o con una sesion viva. La ficha
 * no es eso: es la plataforma mirando a un cliente, y tiene su propia puerta,
 * que ademas lo dice en la URL.
 */
export function listTeamAsPlatform(businessId: string) {
  return request<TeamMember[]>(`/api/platform/businesses/${businessId}/team`);
}

/** Lo mismo con la bitacora. Ver {@link listTeamAsPlatform}. */
export function listAuditEventsAsPlatform(
  businessId: string,
  filtros: { page?: number; size?: number } = {},
) {
  const q = new URLSearchParams();
  for (const [clave, valor] of Object.entries(filtros)) {
    if (valor !== undefined && valor !== null) q.set(clave, String(valor));
  }
  return request<AuditPage>(`/api/platform/businesses/${businessId}/audit?${q}`);
}

/** Y con desconectar un canal desde la ficha. Ver {@link listTeamAsPlatform}. */
export function disconnectChannelAsPlatform(businessId: string, channelId: string) {
  return request<void>(
    `/api/platform/businesses/${businessId}/channels/${channelId}`,
    { method: "DELETE" },
  );
}

export function listTeam(businessId: string) {
  return request<TeamMember[]>(`/api/businesses/${businessId}/team`);
}

/** Sin contrasena: el backend le manda una invitacion y el asesor elige la suya. */
export function addAgent(
  businessId: string,
  input: { name: string; email: string; jobTitle?: string; packId?: string },
) {
  return request<TeamMember>(`/api/businesses/${businessId}/team`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function setAgentEnabled(businessId: string, userId: string, enabled: boolean) {
  return request<void>(
    `/api/businesses/${businessId}/team/${userId}/${enabled ? "enable" : "disable"}`,
    { method: "POST" },
  );
}

export function updateTeamMember(
  businessId: string,
  userId: string,
  input: { jobTitle?: string; packId?: string },
) {
  return request<TeamMember>(`/api/businesses/${businessId}/team/${userId}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

/**
 * Que numeros ve cada persona del equipo: solo las que tienen limite, por id
 * de usuario. Quien no sale ve todos.
 */
export function getNumerosDelEquipo(businessId: string) {
  return request<Record<string, string[]>>(`/api/businesses/${businessId}/team/channels`);
}

/** Deja a esa persona viendo solo esos numeros; vacio la deja ver todos. */
export function guardarNumerosDelMiembro(businessId: string, userId: string, channelIds: string[]) {
  return request<string[]>(`/api/businesses/${businessId}/team/${userId}/channels`, {
    method: "PUT",
    body: JSON.stringify({ channelIds }),
  });
}

export function getMe() {
  return request<MeAccess>("/api/auth/me");
}

export function listPacks(businessId: string) {
  return request<PermissionPack[]>(`/api/businesses/${businessId}/packs`);
}

/** Los permisos que un paquete puede dar en este negocio, segun sus modulos encendidos. */
export function getPackPermissions(businessId: string) {
  return request<PackPermissions>(`/api/businesses/${businessId}/packs/permissions`);
}

export function createPack(
  businessId: string,
  input: { name: string; permissions: string[] },
) {
  return request<PermissionPack>(`/api/businesses/${businessId}/packs`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updatePack(
  businessId: string,
  packId: string,
  input: { name: string; permissions: string[] },
) {
  return request<PermissionPack>(`/api/businesses/${businessId}/packs/${packId}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export function deletePack(businessId: string, packId: string) {
  return request<void>(`/api/businesses/${businessId}/packs/${packId}`, {
    method: "DELETE",
  });
}

// ---------- Registro autoservicio ----------

export interface SignupInput {
  businessName: string;
  slug: string;
  ownerName: string;
  ownerEmail: string;
  ownerPassword: string;
  provider: InboxProvider;
  apiKey?: string;
  senderPhone?: string;
}

export function signup(input: SignupInput) {
  return request<Business>("/api/auth/signup", {
    method: "POST",
    body: JSON.stringify(input),
    auth: false,
  });
}

// ---------- Integracion del propio negocio ----------

export function getIntegration() {
  return request<Integration>("/api/integration");
}

export interface ProviderCredentials {
  provider: InboxProvider;
  /** Distingue API de coexistence cuando el proveedor es el gestionado. */
  channelMode?: "API" | "COEXISTENCE" | null;
  choice?: string;
  apiKey?: string;
  senderPhone?: string;
}

/** Reintenta la conexion sin cambiar de proveedor. */
export function connectOwnInbox(credentials: ProviderCredentials) {
  return request<Integration>("/api/integration/connect", {
    method: "POST",
    body: JSON.stringify(credentials),
  });
}

/** Cambia de proveedor. El negocio deja de recibir hasta completarse. */
export function switchProvider(credentials: ProviderCredentials) {
  return request<Integration>("/api/integration/switch", {
    method: "POST",
    body: JSON.stringify(credentials),
  });
}

// ---------- Etiquetas ----------

export function listTags() {
  return request<Tag[]>("/api/tags");
}

/**
 * Las etiquetas que la bandeja ofrece como filtro.
 *
 * Solo esas, y solo las del negocio de la sesion: el backend saca el negocio
 * del token, nunca de la peticion. La bandeja no pide el catalogo entero
 * porque no lo necesita -pinta botones, no gestiona etiquetas- y es la
 * pantalla que mas se abre.
 */
export function listInboxFilterTags() {
  return request<Tag[]>("/api/tags/filtros");
}

/**
 * Crea una etiqueta del catalogo. Sin `aiEnabled` nace prestada al agente y
 * sin `aiCriteria` sin criterio, como antes de poder elegirlo al crear.
 */
export function createTag(
  name: string,
  color: string,
  opciones: { aiEnabled?: boolean; aiCriteria?: string | null } = {},
) {
  return request<Tag>("/api/tags", {
    method: "POST",
    body: JSON.stringify({ name, color, ...opciones }),
  });
}

/**
 * Escribe, cambia o quita (null) el criterio con el que la IA pone la
 * etiqueta. Solo el dueno. No pega ni quita la etiqueta de ningun chat.
 */
export function setTagCriteria(tagId: string, aiCriteria: string | null) {
  return request<Tag>(`/api/tags/${tagId}/criterio`, {
    method: "PUT",
    body: JSON.stringify({ aiCriteria }),
  });
}

export function deleteTag(tagId: string) {
  return request<void>(`/api/tags/${tagId}`, { method: "DELETE" });
}

/** Presta la etiqueta al agente, o se la retira. Solo el dueno. */
export function setTagAi(tagId: string, enabled: boolean) {
  return request<Tag>(`/api/tags/${tagId}/ia`, {
    method: "PUT",
    body: JSON.stringify({ enabled }),
  });
}

/** Pone la etiqueta en la barra de filtros de la bandeja, o la quita. Solo el dueno. */
export function setTagInboxFilter(tagId: string, enabled: boolean) {
  return request<Tag>(`/api/tags/${tagId}/filtro`, {
    method: "PUT",
    body: JSON.stringify({ enabled }),
  });
}

/** Hace que la etiqueta impida el archivado automatico de sus chats, o no. Solo el dueno. */
export function setTagNoArchive(tagId: string, enabled: boolean) {
  return request<Tag>(`/api/tags/${tagId}/no-archivar`, {
    method: "PUT",
    body: JSON.stringify({ enabled }),
  });
}

export function attachTag(tagId: string, conversationId: string) {
  return request<void>(`/api/tags/${tagId}/conversations/${conversationId}`, { method: "PUT" });
}

export function detachTag(tagId: string, conversationId: string) {
  return request<void>(`/api/tags/${tagId}/conversations/${conversationId}`, { method: "DELETE" });
}

// ---------- Canal de eventos ----------

export interface RealtimeTicket {
  ticket: string;
  expiresInSeconds: number;
}

/** Ticket efimero para abrir el canal de eventos de la bandeja. */
export function issueRealtimeTicket() {
  return request<RealtimeTicket>("/api/inbox/ticket", { method: "POST" });
}

/**
 * La direccion del canal, derivada de BACKEND_URL.
 *
 * Se calcula en el servidor y se manda al navegador junto al ticket, en vez de
 * publicarla con NEXT_PUBLIC_: asi la direccion del backend sigue sin estar
 * incrustada en el bundle y solo la conoce quien ya tiene sesion.
 */
/**
 * La URL del canal de eventos, tal como la va a usar EL NAVEGADOR.
 *
 * Sale de una variable propia y no de BACKEND_URL porque las dos apuntan a
 * sitios distintos en produccion: el servidor de Next habla con el backend por
 * la red interna de Docker (`http://backend:8080`), que es mas rapido y no
 * sale a internet, pero esa direccion el navegador no la puede resolver.
 * Derivarla de BACKEND_URL le mandaria al navegador `ws://backend:8080` y el
 * canal en vivo no abriria nunca.
 *
 * Sin la variable se deriva de BACKEND_URL, que es lo correcto en local: ahi
 * las dos direcciones son la misma.
 */
export function realtimeUrl() {
  const publica = process.env.NEXT_PUBLIC_REALTIME_URL;
  if (publica) return publica;
  return `${BASE_URL.replace(/^http/, "ws")}/ws/inbox`;
}

// ---------- Configuracion inicial ----------

export function getSetup() {
  return request<Setup>("/api/onboarding");
}

/** Saldo para cubrir conversaciones y plantillas. Cero si aun no recargo. */
export function getWallet(businessId: string) {
  return request<Wallet>(`/api/businesses/${businessId}/wallet`);
}

/** Pasarelas de pago conectadas o disponibles para la tienda. */
export function listPaymentProviders(businessId: string) {
  return request<import("@/lib/admin/pasarelas").PaymentProviderConfig[]>(
    `/api/businesses/${businessId}/payment-providers`,
  );
}

export function savePaymentProvider(
  businessId: string,
  provider: import("@/lib/admin/pasarelas").PaymentProviderId,
  input: {
    enabled: boolean;
    environment: import("@/lib/admin/pasarelas").PaymentEnvironment;
    publicKey?: string;
    privateKey?: string;
    webhookSecret?: string;
    /** Wompi lo exige para firmar el checkout. Distinto al secreto de eventos. */
    integritySecret?: string;
  },
) {
  return request<import("@/lib/admin/pasarelas").PaymentProviderConfig>(
    `/api/businesses/${businessId}/payment-providers/${provider}`,
    { method: "PUT", body: JSON.stringify(input) },
  );
}

export function disconnectPaymentProvider(
  businessId: string,
  provider: import("@/lib/admin/pasarelas").PaymentProviderId,
) {
  return request<void>(`/api/businesses/${businessId}/payment-providers/${provider}`, {
    method: "DELETE",
  });
}

export function saveIdentity(input: {
  legalType: string;
  taxId: string;
  name?: string;
  logoKey?: string;
}) {
  return request<Setup>("/api/onboarding/identity", {
    method: "PUT",
    body: JSON.stringify(input),
  });
}

export function saveCategory(category: string, modules?: string[]) {
  return request<Setup>("/api/onboarding/category", {
    method: "PUT",
    body: JSON.stringify({ category, modules: modules ?? null }),
  });
}

export function savePlan(plan: string) {
  return request<Setup>("/api/onboarding/plan", {
    method: "PUT",
    body: JSON.stringify({ plan }),
  });
}

export function saveAppearance(input: { accentColor?: string; displayName?: string }) {
  return request<Setup>("/api/onboarding/appearance", {
    method: "PUT",
    body: JSON.stringify(input),
  });
}

export function saveChannel(input: { choice: string; apiKey?: string; senderPhone?: string }) {
  return request<Setup>("/api/onboarding/channel", {
    method: "PUT",
    body: JSON.stringify(input),
  });
}

export function completeSetup() {
  return request<Setup>("/api/onboarding/complete", { method: "POST" });
}

/**
 * Sube un archivo y devuelve su clave en el almacen.
 *
 * No pasa por `request` porque un multipart necesita que fetch escriba el
 * Content-Type con su boundary; fijarlo a application/json, como hace el resto
 * del cliente, rompe la subida sin dar ninguna pista de por que.
 */
export async function uploadFile(file: File) {
  const session = await getSession();
  if (!session) throw new BackendError(401, "no_session", "Sesion no iniciada");

  const body = new FormData();
  body.append("file", file);

  let response: Response;
  try {
    response = await alBackend(`${BASE_URL}/api/files`, {
      method: "POST",
      headers: { Authorization: `Bearer ${session.token}` },
      body,
      cache: "no-store",
    });
  } catch {
    throw new BackendError(503, "backend_unreachable", "No se pudo contactar el servidor");
  }

  if (!response.ok) {
    // El motivo lo sabe el backend ("Tipo de archivo no permitido: ..."), y
    // esconderlo tras un mensaje generico deja a quien sube el archivo sin
    // ninguna pista de que cambiar.
    let body: Partial<ApiError> = {};
    try {
      body = (await response.json()) as ApiError;
    } catch {
      /* un 413 de Tomcat no trae cuerpo JSON */
    }
    throw new BackendError(
      response.status,
      body.error ?? "upload_failed",
      body.message ?? "No se pudo subir el archivo",
    );
  }

  return (await response.json()) as { key: string; url: string };
}

// ---------- Plantillas de WhatsApp ----------

/**
 * La cuenta de Meta del negocio, o null si todavia no la ha conectado.
 *
 * El backend responde 204 sin cuerpo cuando no hay conexion; request() lo
 * traduce a undefined, y aqui se normaliza a null para que quien lo consuma no
 * tenga que distinguir entre las dos formas de "no hay nada".
 */
export async function getMetaAccount(businessId: string) {
  const cuenta = await request<MetaAccount | undefined>(
    `/api/businesses/${businessId}/templates/account`,
  );
  return cuenta ?? null;
}

export function connectMetaAccount(
  businessId: string,
  input: { wabaId: string; phoneNumberId?: string; accessToken: string },
) {
  return request<MetaAccount>(`/api/businesses/${businessId}/templates/account`, {
    method: "PUT",
    body: JSON.stringify({
      wabaId: input.wabaId,
      phoneNumberId: input.phoneNumberId ?? "",
      accessToken: input.accessToken,
    }),
  });
}

/**
 * Suelta la cuenta de WhatsApp Business del negocio para poder conectar un
 * numero de otra. El servidor solo lo deja si no queda ningun numero de Meta
 * conectado (409 meta_account_in_use si queda alguno).
 */
export function soltarCuentaDeWhatsapp(businessId: string) {
  return request<void>(`/api/businesses/${businessId}/channels/meta/account`, {
    method: "DELETE",
  });
}

export function disconnectMetaAccount(businessId: string) {
  return request<void>(`/api/businesses/${businessId}/templates/account`, {
    method: "DELETE",
  });
}

export function listTemplates(businessId: string) {
  return request<MessageTemplate[]>(`/api/businesses/${businessId}/templates`);
}

export function createTemplate(
  businessId: string,
  input: {
    name: string;
    category: TemplateCategory;
    language: string;
    body: string;
    examples: string[];
  },
) {
  return request<MessageTemplate>(`/api/businesses/${businessId}/templates`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function deleteTemplate(businessId: string, name: string) {
  return request<void>(`/api/businesses/${businessId}/templates/${encodeURIComponent(name)}`, {
    method: "DELETE",
  });
}

// ---------- Automatizacion de plantillas ----------

const automatizacion = (businessId: string) => `/api/businesses/${businessId}/template-automation`;

export function getTemplateAutomation(businessId: string) {
  return request<TemplateAutomationState>(automatizacion(businessId));
}

export function saveTemplateAutomation(
  businessId: string,
  input: {
    templateName: string;
    templateLanguage: string;
    bodyParam: AutomationBodyParam;
    nameFallback: string | null;
    optOutButtonIndex: number | null;
    firstSendAt: string;
    followUpAt: string;
    requiredTags: string[];
    reservedTag: string;
    agentId: string;
  },
) {
  return request<TemplateAutomationConfig>(automatizacion(businessId), {
    method: "PUT",
    body: JSON.stringify(input),
  });
}

export function checkAutomationTemplate(businessId: string) {
  return request<AutomationTemplateCheck>(`${automatizacion(businessId)}/template/check`, { method: "POST" });
}

export function confirmAutomationTemplate(businessId: string, fingerprint: string) {
  return request<void>(`${automatizacion(businessId)}/template/confirm`, {
    method: "POST",
    body: JSON.stringify({ fingerprint }),
  });
}

export function createPermissionVersion(
  businessId: string,
  input: Omit<PermissionQuestionVersion, "id" | "contentSha256" | "approvedBy" | "approvedAt">,
) {
  return request<PermissionQuestionVersion>(`${automatizacion(businessId)}/permission-versions`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function enableTemplateAutomation(businessId: string) {
  return request<{ enabled: boolean; blockers: string[] }>(`${automatizacion(businessId)}/enable`, {
    method: "POST",
  });
}

export function disableTemplateAutomation(businessId: string) {
  return request<void>(`${automatizacion(businessId)}/disable`, { method: "POST" });
}

export function listAutomationSends(businessId: string, limit = 100) {
  return request<AutomationSendRow[]>(`${automatizacion(businessId)}/sends?limit=${limit}`);
}

export function reviewAutomationSend(businessId: string, sendId: string, note: string) {
  return request<void>(`${automatizacion(businessId)}/sends/${sendId}/review`, {
    method: "POST",
    body: JSON.stringify({ note }),
  });
}

export function listAutomationPermissions(businessId: string, limit = 100) {
  return request<ContactPermissionRow[]>(`${automatizacion(businessId)}/permissions?limit=${limit}`);
}

export function listAutomationExclusions(businessId: string, limit = 100) {
  return request<ContactExclusionRow[]>(`${automatizacion(businessId)}/exclusions?limit=${limit}`);
}

export function registerContactExclusion(
  businessId: string,
  input: { contactRef: string; scope: ExclusionScope; conversationId?: string | null; reason: string },
) {
  return request<ContactExclusionRow>(`${automatizacion(businessId)}/exclusions`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function confirmContactExclusion(businessId: string, id: string, scope: ExclusionScope, note: string) {
  return request<void>(`${automatizacion(businessId)}/exclusions/${id}/confirm`, {
    method: "POST",
    body: JSON.stringify({ scope, note }),
  });
}

export function dismissContactExclusion(businessId: string, id: string, note: string) {
  return request<void>(`${automatizacion(businessId)}/exclusions/${id}/dismiss`, {
    method: "POST",
    body: JSON.stringify({ note }),
  });
}

export function revokeContactExclusion(businessId: string, id: string, note: string) {
  return request<void>(`${automatizacion(businessId)}/exclusions/${id}/revoke`, {
    method: "POST",
    body: JSON.stringify({ note }),
  });
}

// ---------- Segmentacion de chats ----------
//
// Solo lectura: buscar y revisar conversaciones en /plantillas. Nada de aqui
// envia mensajes ni cambia un chat. Exige MANAGE_TEMPLATES en el servidor.

const segmentacion = (businessId: string) => `/api/businesses/${businessId}/segmentation`;

export function getSegmentationOptions(businessId: string) {
  return request<SegmentationOptions>(segmentacion(businessId));
}

/**
 * Las conversaciones cuyo ultimo mensaje del cliente cae entre `from` y `to`
 * (dias AAAA-MM-DD en la zona del negocio, los dos incluidos) y que llevan las
 * etiquetas. `tagId` se repite una vez por etiqueta.
 */
export function searchSegment(
  businessId: string,
  filtros: {
    from: string;
    to: string;
    tagIds: string[];
    match: SegmentTagMatch;
    channelId?: string | null;
    /** Tambien los que no han escrito (una lista importada), sin mirar fechas. */
    withoutInbound?: boolean;
  },
) {
  const q = new URLSearchParams({ from: filtros.from, to: filtros.to, match: filtros.match });
  for (const id of filtros.tagIds) q.append("tagId", id);
  if (filtros.channelId) q.set("channelId", filtros.channelId);
  if (filtros.withoutInbound) q.set("withoutInbound", "true");
  return request<SegmentSearchResult>(`${segmentacion(businessId)}/search?${q}`);
}

/** Las filas de esos ids, en ese orden. Como mucho 50. */
export function getSegmentConversations(businessId: string, ids: string[]) {
  const q = new URLSearchParams();
  for (const id of ids) q.append("id", id);
  return request<SegmentConversation[]>(`${segmentacion(businessId)}/conversations?${q}`);
}

/** Chats por nombre o telefono, sin fechas ni etiquetas, para agregarlos a mano. */
export function searchSegmentContacts(businessId: string, texto: string) {
  return request<SegmentContactSearch>(`${segmentacion(businessId)}/contacts?${new URLSearchParams({ q: texto })}`);
}

// ---------- Campanas de plantillas ----------
//
// Mandar una plantilla a los chats elegidos en la segmentacion. El servidor
// vuelve a ejecutar el segmento, decide quien recibe y arma el texto; el envio
// lo hace un trabajador a su ritmo y dentro del horario. MANAGE_TEMPLATES.

const campanas = (businessId: string) => `/api/businesses/${businessId}/template-campaigns`;

export function getCampaignSettings(businessId: string) {
  return request<CampaignSettings>(`${campanas(businessId)}/settings`);
}

export function saveCampaignSettings(
  businessId: string,
  input: { schedule: CampaignSchedule; messagesPerMinute: number; contactGapDays: number },
) {
  return request<CampaignSettings>(`${campanas(businessId)}/settings`, {
    method: "PUT",
    body: JSON.stringify({
      days: input.schedule.days,
      skipHolidays: input.schedule.skipHolidays,
      timeZone: input.schedule.timeZone,
      messagesPerMinute: input.messagesPerMinute,
      contactGapDays: input.contactGapDays,
    }),
  });
}

/** Las plantillas aprobadas de marketing o utilidad. */
export function listCampaignTemplates(businessId: string) {
  return request<CampaignTemplateOption[]>(`${campanas(businessId)}/templates`);
}

/** Lo que pasaria si se confirma ahora. No escribe nada. */
export function previewCampaign(businessId: string, input: CampaignRequest) {
  return request<CampaignPreview>(`${campanas(businessId)}/preview`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

/** Confirma. Con la misma `idempotencyKey` devuelve la que ya existe. */
export function createCampaign(businessId: string, input: CampaignRequest & { idempotencyKey: string }) {
  return request<{ id: string; created: boolean }>(campanas(businessId), {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function listCampaigns(businessId: string, limit = 30) {
  return request<Campaign[]>(`${campanas(businessId)}?limit=${limit}`);
}

export function getCampaign(businessId: string, id: string) {
  return request<Campaign>(`${campanas(businessId)}/${id}`);
}

export function listCampaignRecipients(
  businessId: string,
  id: string,
  filtro: { status?: CampaignRecipientStatus | null; after?: number | null; limit?: number } = {},
) {
  const q = new URLSearchParams({ limit: String(filtro.limit ?? 50) });
  if (filtro.status) q.set("status", filtro.status);
  if (filtro.after != null) q.set("after", String(filtro.after));
  return request<CampaignRecipient[]>(`${campanas(businessId)}/${id}/recipients?${q}`);
}

export function changeCampaign(businessId: string, id: string, accion: "pause" | "resume" | "cancel") {
  return request<Campaign>(`${campanas(businessId)}/${id}/${accion}`, { method: "POST" });
}

// ---------- Base de conocimiento ----------

export function getMetrics(businessId: string, days = 30) {
  return request<InboxMetrics>(`/api/businesses/${businessId}/metrics?days=${days}`);
}

/** La bandeja ahora, contada en el servidor sobre todas las conversaciones. */
export function getInboxNow(businessId: string) {
  return request<InboxNow>(`/api/businesses/${businessId}/metrics/inbox`);
}

export function listKnowledge(businessId: string) {
  return request<KnowledgeDocument[]>(`/api/businesses/${businessId}/knowledge`);
}

/**
 * Sube un archivo y lo indexa en la misma peticion.
 *
 * No pasa por request(): esa funcion fija Content-Type a JSON, y en multipart
 * el navegador tiene que poner el suyo con el boundary. Si se lo imponemos, el
 * servidor no sabe donde empieza cada parte.
 */
export async function uploadKnowledgeFile(businessId: string, file: File, title: string) {
  const session = await getSession();
  if (!session) throw new BackendError(401, "no_session", "Sesion no iniciada");

  const form = new FormData();
  form.append("file", file);
  form.append("title", title);

  let response: Response;
  try {
    response = await alBackend(`${BASE_URL}/api/businesses/${businessId}/knowledge/files`, {
      method: "POST",
      headers: { Authorization: `Bearer ${session.token}` },
      body: form,
      cache: "no-store",
    });
  } catch {
    throw new BackendError(503, "backend_unreachable", "No se pudo contactar el servidor");
  }

  if (!response.ok) {
    let body: Partial<ApiError> = {};
    try {
      body = (await response.json()) as ApiError;
    } catch {
      /* un 413 de Tomcat no trae cuerpo JSON */
    }
    throw new BackendError(
      response.status,
      body.error ?? "upload_failed",
      body.message ?? "No se pudo subir el documento",
    );
  }
  return (await response.json()) as KnowledgeDocument;
}

export function addKnowledgeNote(businessId: string, title: string, text: string) {
  return request<KnowledgeDocument>(`/api/businesses/${businessId}/knowledge/notes`, {
    method: "POST",
    body: JSON.stringify({ title, text }),
  });
}

export function deleteKnowledge(businessId: string, documentId: string) {
  return request<void>(`/api/businesses/${businessId}/knowledge/${documentId}`, {
    method: "DELETE",
  });
}

export function searchKnowledge(businessId: string, query: string, limit = 6) {
  const params = new URLSearchParams({ q: query, limit: String(limit) });
  return request<KnowledgeSearchResult[]>(
    `/api/businesses/${businessId}/knowledge/search?${params}`,
  );
}

// ---------- Agentes de IA ----------

export function listAgents(businessId: string) {
  return request<AiAgent[]>(`/api/businesses/${businessId}/agents`);
}

export interface AgentInput {
  name: string;
  role: string;
  instructions: string;
  tone: AgentTone;
  topics: string;
  autoReply: boolean;
  /** META (WhatsApp), INSTAGRAM, FACEBOOK o null = todos. */
  channel: AgentChannel | null;
  /**
   * Solo al crear: las herramientas manuales elegidas (fase 4). Sin el campo,
   * ninguna. Al editar el backend lo ignora: se cambian por su propio endpoint.
   */
  tools?: string[];
}

export function createAgent(businessId: string, input: AgentInput) {
  return request<AiAgent>(`/api/businesses/${businessId}/agents`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updateAgent(businessId: string, agentId: string, input: AgentInput) {
  return request<AiAgent>(`/api/businesses/${businessId}/agents/${agentId}`, {
    method: "PUT",
    body: JSON.stringify(input),
  });
}

export function setAiAgentEnabled(businessId: string, agentId: string, enabled: boolean) {
  return request<AiAgent>(
    `/api/businesses/${businessId}/agents/${agentId}/${enabled ? "enable" : "disable"}`,
    { method: "POST" },
  );
}

/** Quien recibe los mensajes que no encajan en ningun agente. Solo uno por negocio. */
export function setAiAgentReception(businessId: string, agentId: string, reception: boolean) {
  return request<AiAgent>(`/api/businesses/${businessId}/agents/${agentId}/recepcion`, {
    method: reception ? "POST" : "DELETE",
  });
}

// --- Eventos ----------------------------------------------------------------

export function getEventos(businessId: string) {
  return request<Evento[]>(`/api/businesses/${businessId}/events`);
}

export function createEvento(businessId: string, input: EventoInput) {
  return request<Evento>(`/api/businesses/${businessId}/events`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updateEvento(businessId: string, eventId: string, input: EventoInput) {
  return request<Evento>(`/api/businesses/${businessId}/events/${eventId}`, {
    method: "PUT",
    body: JSON.stringify(input),
  });
}

/** Las fotos del evento: quedan exactamente estas, la primera de afiche (hasta 4). */
export function setEventoPhotos(businessId: string, eventId: string, keys: string[]) {
  return request<Evento>(`/api/businesses/${businessId}/events/${eventId}/photos`, {
    method: "PUT",
    body: JSON.stringify({ keys }),
  });
}

export function publishEvento(businessId: string, eventId: string, published: boolean) {
  return request<Evento>(`/api/businesses/${businessId}/events/${eventId}/publish`, {
    method: "POST",
    body: JSON.stringify({ published }),
  });
}

export function deleteEvento(businessId: string, eventId: string) {
  return request<void>(`/api/businesses/${businessId}/events/${eventId}`, { method: "DELETE" });
}

// --- Campañas ---------------------------------------------------------------

export function getCampanas(businessId: string) {
  return request<ReglaCampana[]>(`/api/businesses/${businessId}/campaigns`);
}

export function getAnunciosVistos(businessId: string) {
  return request<AnuncioVisto[]>(`/api/businesses/${businessId}/campaigns/ads`);
}

export function createCampana(businessId: string, input: ReglaCampanaInput) {
  return request<ReglaCampana>(`/api/businesses/${businessId}/campaigns`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updateCampana(businessId: string, ruleId: string, input: ReglaCampanaInput) {
  return request<ReglaCampana>(`/api/businesses/${businessId}/campaigns/${ruleId}`, {
    method: "PUT",
    body: JSON.stringify(input),
  });
}

export function activarCampana(businessId: string, ruleId: string, active: boolean) {
  return request<ReglaCampana>(`/api/businesses/${businessId}/campaigns/${ruleId}/active`, {
    method: "POST",
    body: JSON.stringify({ active }),
  });
}

export function deleteCampana(businessId: string, ruleId: string) {
  return request<void>(`/api/businesses/${businessId}/campaigns/${ruleId}`, { method: "DELETE" });
}

export function deleteAgent(businessId: string, agentId: string) {
  return request<void>(`/api/businesses/${businessId}/agents/${agentId}`, { method: "DELETE" });
}

/** Prueba el agente sin enviar nada a ningun cliente. */
/** Un mensaje del chat de prueba, como lo pinta la pantalla. */
export interface MensajeDePrueba {
  id: string;
  delCliente: boolean;
  texto: string | null;
  /** Enlace temporal de la imagen, si el mensaje lleva una. */
  foto: string | null;
  /** Nombre del archivo, si lleva uno que no es imagen. */
  archivo: string | null;
  cuando: string;
}

/** Una conversacion nueva del chat de prueba: el cliente de prueba empieza de cero. */
export function nuevaConversacionDePrueba(businessId: string) {
  return request<{ conversacion: string }>(`/api/businesses/${businessId}/test-chat/conversations`, {
    method: "POST",
  });
}

/** Escribe como el cliente de prueba. Devuelve lo que va en la conversacion; el agente contesta aparte. */
export function escribirEnElChatDePrueba(businessId: string, conversacion: string, texto: string) {
  return request<MensajeDePrueba[]>(
    `/api/businesses/${businessId}/test-chat/${encodeURIComponent(conversacion)}/messages`,
    { method: "POST", body: JSON.stringify({ texto }) },
  );
}

/** Lo que va en una conversacion del chat de prueba, en orden. */
export function mensajesDelChatDePrueba(businessId: string, conversacion: string) {
  return request<MensajeDePrueba[]>(
    `/api/businesses/${businessId}/test-chat/${encodeURIComponent(conversacion)}/messages`,
  );
}

export function previewAgent(businessId: string, agentId: string, message: string) {
  return request<AgentPreview>(`/api/businesses/${businessId}/agents/${agentId}/preview`, {
    method: "POST",
    body: JSON.stringify({ message }),
  });
}

/**
 * Pide un borrador del manual a partir de lo que cuenta el dueno.
 *
 * No crea el agente: el formulario se precarga y lo revisa quien responde
 * por el negocio. Un 503 es que el modelo no contesto.
 */
/** El borrador del manual. Con canal, porque el de Instagram habla de comentarios y DM. */
/** @param tools las manuales elegidas en el alta; sin el campo, todas las que apliquen. */
export function draftAgent(
  businessId: string,
  description: string,
  channel: AgentChannel | null = null,
  tools?: string[],
) {
  return request<AgentDraft>(`/api/businesses/${businessId}/agents/draft`, {
    method: "POST",
    body: JSON.stringify(tools === undefined ? { description, channel } : { description, channel, tools }),
  });
}

// ---------------------------------------------------------------------------
// Herramientas de cada agente (gobierno de herramientas, fase 4). Del negocio:
// GET_HERRAMIENTAS_AGENTE / PUT_HERRAMIENTAS_AGENTE (nunca una llave de API).
// En esta fase no cambian lo que recibe ningun agente.
// ---------------------------------------------------------------------------

/** Lo que se puede elegir para un agente nuevo: nada elegido. */
export function getSelectableAgentTools(businessId: string) {
  return request<AgentTools>(`/api/businesses/${encodeURIComponent(businessId)}/agents/tools`);
}

export function getAgentTools(businessId: string, agentId: string) {
  return request<AgentTools>(
    `/api/businesses/${encodeURIComponent(businessId)}/agents/${encodeURIComponent(agentId)}/tools`,
  );
}

/** Solo las diferencias. 400 si alguna no vale (nada escrito); 409 si la version es vieja o espera su herencia. */
export function changeAgentTools(businessId: string, agentId: string, body: AgentToolsChange) {
  return request<AgentTools>(
    `/api/businesses/${encodeURIComponent(businessId)}/agents/${encodeURIComponent(agentId)}/tools`,
    { method: "PATCH", body: JSON.stringify(body) },
  );
}

/** Acciones que un agente de atencion puede ejecutar en este negocio. */
export function listAgentActions(businessId: string) {
  return request<AgentAction[]>(`/api/businesses/${businessId}/agents/actions`);
}

// ---------- Agenda ----------

export function listAppointments(businessId: string, from?: string, to?: string) {
  const q = new URLSearchParams();
  if (from) q.set("from", from);
  if (to) q.set("to", to);
  const cola = q.toString();
  return request<Appointment[]>(
    `/api/businesses/${businessId}/appointments${cola ? `?${cola}` : ""}`,
  );
}

export interface ScheduleInput {
  contactRef: string;
  contactName?: string;
  title: string;
  /** ISO-8601. La pantalla lo construye desde la hora local del navegador. */
  startsAt: string;
  durationMin?: number;
  notes?: string;
  color?: string;
  inviteeEmail?: string;
}

export function scheduleAppointment(businessId: string, input: ScheduleInput) {
  return request<Appointment>(`/api/businesses/${businessId}/appointments`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export interface EditAppointmentInput {
  title: string;
  notes?: string;
  color?: string | null;
  contactRef: string;
  contactName?: string;
  inviteeEmail?: string | null;
}

export function editAppointment(
  businessId: string,
  appointmentId: string,
  input: EditAppointmentInput,
) {
  return request<Appointment>(
    `/api/businesses/${businessId}/appointments/${appointmentId}`,
    { method: "PUT", body: JSON.stringify(input) },
  );
}

export function rescheduleAppointment(
  businessId: string,
  appointmentId: string,
  startsAt: string,
  durationMin?: number,
) {
  return request<Appointment>(
    `/api/businesses/${businessId}/appointments/${appointmentId}/reschedule`,
    {
      method: "POST",
      body: JSON.stringify({ startsAt, durationMin }),
    },
  );
}

export function cancelAppointment(businessId: string, appointmentId: string) {
  return request<Appointment>(
    `/api/businesses/${businessId}/appointments/${appointmentId}/cancel`,
    { method: "POST" },
  );
}

export function markAppointmentNoShow(businessId: string, appointmentId: string) {
  return request<Appointment>(
    `/api/businesses/${businessId}/appointments/${appointmentId}/no-show`,
    { method: "POST" },
  );
}

// ---------- Reservas (mesa / experiencia) ----------

export function listReservations(businessId: string, from?: string, to?: string) {
  const q = new URLSearchParams();
  if (from) q.set("from", from);
  if (to) q.set("to", to);
  const cola = q.toString();
  return request<Reservation[]>(
    `/api/businesses/${businessId}/reservations${cola ? `?${cola}` : ""}`,
  );
}

export function listReservationsByEvent(businessId: string, eventId: string) {
  return request<Reservation[]>(
    `/api/businesses/${businessId}/reservations/by-event/${eventId}`,
  );
}

export interface CreateReservationInput {
  contactRef: string;
  guestName: string;
  /** ISO-8601. La pantalla lo construye desde la hora local del navegador. */
  startsAt: string;
  partySize: number;
  decoration?: boolean;
  notes?: string;
  source?: ReservationSource;
  conversationId?: string;
  channelId?: string;
  eventId?: string;
  exceptionReason?: string;
  exceptionAuthorizedBy?: string;
  occasion?: string;
  decorationPackageId?: string;
}

export function createReservation(businessId: string, input: CreateReservationInput) {
  return request<Reservation>(`/api/businesses/${businessId}/reservations`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export interface UpdateReservationInput {
  guestName: string;
  startsAt: string;
  partySize: number;
  decoration: boolean;
  notes: string | null;
  eventId: string | null;
  occasion: string | null;
  decorationPackageId: string | null;
}

/** Cambiar una reserva ya hecha. El backend exige el permiso MANAGE_RESERVATIONS. */
export function updateReservation(businessId: string, reservationId: string, input: UpdateReservationInput) {
  return request<Reservation>(`/api/businesses/${businessId}/reservations/${reservationId}`, {
    method: "PUT",
    body: JSON.stringify(input),
  });
}

/** El mensaje que recibe el cliente con su reserva. */
export function getReservationSummary(businessId: string, reservationId: string) {
  return request<{ text: string }>(`/api/businesses/${businessId}/reservations/${reservationId}/summary`);
}

export function listDecorationPackages(businessId: string) {
  return request<DecorationPackage[]>(`/api/businesses/${businessId}/reservations/decorations`);
}

export interface DecorationPackageInput {
  name: string;
  items: string[];
  priceCents: number;
  depositPercent: number;
  active: boolean;
}

export function createDecorationPackage(businessId: string, input: DecorationPackageInput) {
  return request<DecorationPackage>(`/api/businesses/${businessId}/reservations/decorations`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updateDecorationPackage(businessId: string, packageId: string, input: DecorationPackageInput) {
  return request<DecorationPackage>(`/api/businesses/${businessId}/reservations/decorations/${packageId}`, {
    method: "PUT",
    body: JSON.stringify(input),
  });
}

/** Las fotos de la decoracion: quedan exactamente estas, la primera de principal (hasta 4). */
export function setDecorationPhotos(businessId: string, packageId: string, keys: string[]) {
  return request<DecorationPackage>(`/api/businesses/${businessId}/reservations/decorations/${packageId}/photos`, {
    method: "PUT",
    body: JSON.stringify({ keys }),
  });
}

/** El PDF de decoraciones que el agente envia; null si no hay. */
export async function getDecorationsPdf(businessId: string) {
  const r = await request<{ name: string; url: string } | undefined>(
    `/api/businesses/${businessId}/reservations/decorations/pdf`,
  );
  return r ?? null;
}

export async function uploadDecorationsPdf(businessId: string, file: File) {
  const session = await getSession();
  if (!session) throw new BackendError(401, "no_session", "Sesion no iniciada");
  const body = new FormData();
  body.append("file", file);
  const response = await alBackend(`${BASE_URL}/api/businesses/${businessId}/reservations/decorations/pdf`, {
    method: "POST",
    headers: { Authorization: `Bearer ${session.token}` },
    body,
    cache: "no-store",
  });
  if (!response.ok) {
    let cuerpo: Partial<ApiError> = {};
    try {
      cuerpo = (await response.json()) as ApiError;
    } catch {
      /* sin cuerpo */
    }
    throw new BackendError(response.status, cuerpo.error ?? "upload_failed", cuerpo.message ?? "No se pudo subir el PDF");
  }
  return (await response.json()) as { name: string; url: string };
}

export function deleteDecorationsPdf(businessId: string) {
  return request<void>(`/api/businesses/${businessId}/reservations/decorations/pdf`, { method: "DELETE" });
}

export function deleteDecorationPackage(businessId: string, packageId: string) {
  return request<void>(`/api/businesses/${businessId}/reservations/decorations/${packageId}`, {
    method: "DELETE",
  });
}

export function getReservationConfirmation(businessId: string) {
  return request<ReservationConfirmation>(`/api/businesses/${businessId}/reservations/confirmation`);
}

export function saveReservationConfirmation(businessId: string, input: ReservationConfirmation) {
  return request<ReservationConfirmation>(`/api/businesses/${businessId}/reservations/confirmation`, {
    method: "PUT",
    body: JSON.stringify(input),
  });
}

export function cancelReservation(businessId: string, reservationId: string) {
  return request<Reservation>(
    `/api/businesses/${businessId}/reservations/${reservationId}/cancel`,
    { method: "POST" },
  );
}

/** El tablero de Reservas: mover la tarjeta a otra columna (estado). */
export function moveReservation(businessId: string, reservationId: string, status: ReservationStatus) {
  return request<Reservation>(`/api/businesses/${businessId}/reservations/${reservationId}/status`, {
    method: "POST",
    body: JSON.stringify({ status }),
  });
}

/** La mesa o zona que le asigna el equipo ("Mesa 16", "Party 1"). Vacia = por asignar. */
export function assignReservationTable(businessId: string, reservationId: string, table: string) {
  return request<Reservation>(`/api/businesses/${businessId}/reservations/${reservationId}/table`, {
    method: "PUT",
    body: JSON.stringify({ table }),
  });
}

export function markReservationNoShow(businessId: string, reservationId: string) {
  return request<Reservation>(
    `/api/businesses/${businessId}/reservations/${reservationId}/no-show`,
    { method: "POST" },
  );
}

/**
 * Manda una plantilla aprobada por Meta.
 *
 * `preview` es el texto ya montado con los valores puestos: se guarda en el
 * hilo para que se lea lo que recibio el cliente, no el nombre de la plantilla.
 */
export function sendTemplate(
  conversationId: string,
  input: { name: string; language: string; params: string[]; preview: string },
) {
  return request<Message>(`/api/inbox/conversations/${conversationId}/template`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

// ---------- Seguimiento y notas ----------

export function listFollowUps() {
  return request<Conversation[]>("/api/inbox/follow-ups");
}

export function scheduleFollowUp(conversationId: string, when: string, note?: string) {
  return request<Conversation>(`/api/inbox/conversations/${conversationId}/follow-up`, {
    method: "POST",
    body: JSON.stringify({ when, note }),
  });
}

export function clearFollowUp(conversationId: string) {
  return request<Conversation>(`/api/inbox/conversations/${conversationId}/follow-up`, {
    method: "DELETE",
  });
}

/**
 * Una pagina de notas internas, ya filtrada por el servidor.
 *
 * Los filtros viajan al backend y no se resuelven aqui, por lo mismo que en la
 * bitacora: filtrar en el navegador exigiria traerse las notas del negocio
 * entero para esconder casi todas, y una nota interna es lo que el equipo
 * escribe en privado sobre un cliente. Si no se va a mostrar, no tiene por que
 * salir del servidor.
 *
 * `tagId` se repite una vez por etiqueta, y varias etiquetas es O: notas de
 * conversaciones que tengan CUALQUIERA de ellas.
 */
export function listNotes(
  filtros: {
    tagId?: string[];
    from?: string;
    to?: string;
    page?: number;
    size?: number;
  } = {},
) {
  const q = new URLSearchParams();
  for (const id of filtros.tagId ?? []) q.append("tagId", id);
  for (const [clave, valor] of Object.entries(filtros)) {
    if (clave === "tagId") continue;
    if (valor !== undefined && valor !== null && `${valor}` !== "") {
      q.set(clave, String(valor));
    }
  }
  return request<NotePage>(`/api/inbox/notes?${q}`);
}

/** Marca si el agente puede mandarle un documento al cliente. */
export function setDocumentSendable(
  businessId: string,
  documentId: string,
  sendable: boolean,
  description?: string,
) {
  return request<KnowledgeDocument>(
    `/api/businesses/${businessId}/knowledge/${documentId}/sendable`,
    { method: "POST", body: JSON.stringify({ sendable, description: description ?? null }) },
  );
}

/** Marca si el agente se apoya en un documento para responder. */
export function setDocumentQuotable(
  businessId: string,
  documentId: string,
  quotable: boolean,
) {
  return request<KnowledgeDocument>(
    `/api/businesses/${businessId}/knowledge/${documentId}/quotable`,
    { method: "POST", body: JSON.stringify({ quotable }) },
  );
}

/** Dice si un documento sirve para pagar: SIN_CLASIFICAR, GENERAL o COBRO. */
export function setDocumentPaymentInstrument(
  businessId: string,
  documentId: string,
  paymentInstrument: PaymentInstrument,
) {
  return request<KnowledgeDocument>(
    `/api/businesses/${businessId}/knowledge/${documentId}/payment-instrument`,
    { method: "POST", body: JSON.stringify({ paymentInstrument }) },
  );
}

/** Deja un documento para un solo agente, o para todos con null. */
export function setDocumentAgent(
  businessId: string,
  documentId: string,
  agentId: string | null,
) {
  return request<KnowledgeDocument>(
    `/api/businesses/${businessId}/knowledge/${documentId}/agent`,
    { method: "POST", body: JSON.stringify({ agentId }) },
  );
}

// ---------- Canales conectados ----------

/** Que proveedores de OAuth de correo estan configurados en el servidor. */
export function getEmailOauthSetup(businessId: string) {
  return request<EmailOauthSetup>(
    `/api/businesses/${businessId}/channels/email/oauth/setup`,
  );
}

/**
 * La URL del dialogo de Google o Microsoft para conectar el buzon.
 *
 * El navegador va alli, el dueno acepta, y el proveedor vuelve al backend con
 * un codigo. Mezzi no ve la contrasena del correo en ningun momento.
 */
export function startEmailOauth(businessId: string, provider: "google" | "microsoft") {
  return request<{ url: string }>(
    `/api/businesses/${businessId}/channels/email/oauth/start`,
    { method: "POST", body: JSON.stringify({ provider }) },
  );
}

// ---------- Integraciones (calendario, archivos) ----------

/**
 * Una herramienta de fuera ya conectada.
 *
 * @param ready conectada Y con destino elegido. Conectar la cuenta y decir
 *              sobre que calendario trabaja son dos pasos, y entre uno y otro
 *              la integracion existe pero todavia no hace nada.
 */
export interface BusinessIntegration {
  type: "GOOGLE_CALENDAR" | "MICROSOFT_CALENDAR" | "GOOGLE_DRIVE" | "GOOGLE_MEET";
  accountEmail: string | null;
  target: string | null;
  targetName: string | null;
  ready: boolean;
  connectedAt: string;
}

/** Un calendario de la cuenta, para elegir sobre cual se trabaja. */
export interface IntegrationTarget {
  id: string;
  name: string;
  primary: boolean;
  /**
   * Si se puede escribir ahi. Los de solo lectura -un calendario compartido,
   * el de festivos- se ensenan apagados en vez de esconderse: una lista vacia
   * no distingue "no tienes" de "tienes y no sirven", y eso deja sin saber que
   * hacer a continuacion.
   */
  editable?: boolean;
}

export function listIntegrations(businessId: string) {
  return request<BusinessIntegration[]>(`/api/businesses/${businessId}/integrations`);
}

export function getIntegrationsSetup(businessId: string) {
  return request<{ google: boolean; microsoft: boolean }>(
    `/api/businesses/${businessId}/integrations/setup`,
  );
}

/**
 * La URL del dialogo de Google para conectar la integracion.
 *
 * Igual que con el correo: el navegador va alli, el dueno acepta, y Google
 * vuelve al backend con un codigo. La contrasena no pasa por mezzi.
 */
export function startIntegration(businessId: string, tipo: string) {
  return request<{ url: string }>(
    `/api/businesses/${businessId}/integrations/${tipo}/start`,
    { method: "POST" },
  );
}

export function listIntegrationTargets(businessId: string, tipo: string) {
  return request<IntegrationTarget[]>(
    `/api/businesses/${businessId}/integrations/${tipo}/targets`,
  );
}

export function setIntegrationTarget(
  businessId: string,
  tipo: string,
  target: string,
  name: string | null,
) {
  return request<BusinessIntegration>(
    `/api/businesses/${businessId}/integrations/${tipo}/target`,
    { method: "PUT", body: JSON.stringify({ target, name }) },
  );
}

/**
 * Activa Google Meet. No abre ningun dialogo de Google.
 *
 * Meet no se autoriza aparte: la sala se crea dentro del evento del
 * calendario, con el permiso que ya se concedio al conectarlo. Por eso esto es
 * un POST y no un flujo OAuth como el resto de complementos.
 */
export function activarMeet(businessId: string) {
  return request<BusinessIntegration>(
    `/api/businesses/${businessId}/integrations/meet`,
    { method: "POST" },
  );
}

export function disconnectIntegration(businessId: string, tipo: string) {
  return request<void>(`/api/businesses/${businessId}/integrations/${tipo}`, {
    method: "DELETE",
  });
}

/** Respuestas frente a las 1.000 gratis, plantillas y aviso de pago, por numero. */
export function getUsoDeWhatsapp(businessId: string) {
  return request<UsoDeWhatsapp>(`/api/businesses/${businessId}/whatsapp/uso`);
}

export function listChannels(businessId: string) {
  return request<InboxChannel[]>(`/api/businesses/${businessId}/channels`);
}

/**
 * Conecta un canal, o renueva las credenciales del que ya esta.
 *
 * El backend valida contra el proveedor ANTES de guardar, asi que un 502 aqui
 * significa que la cuenta o la clave estan mal, no que se haya caido nada.
 *
 * @param accountRef  en correo, la direccion.
 * @param credentials en correo, la clave de aplicacion.
 */
export function connectChannel(
  businessId: string,
  provider: InboxProvider,
  accountRef: string,
  credentials: string,
) {
  return request<InboxChannel>(`/api/businesses/${businessId}/channels`, {
    method: "POST",
    body: JSON.stringify({ provider, accountRef, credentials }),
  });
}

export function disconnectChannel(businessId: string, channelId: string) {
  return request<void>(`/api/businesses/${businessId}/channels/${channelId}`, {
    method: "DELETE",
  });
}

/**
 * Manda un documento del conocimiento al cliente.
 *
 * Va el id del documento, no la clave del almacen: el servidor la resuelve y
 * comprueba que ese documento este marcado para enviar y sea de este negocio.
 * Asi el navegador nunca ve una clave de S3 ni puede pedir que se mande otra.
 */
export function sendDocument(conversationId: string, documentId: string, caption?: string) {
  return request<Message>(`/api/inbox/conversations/${conversationId}/documents`, {
    method: "POST",
    body: JSON.stringify({ documentId, caption: caption?.trim() || null }),
  });
}

/** Un producto del catalogo en el selector de la bandeja. */
export interface ProductoParaEnviar {
  id: string;
  nombre: string;
  /** Ya formateado, sin el signo: "1.397.000". */
  precio: string | null;
  precioAnterior: string | null;
  disponible: boolean;
  porConfirmar: boolean;
  marca: string | null;
  /** URL firmada de la foto principal, o null. */
  foto: string | null;
  enlace: string | null;
}

/**
 * El catalogo del negocio del hilo. Con `q`, la misma busqueda del agente; sin
 * ella, lo publicado por nombre.
 */
export function searchProductsForConversation(
  conversationId: string,
  q: string,
  opciones: { limit?: number; offset?: number } = {},
) {
  const params = new URLSearchParams();
  if (q.trim()) params.set("q", q.trim());
  params.set("limit", String(opciones.limit ?? 20));
  if (opciones.offset) params.set("offset", String(opciones.offset));
  return request<ProductoParaEnviar[]>(
    `/api/inbox/conversations/${conversationId}/products?${params.toString()}`,
  );
}

/** Manda esos productos, cada uno en su mensaje (foto con la ficha de pie). */
export function sendProducts(conversationId: string, productIds: string[]) {
  return request<Message[]>(`/api/inbox/conversations/${conversationId}/products`, {
    method: "POST",
    body: JSON.stringify({ productIds }),
  });
}

// ---------- Cierre automatico ----------

export function getAutoClose(businessId: string) {
  return request<AutoCloseSettings>(`/api/businesses/${businessId}/auto-close`);
}

export function saveAutoClose(
  businessId: string,
  input: {
    enabled: boolean;
    followUpMinutes: number;
    closeMinutes: number;
    followUpMessage: string | null;
    farewellMessage: string | null;
    botPauseMinutes: number;
    archiveAutomatically: boolean;
  },
) {
  return request<AutoCloseSettings>(`/api/businesses/${businessId}/auto-close`, {
    method: "PUT",
    body: JSON.stringify(input),
  });
}

/** Los mensajes del cierre automatico de cada agente del negocio. */
export function listAgentFollowUps(businessId: string) {
  return request<AgentFollowUps[]>(`/api/businesses/${businessId}/agents/follow-ups`);
}

export function saveAgentFollowUps(
  businessId: string,
  agentId: string,
  input: {
    followUp: AgentFollowUpMode;
    followUpMessage: string | null;
    farewell: AgentFollowUpMode;
    farewellMessage: string | null;
    /** Ausente = se conserva; "" = sin texto propio. */
    completeMessage?: string;
  },
) {
  return request<AgentFollowUps>(`/api/businesses/${businessId}/agents/${agentId}/follow-ups`, {
    method: "PUT",
    body: JSON.stringify(input),
  });
}

// ---------- Datos que recopila cada agente ----------

/** Los de todos los agentes, las claves del negocio y lo que sugieren sus herramientas. */
export function getDataFieldsOverview(businessId: string) {
  return request<DataFieldsOverview>(`/api/businesses/${businessId}/agents/data-fields`);
}

export function addAgentDataField(
  businessId: string,
  agentId: string,
  input: { key: string; label: string | null; instructions: string | null; required: boolean },
) {
  return request<AgentDataFields>(`/api/businesses/${businessId}/agents/${agentId}/data-fields`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updateAgentDataField(
  businessId: string,
  agentId: string,
  fieldId: string,
  input: {
    label: string;
    instructions: string | null;
    required: boolean;
    enabled: boolean;
    /** Ausente = se conserva; "" = sin mensaje propio. */
    followUpMessage?: string;
    clarificationMessage?: string;
  },
) {
  return request<AgentDataFields>(
    `/api/businesses/${businessId}/agents/${agentId}/data-fields/${fieldId}`,
    { method: "PUT", body: JSON.stringify(input) },
  );
}

export function orderAgentDataFields(businessId: string, agentId: string, fieldIds: string[]) {
  return request<AgentDataFields>(`/api/businesses/${businessId}/agents/${agentId}/data-fields/order`, {
    method: "PUT",
    body: JSON.stringify({ fieldIds }),
  });
}

export function removeAgentDataField(businessId: string, agentId: string, fieldId: string) {
  return request<AgentDataFields>(
    `/api/businesses/${businessId}/agents/${agentId}/data-fields/${fieldId}`,
    { method: "DELETE" },
  );
}

/** Cuando se esconden solas las conversaciones abandonadas. */
export function getDeactivation(businessId: string) {
  return request<DeactivationSettings>(`/api/businesses/${businessId}/deactivation`);
}

export function saveDeactivation(
  businessId: string,
  input: { enabled: boolean; days: number },
) {
  return request<DeactivationSettings>(`/api/businesses/${businessId}/deactivation`, {
    method: "PUT",
    body: JSON.stringify(input),
  });
}

/** La retoma del agente: si el apagado manual de un chat vence solo. */
export function getAgentResume(businessId: string) {
  return request<AgentResumeSettings>(`/api/businesses/${businessId}/agent-resume`);
}

/** Guarda los canales que van, todos o ninguno; los que no van no cambian. */
export function saveAgentResume(
  businessId: string,
  input: { channels: { channel: string; enabled: boolean; hours: number }[] },
) {
  return request<AgentResumeSettings>(`/api/businesses/${businessId}/agent-resume`, {
    method: "PUT",
    body: JSON.stringify(input),
  });
}

/** El reinicio del contexto comercial por inactividad, canal por canal (V264). */
export function getContextReset(businessId: string) {
  return request<ContextResetSettings>(`/api/businesses/${businessId}/context-reset`);
}

/** Guarda los canales que van, todos o ninguno; los que no van no cambian. */
export function saveContextReset(
  businessId: string,
  input: { channels: { channel: string; enabled: boolean; hours: number }[] },
) {
  return request<ContextResetSettings>(`/api/businesses/${businessId}/context-reset`, {
    method: "PUT",
    body: JSON.stringify(input),
  });
}

/** El aprendizaje automatico de la voz. Solo lo ve y lo cambia quien configura el negocio. */
export function getVoiceLearning(businessId: string) {
  return request<VoiceLearningSettings>(`/api/businesses/${businessId}/voice-learning`);
}

/** @param runAt "HH:mm" en la zona del negocio. */
export function saveVoiceLearning(
  businessId: string,
  input: { enabled: boolean; runAt: string },
) {
  return request<VoiceLearningSettings>(`/api/businesses/${businessId}/voice-learning`, {
    method: "PUT",
    body: JSON.stringify(input),
  });
}

// ---------- PQRS ----------

export function listPqrsCases(
  businessId: string,
  filtros: { status?: PqrsStatus; type?: PqrsType } = {},
) {
  const q = new URLSearchParams();
  if (filtros.status) q.set("status", filtros.status);
  if (filtros.type) q.set("type", filtros.type);
  const cola = q.toString();
  return request<PqrsCase[]>(
    `/api/businesses/${businessId}/pqrs${cola ? `?${cola}` : ""}`,
  );
}

/**
 * Los archivos que el cliente mando en el chat del que salio el caso.
 *
 * Aparte del caso y no dentro de el: las URLs de descarga van firmadas y
 * caducan a los minutos, asi que traerlas con la lista entera dejaria enlaces
 * muertos en cuanto alguien deje la pantalla abierta un rato.
 *
 * Devuelve los mensajes que traian archivo -no el archivo suelto- porque el
 * pie de foto y la transcripcion de la nota de voz son parte de lo que el
 * cliente conto.
 */
export function listPqrsAttachments(businessId: string, caseId: string) {
  return request<Message[]>(
    `/api/businesses/${businessId}/pqrs/${caseId}/attachments`,
  );
}

export function listPqrsModules(businessId: string) {
  return request<PqrsModule[]>(`/api/businesses/${businessId}/pqrs/modules`);
}

export interface RegisterPqrsInput {
  type: PqrsType;
  reporter?: PqrsReporter;
  moduleKey?: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone: string;
  customerCity?: string;
  subject: string;
  description: string;
  source?: PqrsSource;
}

export function registerPqrsCase(businessId: string, input: RegisterPqrsInput) {
  return request<PqrsCase>(`/api/businesses/${businessId}/pqrs`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function changePqrsStatus(businessId: string, caseId: string, status: PqrsStatus) {
  return request<PqrsCase>(`/api/businesses/${businessId}/pqrs/${caseId}/status`, {
    method: "POST",
    body: JSON.stringify({ status }),
  });
}

/** Vuelve a mandar al area el correo del caso, con los archivos del chat. */
export function resendPqrsNotification(businessId: string, caseId: string) {
  return request<void>(`/api/businesses/${businessId}/pqrs/${caseId}/resend`, { method: "POST" });
}

/** Completa a mano el correo de un caso que se registro sin el. */
export function attachPqrsEmail(businessId: string, caseId: string, email: string) {
  return request<PqrsCase | undefined>(
    `/api/businesses/${businessId}/pqrs/${caseId}/email`,
    { method: "POST", body: JSON.stringify({ email }) },
  );
}

export function createPqrsModule(
  businessId: string,
  input: { label: string; requiresEmail: boolean },
) {
  return request<PqrsModule>(`/api/businesses/${businessId}/pqrs/modules`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updatePqrsModule(
  businessId: string,
  moduleId: string,
  input: { label: string; requiresEmail: boolean; sortOrder: number },
) {
  return request<PqrsModule>(`/api/businesses/${businessId}/pqrs/modules/${moduleId}`, {
    method: "PUT",
    body: JSON.stringify(input),
  });
}

export function deletePqrsModule(businessId: string, moduleId: string) {
  return request<void>(`/api/businesses/${businessId}/pqrs/modules/${moduleId}`, {
    method: "DELETE",
  });
}

/** Carga de una vez los modulos sugeridos para el rubro del negocio. */
export function applyPqrsModuleSuggestions(businessId: string) {
  return request<PqrsModule[]>(
    `/api/businesses/${businessId}/pqrs/modules/suggestions`,
    { method: "POST" },
  );
}
// ---------- Trabaja con nosotros ----------

export function listVacancies(
  businessId: string,
  filtros: { city?: string; branch?: string } = {},
) {
  const q = new URLSearchParams();
  if (filtros.city) q.set("city", filtros.city);
  if (filtros.branch) q.set("branch", filtros.branch);
  const cola = q.toString();
  return request<Vacancy[]>(
    `/api/businesses/${businessId}/vacancies${cola ? `?${cola}` : ""}`,
  );
}

export interface VacancyInput {
  city: string;
  branch: string;
  vacancyName: string;
  vacancyCount: number;
}

export function createVacancy(businessId: string, input: VacancyInput) {
  return request<Vacancy>(`/api/businesses/${businessId}/vacancies`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updateVacancy(businessId: string, vacancyId: string, input: VacancyInput) {
  return request<Vacancy>(`/api/businesses/${businessId}/vacancies/${vacancyId}`, {
    method: "PUT",
    body: JSON.stringify(input),
  });
}

/** Solo mueve el contador de puestos: es el ajuste de todos los dias. */
export function updateVacancyCount(
  businessId: string,
  vacancyId: string,
  vacancyCount: number,
) {
  return request<Vacancy>(
    `/api/businesses/${businessId}/vacancies/${vacancyId}/count`,
    { method: "POST", body: JSON.stringify({ vacancyCount }) },
  );
}

export function deleteVacancy(businessId: string, vacancyId: string) {
  return request<void>(`/api/businesses/${businessId}/vacancies/${vacancyId}`, {
    method: "DELETE",
  });
}

// ---------- Sedes ----------

export function listBranches(businessId: string) {
  return request<Branch[]>(`/api/businesses/${businessId}/branches`);
}

export function createBranch(businessId: string, input: BranchInput) {
  return request<Branch>(`/api/businesses/${businessId}/branches`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updateBranch(businessId: string, branchId: string, input: BranchInput) {
  return request<Branch>(`/api/businesses/${businessId}/branches/${branchId}`, {
    method: "PUT",
    body: JSON.stringify(input),
  });
}

export function deleteBranch(businessId: string, branchId: string) {
  return request<void>(`/api/businesses/${businessId}/branches/${branchId}`, {
    method: "DELETE",
  });
}

/**
 * Carga muchas sedes de una vez. Las que ya existen (misma ciudad y nombre,
 * sin tildes ni mayusculas) las actualiza el backend; no se duplican.
 */
export function importBranches(businessId: string, branches: BranchInput[]) {
  return request<{ created: number; updated: number }>(`/api/businesses/${businessId}/branches/import`, {
    method: "POST",
    body: JSON.stringify({ branches }),
  });
}

// ---------- Sitios (docs/specs/sitios.md) ----------

function sitesPath(businessId: string, rest: string) {
  return `/api/businesses/${businessId}/sites${rest}`;
}

export function listSiteModels(businessId: string) {
  return request<SiteModel[]>(sitesPath(businessId, "/models"));
}

export function getSiteUsage(businessId: string) {
  return request<SiteUsage>(sitesPath(businessId, "/usage"));
}

// Publicar (fase C, docs/specs/publicar-sitios.md)

export function getSitePublication(businessId: string) {
  return request<SitePublishState>(sitesPath(businessId, "/publication"));
}

/** Publica `versionId` (la que se esta viendo) o, sin ella, la ultima version. */
export function publishSiteProject(businessId: string, projectId: string, versionId?: string) {
  const version = versionId ? `?version=${encodeURIComponent(versionId)}` : "";
  return request<SitePublication>(sitesPath(businessId, `/projects/${projectId}/publish${version}`), {
    method: "POST",
  });
}

export function addSiteDomain(businessId: string, domain: string) {
  return request<SiteDomain>(sitesPath(businessId, "/domains"), {
    method: "POST",
    body: JSON.stringify({ domain }),
  });
}

export function verifySiteDomain(businessId: string, domainId: string) {
  return request<SiteDomain>(sitesPath(businessId, `/domains/${domainId}/verify`), { method: "POST" });
}

export function deleteSiteDomain(businessId: string, domainId: string) {
  return request<void>(sitesPath(businessId, `/domains/${domainId}`), { method: "DELETE" });
}

/** El mas reciente primero. */
export function listSiteProjects(businessId: string) {
  return request<SiteProject[]>(sitesPath(businessId, "/projects"));
}

/**
 * Crea el proyecto, el primer mensaje y el trabajo que lo genera.
 * 402 `sites_credits_exhausted` si no quedan creditos este mes.
 */
export function createSiteProject(businessId: string, input: { prompt: string; model: string }) {
  return request<SiteProject>(sitesPath(businessId, "/projects"), {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function getSiteProject(businessId: string, projectId: string) {
  return request<SiteProject>(sitesPath(businessId, `/projects/${projectId}`));
}

export function deleteSiteProject(businessId: string, projectId: string) {
  return request<void>(sitesPath(businessId, `/projects/${projectId}`), { method: "DELETE" });
}

/** El mas viejo primero, como se lee un chat. */
export function listSiteMessages(businessId: string, projectId: string) {
  return request<SiteMessage[]>(sitesPath(businessId, `/projects/${projectId}/messages`));
}

/** Pide un cambio. 409 si ya hay una version generandose; 402 sin creditos. */
/** baseFragmentId: la version desde la que se pide el cambio. Sin ella, el backend usa la ultima. */
export function createSiteMessage(
  businessId: string,
  projectId: string,
  input: { prompt: string; model: string; baseFragmentId?: string },
) {
  return request<SiteMessage>(sitesPath(businessId, `/projects/${projectId}/messages`), {
    method: "POST",
    body: JSON.stringify(input),
  });
}

/** Crea un sitio desde un .zip (title = nombre), con su primera version. No gasta credito. */
export function createSiteProjectFromFiles(
  businessId: string,
  input: { title?: string; files: Record<string, string>; binaryFiles: Record<string, string> },
) {
  return request<SiteProject>(sitesPath(businessId, "/projects/upload"), {
    method: "POST",
    body: JSON.stringify(input),
  });
}

/** Guarda como version un sitio hecho fuera de la IA (un .zip). No gasta credito. */
export function uploadSiteVersion(
  businessId: string,
  projectId: string,
  input: { title?: string; files: Record<string, string>; binaryFiles: Record<string, string> },
) {
  return request<SiteMessage>(sitesPath(businessId, `/projects/${projectId}/versions`), {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function getSiteFragment(businessId: string, fragmentId: string) {
  return request<SiteFragment>(sitesPath(businessId, `/fragments/${fragmentId}`));
}

/** Revive el sandbox si expiro (puede tardar ~30 s) o le alarga la vida si sigue. */
export function ensureSiteSandbox(businessId: string, fragmentId: string) {
  return request<SiteSandbox>(sitesPath(businessId, `/fragments/${fragmentId}/sandbox`), {
    method: "POST",
  });
}

/**
 * Quita la conversacion de esta bandeja. El correo del buzon no se toca.
 *
 * El backend se lleva ademas los archivos del almacen. Gmail, Outlook y
 * WhatsApp no reciben ninguna orden de borrar.
 */
export function deleteConversation(conversationId: string) {
  return request<void>(`/api/inbox/conversations/${conversationId}`, { method: "DELETE" });
}

/** Borra los mensajes y deja el contacto en la bandeja. */
export function clearConversation(conversationId: string) {
  return request<void>(`/api/inbox/conversations/${conversationId}/messages`, {
    method: "DELETE",
  });
}

// ---------- Reparto de los avisos de PQRS ----------

export function getPqrsEmail(businessId: string) {
  return request<PqrsEmailConfig>(`/api/businesses/${businessId}/pqrs/email`);
}

export function savePqrsEmail(businessId: string, config: PqrsEmailConfig) {
  return request<PqrsEmailConfig>(`/api/businesses/${businessId}/pqrs/email`, {
    method: "PUT",
    body: JSON.stringify(config),
  });
}

/** El historial de correos enviados en nombre del negocio, del mas nuevo al mas viejo. */
export function listEmailLog(businessId: string, limit = 100) {
  return request<EmailLogEntry[]>(`/api/businesses/${businessId}/email-log?limit=${limit}`);
}

/**
 * Una pagina del registro de actividad.
 *
 * Los filtros y la pagina viajan al backend: la consulta se resuelve en la
 * base con su indice, y aqui solo llegan las filas que se van a pintar. Un
 * negocio puede tener decenas de miles de eventos y ninguno de ellos tiene por
 * que pasar por el navegador para que se vean veinticinco.
 */
export function listAuditEvents(
  businessId: string,
  filtros: {
    actorUserId?: string;
    actorType?: string;
    module?: string;
    action?: string;
    from?: string;
    to?: string;
    page?: number;
    size?: number;
  } = {},
) {
  const q = new URLSearchParams();
  for (const [clave, valor] of Object.entries(filtros)) {
    if (valor !== undefined && valor !== null && `${valor}` !== "") {
      q.set(clave, String(valor));
    }
  }
  return request<AuditPage>(`/api/businesses/${businessId}/audit?${q}`);
}

/**
 * El registro de accesos del negocio: quien entro, quien lo intento y no pudo.
 *
 * Endpoint aparte del de auditoria, contra otra tabla. Los intentos contra
 * correos que no tienen cuenta NO salen por aqui: no son de ningun negocio y
 * viven en el registro de plataforma, que tiene su propia ruta.
 *
 * Los filtros y la pagina viajan al backend por lo mismo que en la auditoria:
 * esta tabla crece mas rapido que ninguna y sus filas llevan correos e IPs de
 * personas que no tienen por que pasar por el navegador para que se vean
 * veinticinco.
 */
export function listAccessLog(
  businessId: string,
  filtros: {
    userId?: string;
    action?: string;
    from?: string;
    to?: string;
    page?: number;
    size?: number;
  } = {},
) {
  const q = new URLSearchParams();
  for (const [clave, valor] of Object.entries(filtros)) {
    if (valor !== undefined && valor !== null && `${valor}` !== "") {
      q.set(clave, String(valor));
    }
  }
  return request<AuthEventPage>(`/api/businesses/${businessId}/access-log?${q}`);
}

// ---------- Plataforma ----------

/**
 * El panel del super admin: negocios, conectividad y actividad del mes.
 *
 * Una sola llamada y no una por bloque: las cifras se pintan juntas y tienen
 * que ser del mismo instante. El backend responde 403 a cualquiera que no sea
 * SUPER_ADMIN, que es donde vive de verdad el permiso.
 */
export function getPlatformOverview() {
  return request<PlatformOverview>("/api/platform/overview");
}

/**
 * El registro de accesos de plataforma: lo que no es de ningun negocio.
 *
 * Son los intentos contra correos que no tienen cuenta -alguien probando cuales
 * existen- y la actividad del super admin, que no tiene negocio propio. Es la
 * otra mitad de {@link listAccessLog}, no una via alternativa para leer la
 * suya: el endpoint no acepta un businessId ni por parametro ni por filtro, y
 * consulta solo las filas con `business_id IS NULL`.
 *
 * <b>Menos filtros que en el registro del negocio, a proposito.</b> No hay
 * `userId`: estas filas no tienen usuario detras, asi que filtrar por persona
 * no devolveria nunca nada. El backend solo mira `action`, `from` y `to`.
 *
 * Responde 403 a cualquiera que no sea SUPER_ADMIN, que es donde vive de verdad
 * el permiso.
 */
export function listPlatformAccessLog(
  filtros: {
    action?: string;
    from?: string;
    to?: string;
    page?: number;
    size?: number;
  } = {},
) {
  const q = new URLSearchParams();
  for (const [clave, valor] of Object.entries(filtros)) {
    if (valor !== undefined && valor !== null && `${valor}` !== "") {
      q.set(clave, String(valor));
    }
  }
  return request<PlatformAuthEventPage>(`/api/platform/access-log?${q}`);
}

// ---------- Superadministradores ----------
//
// La reja de todo esto esta en el backend, y es triple: el rol de la sesion
// (contrastado con la base en cada peticion), la anotacion de cada endpoint y
// el servicio, que vuelve a leer en la base a quien actua. Aqui no se comprueba
// nada: una comprobacion en el cliente solo ahorraria una peticion.
//
// Lo que cambia algo viaja con la contrasena -y el codigo de dos pasos, si lo
// hay- de QUIEN ACTUA, no de la cuenta sobre la que se actua. Esa contrasena
// no se guarda en ningun sitio de este lado: va en el cuerpo de esta peticion
// y nada mas.

/** Confirmacion de una operacion sensible: la contrasena y, si aplica, el codigo. */
export type ConfirmacionSuperAdmin = { password: string; code?: string };

/** Todas las cuentas de superadministrador, activas o no. */
export function listSuperAdmins() {
  return request<SuperAdminRoster>("/api/platform/super-admins");
}

/** Crea la cuenta y le manda la invitacion. 409 si el correo ya tiene cuenta, sea de quien sea. */
export function createSuperAdmin(body: { name: string; email: string } & ConfirmacionSuperAdmin) {
  return request<SuperAdmin>("/api/platform/super-admins", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

/** Desactivar, reactivar o reenviar la invitacion. Contestan sin cuerpo. */
export function changeSuperAdmin(
  accion: "deactivate" | "reactivate" | "invitation",
  userId: string,
  confirmacion: ConfirmacionSuperAdmin,
) {
  return request<void>(
    `/api/platform/super-admins/${encodeURIComponent(userId)}/${accion}`,
    { method: "POST", body: JSON.stringify(confirmacion) },
  );
}

/**
 * El historial de estas cuentas, del mas nuevo al mas viejo.
 *
 * Con `accion`, solo esa. Los accesos negados los puede provocar cualquiera con
 * una cuenta, y filtrar es lo que deja encontrar un alta o una desactivacion
 * aunque alguien haya llenado la lista de ruido.
 */
/**
 * La configuracion de las campanas de plantillas de toda la plataforma: si se
 * envia, a que negocios y el horario limite. Solo SUPER_ADMIN (el backend
 * responde 403 a cualquier otro, y tambien desde una sesion de soporte).
 */
export function getPlatformCampaignSettings() {
  return request<PlatformCampaignSettings>("/api/platform/template-campaigns/settings");
}

/** Entera y con la version leida: si otro superadministrador guardo antes, 409 (campaign_settings_changed). */
export function savePlatformCampaignSettings(body: PlatformCampaignSettingsInput) {
  return request<PlatformCampaignSettings>("/api/platform/template-campaigns/settings", {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

export function listSuperAdminActivity(page = 0, accion?: SuperAdminAction, size = 20) {
  const filtro = accion ? `&action=${encodeURIComponent(accion)}` : "";
  return request<SuperAdminActivityPage>(
    `/api/platform/super-admins/activity?page=${page}&size=${size}${filtro}`,
  );
}

/**
 * El censo de negocios: quien hay, en que estado, con que plan y por donde recibe.
 *
 * <b>Los filtros van al backend y no se aplican aqui.</b> La respuesta viene
 * paginada, asi que filtrar en el navegador solo esconderia filas de la pagina
 * que ya llego y dejaria el contador diciendo un total que no coincide con lo
 * que se ve. Ademas asi la consulta se puede compartir por enlace.
 *
 * Trae en el mismo viaje el resumen de la cartera -las cuatro cifras de
 * cabecera-, que NO responde a los filtros: es la referencia contra la que se
 * lee lo filtrado. Viene aqui y no de `getPlatformOverview` porque aquel
 * recorre mensajes y conversaciones de dos meses para dibujar el panel, y esta
 * pantalla no tiene por que pagar ese recorrido para pintar una tabla.
 *
 * El backend responde 403 a cualquiera que no sea SUPER_ADMIN, que es donde
 * vive de verdad el permiso.
 *
 * @param plan un id de plan, o la palabra "none" para los que no tienen ninguno.
 */
export function listPlatformBusinesses(
  opts: {
    q?: string;
    status?: BusinessStatus;
    plan?: string;
    provider?: InboxProvider;
    page?: number;
    size?: number;
  } = {},
) {
  const params = new URLSearchParams();
  if (opts.q) params.set("q", opts.q);
  if (opts.status) params.set("status", opts.status);
  if (opts.plan) params.set("plan", opts.plan);
  if (opts.provider) params.set("provider", opts.provider);
  params.set("page", String(opts.page ?? 0));
  params.set("size", String(opts.size ?? 25));
  return request<BusinessDirectory>(`/api/platform/businesses?${params}`);
}

/**
 * La ficha de un negocio, para soporte.
 *
 * Una sola llamada y no una por pestana: General, Modulos y Canales se pintan a
 * la vez y tienen que ser del mismo instante. El equipo y el registro NO vienen
 * aqui: los sirven `listTeam` y `listAuditEvents`, que ya existen y paginan.
 *
 * El backend responde 403 a cualquiera que no sea SUPER_ADMIN y 404 si el
 * negocio no existe, que es donde vive de verdad el permiso.
 */
export function getBusinessProfile(businessId: string) {
  return request<BusinessProfile>(`/api/platform/businesses/${businessId}`);
}

/**
 * Deja el negocio con exactamente estos modulos encendidos.
 *
 * Va el conjunto completo y no un "enciende este": es lo que la pantalla tiene
 * delante, y dos casillas cambiadas a la vez son un solo cambio y un solo
 * evento en la bitacora del negocio.
 *
 * Devuelve la ficha ya recargada para que la pantalla no tenga que volver a
 * pedirla despues de guardar.
 */
/** El interruptor de Superadmin de la clasificacion inteligente de un negocio (V285). */
export function getCustomerTypeClassification(businessId: string) {
  return request<CustomerTypeClassificationStatus>(
    `/api/platform/businesses/${businessId}/customer-type-classification`,
  );
}

/** Enciende o apaga la clasificacion inteligente del negocio. Queda en su bitacora. */
export function setCustomerTypeClassification(businessId: string, enabled: boolean) {
  return request<CustomerTypeClassificationStatus>(
    `/api/platform/businesses/${businessId}/customer-type-classification`,
    { method: "PUT", body: JSON.stringify({ enabled }) },
  );
}

export function setBusinessModules(businessId: string, modules: ProductModule[]) {
  return request<BusinessProfile>(`/api/platform/businesses/${businessId}/modules`, {
    method: "PUT",
    body: JSON.stringify({ modules }),
  });
}

/**
 * Que herramientas puede llegar a tener el asistente de este negocio.
 *
 * Es la mitad de arriba de la misma jerarquia que los modulos: la plataforma
 * decide el maximo y el negocio elige dentro desde /ajustes/asistente. La
 * lista sale del backend, que sabe cuales existen y cuales aplican a ESTE
 * negocio: no se escribe en el frontend porque una herramienta se da de alta
 * escribiendo una clase, y una lista de aqui se quedaria vieja sola.
 *
 * Trae tambien las que todavia no se han vendido, con `allowed` en false: es
 * la pantalla desde la que se venden, y una lista que las escondiera no
 * serviria para venderlas.
 */
export function listPlatformAssistantTools(businessId: string) {
  return request<PlatformAssistantTool[]>(
    `/api/platform/businesses/${businessId}/assistant/tools`);
}

/**
 * Deja al negocio con exactamente estas herramientas permitidas.
 *
 * El conjunto completo en un PUT y no un interruptor por herramienta, igual
 * que los modulos: es lo que la pantalla tiene delante, y dos casillas
 * cambiadas a la vez son un solo cambio.
 *
 * Devuelve como quedo la lista entera, para que la ficha pinte lo guardado y
 * no lo que pidio. El backend responde 403 a quien no sea SUPER_ADMIN y 400 si
 * alguna clave no existe o no aplica a ese negocio -y entonces no guarda
 * nada-.
 */
export function setPlatformAssistantTools(businessId: string, tools: string[]) {
  return request<PlatformAssistantTool[]>(
    `/api/platform/businesses/${businessId}/assistant/tools`,
    { method: "PUT", body: JSON.stringify({ tools }) });
}

// ---------------------------------------------------------------------------
// Catalogo de herramientas de los agentes de CLIENTES (/superadmin/herramientas).
// No son las del asistente del equipo (las de arriba). Solo SUPER_ADMIN: el
// backend responde 403 a cualquier otro, a una llave de API y desde una sesion
// de soporte.
// ---------------------------------------------------------------------------

/** Todas: las de clientes, las del equipo (marcadas, sin poder publicarse) y las huerfanas. */
export function listPlatformAgentTools() {
  return request<AgentToolCatalogItem[]>("/api/platform/agent-tools");
}

/** Una herramienta con sus ultimos cambios. 404 si no existe. */
export function getPlatformAgentTool(key: string) {
  return request<AgentToolDetail>(`/api/platform/agent-tools/${encodeURIComponent(key)}`);
}

/**
 * Deja la herramienta con este estado y exactamente estas categorias. 404 si no
 * hay ninguna implementada con esa clave; 400 si es del equipo, si una categoria
 * no existe o si se pide volver a SIN_PUBLICAR algo publicado. En esos casos no
 * se guarda nada.
 */
export function savePlatformAgentTool(key: string, body: AgentToolCatalogInput) {
  return request<AgentToolDetail>(`/api/platform/agent-tools/${encodeURIComponent(key)}`, {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

/** Las categorias del catalogo, en el orden de la pantalla. */
export function listPlatformAgentToolCategories() {
  return request<AgentToolCategory[]>("/api/platform/agent-tool-categories");
}

// ---------------------------------------------------------------------------
// Herramientas de los agentes de un negocio (fase 3): ficha del negocio,
// pestana "Herramientas de agentes". Solo SUPER_ADMIN, como el catalogo. No
// cambian lo que recibe ningun agente en esta fase.
// ---------------------------------------------------------------------------

function rutaDeHerramientasDelNegocio(businessId: string) {
  return `/api/platform/businesses/${encodeURIComponent(businessId)}/agent-tools`;
}

/** Modo, herencia y cada herramienta publicada con su estado en el negocio. 404 si el negocio no existe. */
export function getPlatformBusinessAgentTools(businessId: string) {
  return request<BusinessAgentTools>(rutaDeHerramientasDelNegocio(businessId));
}

/**
 * Deja habilitadas exactamente estas herramientas. 400 si alguna no vale o falta
 * una obligatoria; 409 (business_agent_tools_changed) si la version es vieja y
 * 409 (agent_tools_inheritance_pending) si la herencia no esta preparada. En
 * esos casos no se guarda nada.
 */
export function savePlatformBusinessAgentTools(businessId: string, body: BusinessAgentToolsInput) {
  return request<BusinessAgentTools>(rutaDeHerramientasDelNegocio(businessId), {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

/** Lo que haria la herencia ahora mismo. No escribe nada. */
export function getPlatformBusinessAgentToolsInheritancePreview(businessId: string) {
  return request<AgentToolInheritancePlan>(`${rutaDeHerramientasDelNegocio(businessId)}/inheritance-preview`);
}

// ---- Los agentes de un negocio desde la plataforma (fase 4). Solo SUPER_ADMIN. ----

function rutaDeAgentesDelNegocio(businessId: string) {
  return `/api/platform/businesses/${encodeURIComponent(businessId)}/agents`;
}

/** Sus agentes con sus propiedades (sin el manual) y el resumen de sus herramientas. */
export function listPlatformBusinessAgents(businessId: string) {
  return request<PlatformAgentSummary[]>(rutaDeAgentesDelNegocio(businessId));
}

export function getPlatformBusinessAgent(businessId: string, agentId: string) {
  return request<PlatformAgentDetail>(`${rutaDeAgentesDelNegocio(businessId)}/${encodeURIComponent(agentId)}`);
}

export function changePlatformAgentTools(businessId: string, agentId: string, body: AgentToolsChange) {
  return request<AgentTools>(`${rutaDeAgentesDelNegocio(businessId)}/${encodeURIComponent(agentId)}/tools`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

/** Que haria la herencia de los agentes de antes. No escribe nada. */
export function getPlatformAgentsInheritancePreview(businessId: string) {
  return request<AgentsInheritancePreview>(`${rutaDeAgentesDelNegocio(businessId)}/tools/inheritance-preview`);
}

/** La ejecuta para todos los pendientes. Repetible y reanudable. 409 si no se puede (sin escribir nada). */
export function runPlatformAgentsInheritance(businessId: string) {
  return request<AgentsInheritanceResult>(`${rutaDeAgentesDelNegocio(businessId)}/tools/inheritance`, {
    method: "POST",
  });
}

// ---------------------------------------------------------------- gobierno de herramientas, fase 5

const GOBIERNO_GLOBAL = "/api/platform/agent-tools/governance";

function rutaDelGobierno(businessId: string) {
  return `/api/platform/businesses/${encodeURIComponent(businessId)}/agent-tools/governance`;
}

/** El estado de todos los negocios. No escribe nada. */
export function getGovernanceOverview() {
  return request<GovernanceOverview>(GOBIERNO_GLOBAL);
}

/** Un paso de la preparacion en unos pocos negocios, confirmado. Nunca pasa a GOBERNADO. */
export function runGovernanceBatch(step: GovernanceStep, businessIds: string[]) {
  return request<GovernanceBatchResult>(`${GOBIERNO_GLOBAL}/batches`, {
    method: "POST",
    body: JSON.stringify({ step, businessIds, confirm: true }),
  });
}

export function getBusinessGovernance(businessId: string) {
  return request<GovernancePreparation>(rutaDelGobierno(businessId));
}

/** 409 si el modo ya no es el que se vio, si la transicion no existe o si faltan requisitos. */
export function changeBusinessGovernanceMode(businessId: string, from: AgentGovernanceMode, to: AgentGovernanceMode) {
  return request<GovernancePreparation>(`${rutaDelGobierno(businessId)}/mode`, {
    method: "PUT",
    body: JSON.stringify({ from, to, confirm: true }),
  });
}

export function listShadowDifferences(businessId: string) {
  return request<ShadowDifference[]>(`${rutaDelGobierno(businessId)}/differences`);
}

/** ESPERADA lleva su motivo y solo vale para administrativas (409 si hay una tecnica o ya cambio). */
export function acknowledgeShadowDifferences(
  businessId: string,
  status: ShadowDifferenceStatus,
  items: ShadowDifferenceKey[],
  note?: string | null,
) {
  return request<{ changed: number }>(`${rutaDelGobierno(businessId)}/differences/acknowledgements`, {
    method: "POST",
    body: JSON.stringify({ status, items, note: note ?? null }),
  });
}

export function listModuleExceptions(businessId: string) {
  return request<ModuleException[]>(`${rutaDelGobierno(businessId)}/module-exceptions`);
}

function rutaDeLaExcepcion(businessId: string, agentId: string, tool: string) {
  return `${rutaDeAgentesDelNegocio(businessId)}/${encodeURIComponent(agentId)}/tools/${encodeURIComponent(tool)}/module-exception`;
}

export function approveModuleException(businessId: string, agentId: string, tool: string) {
  return request<void>(rutaDeLaExcepcion(businessId, agentId, tool), { method: "PUT" });
}

export function revokeModuleException(businessId: string, agentId: string, tool: string) {
  return request<void>(rutaDeLaExcepcion(businessId, agentId, tool), { method: "DELETE" });
}

/** Un agente sin marca de un negocio GOBERNADO, registrado como nuevo (sin opcionales). */
export function registerAgentAsNew(businessId: string, agentId: string) {
  return request<void>(`${rutaDeAgentesDelNegocio(businessId)}/${encodeURIComponent(agentId)}/tools/registration`, {
    method: "POST",
  });
}

/** Las dos cuentas de un agente y lo que recibe hoy. No escribe nada. */
export function getAgentToolResolution(businessId: string, agentId: string) {
  return request<AgentToolResolution>(
    `${rutaDeAgentesDelNegocio(businessId)}/${encodeURIComponent(agentId)}/tools/resolution`,
  );
}

export function runPlatformAgentInheritance(businessId: string, agentId: string) {
  return request<AgentsInheritanceResult>(
    `${rutaDeAgentesDelNegocio(businessId)}/${encodeURIComponent(agentId)}/tools/inheritance`,
    { method: "POST" },
  );
}

/** Prepara la herencia historica. Repetible: lo que ya tiene fila no se toca. 409 en un negocio GOBERNADO. */
export function preparePlatformBusinessAgentToolsInheritance(businessId: string) {
  return request<AgentToolInheritanceResult>(`${rutaDeHerramientasDelNegocio(businessId)}/inheritance`, {
    method: "POST",
  });
}

/**
 * Deja al negocio suspendido, o activo otra vez.
 *
 * Un solo endpoint con el estado final y no un "suspender" y un "reactivar":
 * es el mismo patron que los modulos y el plan, y mandarlo dos veces deja el
 * mismo resultado. Los unicos estados que acepta son ACTIVE y SUSPENDED;
 * PENDING lo pone el backend al dar de alta o al cambiar de proveedor, y
 * pedirlo responde 400.
 *
 * Suspender NO borra nada: ni conversaciones, ni canales, ni el plan, ni las
 * cuentas del equipo. Lo que hace es que el negocio deje de enviar y de
 * recibir hasta que se reactive.
 *
 * El backend responde 403 a cualquiera que no sea SUPER_ADMIN -que es donde
 * vive de verdad el permiso- y 400 al reactivar un negocio que no tiene ningun
 * canal conectado, porque activo sin bandeja seria pintarlo operativo sabiendo
 * que no le puede entrar un mensaje.
 *
 * Devuelve la ficha ya recargada, igual que los otros dos.
 */
export function setBusinessStatus(businessId: string, status: BusinessStatus) {
  return request<BusinessProfile>(`/api/platform/businesses/${businessId}/status`, {
    method: "PUT",
    body: JSON.stringify({ status }),
  });
}

// ---------- Catalogo de planes ----------

/**
 * Los planes de la plataforma.
 *
 * Por defecto solo los que se pueden asignar hoy. La pantalla de
 * administracion pide tambien los retirados: siguen existiendo porque hay
 * negocios que los tienen, y esconderlos ahi seria fingir que no estan.
 *
 * El backend responde 403 a cualquiera que no sea SUPER_ADMIN, que es donde
 * vive de verdad el permiso.
 */
export function listPlans(includeArchived = false) {
  return request<Plan[]>(`/api/platform/plans?includeArchived=${includeArchived}`);
}

/**
 * Los negocios que tienen este plan asignado hoy.
 *
 * Solo asociaciones vigentes: un negocio que estuvo en este plan y se paso a
 * otro no sale, porque cambiar de plan reemplaza y no acumula. Su paso por aqui
 * queda en la bitacora del negocio.
 *
 * Pagina siempre. El backend acota el tamano, asi que un `size` absurdo no
 * puede pedir la tabla entera.
 */
export function listPlanBusinesses(
  planId: string,
  opts: { q?: string; page?: number; size?: number } = {},
) {
  const params = new URLSearchParams({ page: String(opts.page ?? 0) });
  if (opts.q) params.set("q", opts.q);
  if (opts.size) params.set("size", String(opts.size));
  return request<PlanBusinesses>(`/api/platform/plans/${planId}/businesses?${params}`);
}

export function createPlan(body: PlanInput) {
  return request<Plan>("/api/platform/plans", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

/** PUT y no PATCH: viaja el plan completo, que es lo que el formulario tiene. */
export function updatePlan(planId: string, body: PlanInput) {
  return request<Plan>(`/api/platform/plans/${planId}`, {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

/**
 * Retira el plan del catalogo. <b>No lo borra.</b>
 *
 * Es DELETE porque es lo que se quiere decir -"quitame este plan"- pero lo que
 * ocurre es un archivado: la fila se queda y los negocios que lo tienen
 * conservan su plan, sus modulos y su tope. No existe borrado fisico en la API.
 */
export function archivePlan(planId: string) {
  return request<Plan>(`/api/platform/plans/${planId}`, { method: "DELETE" });
}

export function restorePlan(planId: string) {
  return request<Plan>(`/api/platform/plans/${planId}/restore`, { method: "POST" });
}

/**
 * Deja al negocio con este plan, en sustitucion del que tuviera.
 *
 * Solo admite planes activos: el backend responde 409 con un plan retirado,
 * porque si se pudieran seguir asignando, retirarlos no significaria nada.
 *
 * El cambio queda en la bitacora del negocio, firmado como soporte, con el plan
 * anterior y el nuevo. Devuelve la ficha ya recargada.
 */
export function assignBusinessPlan(businessId: string, planId: string) {
  return request<BusinessProfile>(`/api/platform/businesses/${businessId}/plan`, {
    method: "PUT",
    body: JSON.stringify({ planId }),
  });
}

// ---------- El plan del propio negocio (Ajustes) ----------

/**
 * El plan del negocio y los que puede elegir.
 *
 * Es la puerta del cliente, no la de soporte: el backend comprueba que el
 * negocio de la ruta sea el suyo y que tenga MANAGE_SETTINGS, el mismo permiso
 * que abre el resto de Ajustes. Responde 403 si no.
 *
 * Lo que devuelve es mas pequeno que el catalogo del super admin: no dice
 * cuantos negocios tiene cada plan, que es informacion sobre otros clientes.
 */
export function getBusinessPlan(businessId: string) {
  return request<BusinessPlan>(`/api/businesses/${businessId}/plan`);
}

/**
 * Deja al negocio con este plan.
 *
 * <b>No cobra nada.</b> No hay pasarela conectada: guarda cual eligio y deja el
 * cambio en el registro del negocio. El backend rechaza con 409 un plan
 * retirado y con 403 un negocio que no sea el suyo, asi que la pantalla no es
 * la que protege.
 */
export function chooseBusinessPlan(businessId: string, planId: string) {
  return request<BusinessPlan>(`/api/businesses/${businessId}/plan`, {
    method: "PUT",
    body: JSON.stringify({ planId }),
  });
}

/** Estado de la suscripcion Wompi + llave publica para tokenizar la tarjeta. */
export function getPlanSubscription(businessId: string) {
  return request<PlanSubscriptionView>(`/api/businesses/${businessId}/subscription`);
}

/**
 * Activa la suscripcion: fuente de pago + primer cobro + asigna el plan.
 * El cardToken viene del navegador (Wompi); nunca el PAN.
 */
export function startPlanSubscription(
  businessId: string,
  body: {
    planId: string;
    customerEmail: string;
    cardToken: string;
  },
) {
  return request<PlanSubscription>(`/api/businesses/${businessId}/subscription`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

/** Cancela cobros futuros y anula la fuente de pago en Wompi. */
export function cancelPlanSubscription(businessId: string) {
  return request<PlanSubscription>(`/api/businesses/${businessId}/subscription`, {
    method: "DELETE",
  });
}

/** Historial de pagos de la mensualidad, los mas nuevos primero. */
export function getPlanSubscriptionCharges(businessId: string) {
  return request<PlanCharge[]>(`/api/businesses/${businessId}/subscription/charges`);
}

/** Otra tarjeta: fuente nueva y se anula la vieja. Si debe, se cobra ya. */
export function changePlanSubscriptionCard(
  businessId: string,
  body: { cardToken: string; customerEmail?: string },
) {
  return request<PlanSubscription>(`/api/businesses/${businessId}/subscription/card`, {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

/** Cambia el plan desde la siguiente renovacion. */
export function changePlanSubscriptionPlan(businessId: string, planId: string) {
  return request<PlanSubscription>(`/api/businesses/${businessId}/subscription/plan`, {
    method: "PUT",
    body: JSON.stringify({ planId }),
  });
}

/** Superadmin: todas las suscripciones con su estado y el MRR. */
export function listPlatformSubscriptions() {
  return request<PlatformSubscriptions>(`/api/platform/subscriptions`);
}

/** Superadmin: cobra ya (o pregunta a Wompi por el cobro pendiente). */
export function retryPlatformSubscription(id: string) {
  return request<PlatformSubscriptionRow>(`/api/platform/subscriptions/${id}/retry`, {
    method: "POST",
  });
}

/** Superadmin: deja de cobrar y anula la tarjeta en Wompi. */
export function cancelPlatformSubscription(id: string) {
  return request<PlatformSubscriptionRow>(`/api/platform/subscriptions/${id}/cancel`, {
    method: "POST",
  });
}

/** La configuracion de autorizacion de tratamiento de datos del negocio. */
export function getDataConsent(businessId: string) {
  return request<DataConsentSettings>(`/api/businesses/${businessId}/data-consent`);
}

export function saveDataConsent(businessId: string, body: DataConsentInput) {
  return request<DataConsentSettings>(`/api/businesses/${businessId}/data-consent`, {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

// ---------- Categorias del catalogo (arbol padre → hojas) ----------

export function listProductCategories(businessId: string) {
  return request<ProductCategoryNode[]>(`/api/businesses/${businessId}/categories`);
}

export function createProductCategory(
  businessId: string,
  body: { name: string; parentId?: string | null; position?: number },
) {
  return request<ProductCategoryNode>(`/api/businesses/${businessId}/categories`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function updateProductCategory(
  businessId: string,
  categoryId: string,
  body: { name: string; parentId?: string | null; position?: number },
) {
  return request<ProductCategoryNode>(`/api/businesses/${businessId}/categories/${categoryId}`, {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

export function deleteProductCategory(businessId: string, categoryId: string) {
  return request<void>(`/api/businesses/${businessId}/categories/${categoryId}`, { method: "DELETE" });
}

/** Todo el catalogo con la categoria de cada producto, sin fotos. */
export function listProductsWithCategory(businessId: string) {
  return request<ProductoConCategoria[]>(`/api/businesses/${businessId}/categories/products`);
}

/** Pone los productos en la categoria, saliendo de la que tuvieran. */
export function assignProductsToCategory(businessId: string, categoryId: string, productIds: string[]) {
  return request<{ changed: number }>(`/api/businesses/${businessId}/categories/${categoryId}/products`, {
    method: "POST",
    body: JSON.stringify({ productIds }),
  });
}

/** Los retira: de una subcategoria pasan a su principal; de una principal, a sin categoria. */
export function removeProductsFromCategory(businessId: string, categoryId: string, productIds: string[]) {
  return request<{ changed: number }>(`/api/businesses/${businessId}/categories/${categoryId}/products/remove`, {
    method: "POST",
    body: JSON.stringify({ productIds }),
  });
}

// ---------- Colecciones ----------

export function listCollections(businessId: string) {
  return request<ProductCollection[]>(`/api/businesses/${businessId}/collections`);
}

export function createCollection(businessId: string, body: { name: string; description: string }) {
  return request<ProductCollection>(`/api/businesses/${businessId}/collections`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function updateCollection(
  businessId: string,
  collectionId: string,
  body: { name: string; description: string; published: boolean },
) {
  return request<ProductCollection>(`/api/businesses/${businessId}/collections/${collectionId}`, {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

export function setCollectionProducts(businessId: string, collectionId: string, productIds: string[]) {
  return request<ProductCollection>(`/api/businesses/${businessId}/collections/${collectionId}/products`, {
    method: "PUT",
    body: JSON.stringify({ productIds }),
  });
}

export function deleteCollection(businessId: string, collectionId: string) {
  return request<void>(`/api/businesses/${businessId}/collections/${collectionId}`, { method: "DELETE" });
}

export function setProductCollections(businessId: string, productId: string, collectionIds: string[]) {
  return request<string[]>(`/api/businesses/${businessId}/products/${productId}/collections`, {
    method: "PUT",
    body: JSON.stringify({ collectionIds }),
  });
}

// ---------- Prioridades del agente ----------
// Toda escritura devuelve el estado entero que quedo guardado.

export function getCatalogPriorities(businessId: string) {
  return request<CatalogPriorities>(`/api/businesses/${businessId}/catalog-priorities`);
}

/** La marca va en el cuerpo, tal como esta escrita: puede llevar espacios o apostrofos. */
export function setBrandPriority(businessId: string, brand: string, prioritized: boolean) {
  return request<CatalogPriorities>(`/api/businesses/${businessId}/catalog-priorities/brands`, {
    method: "PUT",
    body: JSON.stringify({ brand, prioritized }),
  });
}

export function setProductPriority(businessId: string, productId: string, level: CatalogPriorityLevel) {
  return request<CatalogPriorities>(`/api/businesses/${businessId}/catalog-priorities/products/${productId}`, {
    method: "PUT",
    body: JSON.stringify({ level }),
  });
}

/** Quita la regla propia del producto: vuelve a heredar de su marca. */
export function clearProductPriority(businessId: string, productId: string) {
  return request<CatalogPriorities>(`/api/businesses/${businessId}/catalog-priorities/products/${productId}`, {
    method: "DELETE",
  });
}

/**
 * El catalogo ENTERO, con todas sus fotos firmadas. Con The Body Shop son
 * 3,6 MB: para pintar una tabla, el detalle o el Inicio usar
 * listProductsPage, getProduct o getProductSummary.
 */
export function listProducts(businessId: string) {
  return request<Product[]>(`/api/businesses/${businessId}/products`);
}

/**
 * Los filtros de la tabla de Productos, con los mismos valores que sus
 * selectores. Vacio o "all" = sin filtrar.
 */
export interface FiltroDeCatalogo {
  q?: string;
  /** all | published | hidden */
  publicacion?: string;
  /** all | con-stock | pocas | agotado | sin-control | con-control | disponible */
  stock?: string;
  marca?: string;
  /** "Nombre=Valor" */
  atributo?: string;
  categoria?: string;
  /** Id de la coleccion. */
  coleccion?: string;
  /** name-asc | name-desc | price-asc | price-desc | stock-asc */
  orden?: string;
  /** all | normal | kits | kit | combo (V307) */
  tipo?: string;
}

/** Solo lo que filtra: un "all" o un vacio no viaja. */
export function parametrosDeCatalogo(filtro: FiltroDeCatalogo, pagina?: { page: number; size: number }) {
  const params = new URLSearchParams();
  for (const [clave, valor] of Object.entries(filtro)) {
    const limpio = typeof valor === "string" ? valor.trim() : "";
    if (limpio && limpio !== "all") params.set(clave, limpio);
  }
  if (pagina) {
    params.set("page", String(pagina.page));
    params.set("size", String(pagina.size));
  }
  return params;
}

/** Una pagina de la tabla, filtrada, ordenada y recortada en la base. */
export function listProductsPage(
  businessId: string,
  filtro: FiltroDeCatalogo,
  pagina: { page: number; size: number },
) {
  return request<ProductPage>(
    `/api/businesses/${businessId}/products/page?${parametrosDeCatalogo(filtro, pagina)}`,
  );
}

/** Los ids de todo lo que cumple el filtro: "seleccionar todos", que abarca varias paginas. */
export function listProductIds(businessId: string, filtro: FiltroDeCatalogo) {
  return request<string[]>(`/api/businesses/${businessId}/products/ids?${parametrosDeCatalogo(filtro)}`);
}

/** Conteos, 5 recientes y 3 en la tienda: lo que pinta el Inicio. */
export function getProductSummary(businessId: string) {
  return request<ProductSummary>(`/api/businesses/${businessId}/products/summary`);
}

/** Categorias, marcas y atributos en uso. */
export function getProductFacets(businessId: string) {
  return request<ProductFacets>(`/api/businesses/${businessId}/products/facets`);
}

/** Uno. 404 si no existe o no es de este negocio. */
/** Un componente de un kit en su ficha (V307). */
export interface ComponenteDelKit {
  posicion: number;
  productoId: string | null;
  titulo: string | null;
  cantidad: number;
  luciaId: number | null;
  codigo: string | null;
  barras: string | null;
  nombreEnLucia: string | null;
  /** CODIGO_Y_BARRAS | CODIGO_Y_NOMBRE | MANUAL | PENDIENTE */
  metodo: string;
  detalle: string | null;
  activo: boolean;
  publicado: boolean;
  existencias: number | null;
  sinControl: boolean;
  /** No alcanza para una unidad en ninguna ubicacion. */
  limita: boolean;
}

/** La ficha de un kit o combo: composicion, estado y unidades por ubicacion (V307). */
export interface FichaDelKit {
  productoId: string;
  tipo: "KIT" | "COMBO";
  /** COMPLETA | INCOMPLETA | SIN_COMPONENTES | PENDIENTE */
  estado: string;
  huella: string | null;
  luciaId: number | null;
  ultimaImportacion: string | null;
  vistoEn: string | null;
  vendible: boolean;
  motivo: string | null;
  detalle: string | null;
  /** Si el negocio tiene la venta de kits habilitada (modulo KITS). */
  habilitado: boolean;
  disponible: number;
  porUbicacion: { ubicacionId: string; nombre: string; unidades: number }[];
  componentes: ComponenteDelKit[];
  inconsistencias: string[];
}

/** La ficha del kit, o null si el producto no es un kit. */
export async function getProductKit(businessId: string, productId: string): Promise<FichaDelKit | null> {
  try {
    return await request<FichaDelKit>(`/api/businesses/${businessId}/products/${productId}/kit`);
  } catch (e) {
    if (e instanceof BackendError && e.status === 404) return null;
    throw e;
  }
}

export function getProduct(businessId: string, productId: string) {
  return request<Product>(`/api/businesses/${businessId}/products/${productId}`);
}

export function createProduct(businessId: string, body: ProductInput) {
  return request<Product>(`/api/businesses/${businessId}/products`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function updateProduct(businessId: string, productId: string, body: ProductInput) {
  return request<Product>(`/api/businesses/${businessId}/products/${productId}`, {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

/**
 * Lo que dejaria updateProduct con este mismo cuerpo, sin guardar: el precio
 * y la promocion que quedarian, calculados por el servidor, o el mismo error
 * que daria guardar (409 PROMOCION_INVALIDADA_POR_PRECIO...).
 */
export function simulateProduct(businessId: string, productId: string, body: ProductInput) {
  return request<Product>(`/api/businesses/${businessId}/products/${productId}/simulation`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

/** Lo mismo para un producto que todavia no existe: lo que dejaria createProduct, sin crear nada. */
export function simulateNewProduct(businessId: string, body: ProductInput) {
  return request<Product>(`/api/businesses/${businessId}/products/simulation`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

/** Si el negocio puede activar promociones, y por que no (modulo Tienda, tienda externa, sitio con IA). */
export function getPromotionAvailability(businessId: string) {
  return request<DisponibilidadDePromociones>(`/api/businesses/${businessId}/products/promotions/availability`);
}

// ---------------------------------------------------------------- Tienda > Promociones (V270)

// ---- Tienda > Condiciones comerciales (Fase 2, V296) ----

function rutaDeCondiciones(businessId: string, resto = "") {
  return `/api/businesses/${businessId}/commercial-conditions${resto}`;
}

/** El programa mayorista abierto del negocio (Fase 3): como esta y con que condicion cotiza. */
export function getWholesaleProgram(businessId: string) {
  return request<WholesaleProgram>(`/api/businesses/${businessId}/wholesale-program`);
}

/** `enabled` sin enviar = no se toca el encendido. */
export function updateWholesaleProgram(
  businessId: string,
  cambios: { customerTypeId: string | null; commercialConditionId: string | null; enabled?: boolean },
) {
  return request<WholesaleProgram>(`/api/businesses/${businessId}/wholesale-program`, {
    method: "PUT",
    body: JSON.stringify(cambios),
  });
}

export function listCommercialConditions(businessId: string) {
  return request<CommercialCondition[]>(rutaDeCondiciones(businessId));
}

/** Los tipos de cliente para elegir la audiencia, con el permiso de condiciones (sin el de Clientes). */
export function getCommercialConditionOptions(businessId: string) {
  return request<{ customerTypes: CustomerTypeOption[] }>(rutaDeCondiciones(businessId, "/options"));
}

export function createCommercialCondition(businessId: string, condition: CommercialConditionRequest) {
  return request<CommercialCondition>(rutaDeCondiciones(businessId), {
    method: "POST",
    body: JSON.stringify(condition),
  });
}

/** Con la version que se leyo: si otro la cambio, 409 CONDITION_OUTDATED. */
export function updateCommercialCondition(
  businessId: string,
  id: string,
  condition: CommercialConditionRequest,
  version: number,
) {
  return request<CommercialCondition>(rutaDeCondiciones(businessId, `/${id}`), {
    method: "PUT",
    body: JSON.stringify({ condition, version }),
  });
}

export function setCommercialConditionStatus(businessId: string, id: string, active: boolean, version: number) {
  return request<CommercialCondition>(rutaDeCondiciones(businessId, `/${id}/status`), {
    method: "POST",
    body: JSON.stringify({ active, version }),
  });
}

/** El calculo del servidor, el mismo que el del pedido. No guarda nada. */
export function previewCommercialCondition(
  businessId: string,
  vista: {
    conditionId?: string | null;
    draft?: CommercialConditionRequest | null;
    customerId?: string | null;
    eligibleSubtotalCents?: number | null;
  },
) {
  return request<CommercialConditionPreview>(rutaDeCondiciones(businessId, "/preview"), {
    method: "POST",
    body: JSON.stringify(vista),
  });
}

function rutaDePromociones(businessId: string, resto = "") {
  return `/api/businesses/${businessId}/promotions${resto}`;
}

export function listPromotions(businessId: string, filtros: { q?: string; status?: string } = {}) {
  const q = new URLSearchParams();
  if (filtros.q) q.set("q", filtros.q);
  if (filtros.status) q.set("status", filtros.status);
  const s = q.toString();
  return request<Promotion[]>(rutaDePromociones(businessId, s ? `?${s}` : ""));
}

export function getPromotion(businessId: string, promotionId: string) {
  return request<PromotionDetail>(rutaDePromociones(businessId, `/${promotionId}`));
}

export function getPromotionOptions(businessId: string) {
  return request<PromotionOptions>(rutaDePromociones(businessId, "/options"));
}

export function getPromotionCatalog(businessId: string, filtros: CatalogFilters, page: number, size: number) {
  const q = new URLSearchParams({ page: String(page), size: String(size) });
  for (const [clave, valor] of Object.entries(filtros)) {
    if (valor !== undefined && valor !== null && valor !== "") q.set(clave, String(valor));
  }
  return request<PromotionCatalogPage>(rutaDePromociones(businessId, `/catalog?${q}`));
}

export function reviewPromotion(businessId: string, promotionId: string | null, change: PromotionChange) {
  return request<PromotionReview>(rutaDePromociones(businessId, "/review"), {
    method: "POST",
    body: JSON.stringify({ promotionId, change }),
  });
}

export function createPromotion(businessId: string, change: PromotionChange, resolution: PromotionResolution | null) {
  return request<PromotionSaveResult>(rutaDePromociones(businessId), {
    method: "POST",
    body: JSON.stringify({ change, resolution }),
  });
}

export function updatePromotion(
  businessId: string,
  promotionId: string,
  change: PromotionChange,
  resolution: PromotionResolution | null,
) {
  return request<PromotionSaveResult>(rutaDePromociones(businessId, `/${promotionId}`), {
    method: "PUT",
    body: JSON.stringify({ change, resolution }),
  });
}

export function deletePromotion(businessId: string, promotionId: string) {
  return request<void>(rutaDePromociones(businessId, `/${promotionId}`), { method: "DELETE" });
}

export function publishProduct(businessId: string, productId: string, published: boolean) {
  return request<Product>(`/api/businesses/${businessId}/products/${productId}/published`, {
    method: "PUT",
    body: JSON.stringify({ published }),
  });
}

export type AccionEnLote = "PUBLICAR" | "OCULTAR" | "ELIMINAR";

export interface ResultadoEnLote {
  hechos: number;
  fallidos: { productId: string; motivo: string }[];
}

/** Publicar, ocultar o eliminar varios a la vez. El backend acepta hasta 500 por llamada. */
export function productosEnLote(businessId: string, accion: AccionEnLote, ids: string[]) {
  return request<ResultadoEnLote>(`/api/businesses/${businessId}/products/bulk`, {
    method: "POST",
    body: JSON.stringify({ accion, ids }),
  });
}

export function deleteProduct(businessId: string, productId: string) {
  return request<void>(`/api/businesses/${businessId}/products/${productId}`, {
    method: "DELETE",
  });
}

/**
 * La tienda publica. Sin sesion a proposito: la abre un comprador con el
 * enlace, y pedir token aqui haria que la pagina no cargue para nadie.
 */
/**
 * La IA arma la pagina con el catalogo real del negocio.
 *
 * Devuelve el MISMO JSON que guarda el editor, asi que lo generado se sigue
 * editando arrastrando como cualquier otra pagina. No guarda nada: la
 * propuesta se le ensena al dueno y el decide.
 */
export function generarLayoutTienda(businessId: string, pedido: string) {
  return request<{ layout: string | null }>(
    `/api/businesses/${businessId}/storefront/theme/layout/generar`,
    { method: "POST", body: JSON.stringify({ pedido }) },
  );
}

export function getStorefront(slug: string) {
  return request<Storefront>(`/api/tiendas/${encodeURIComponent(slug)}`, { auth: false });
}

/**
 * Un pedido de la tienda publica, por su token. Sin sesion: es lo que ve el
 * cliente en la pagina de gracias despues de pagar.
 */
export function getPublicOrder(slug: string, publicToken: string) {
  return request<PublicOrder>(
    `/api/tiendas/${encodeURIComponent(slug)}/pedidos/${encodeURIComponent(publicToken)}`,
    { auth: false },
  );
}

/**
 * El cliente volvio de la pasarela con el id de su transaccion (Wompi lo
 * agrega como `?id=`). El backend le pregunta a la pasarela y, si el pago es
 * de este pedido, lo deja pagado aunque el webhook no haya llegado.
 */
export function confirmPublicOrder(slug: string, publicToken: string, transaccion: string) {
  return request<PublicOrder>(
    `/api/tiendas/${encodeURIComponent(slug)}/pedidos/${encodeURIComponent(publicToken)}/confirmar?transaccion=${encodeURIComponent(transaccion)}`,
    { auth: false, method: "POST" },
  );
}

// ---------- Pedidos (panel) ----------

/** Los pedidos del negocio, del mas reciente al mas viejo. */
export function listOrders(businessId: string, filtro: { status?: OrderStatus; q?: string } = {}) {
  const params = new URLSearchParams();
  if (filtro.status) params.set("status", filtro.status);
  if (filtro.q?.trim()) params.set("q", filtro.q.trim());
  const query = params.toString();
  return request<Order[]>(`/api/businesses/${businessId}/orders${query ? `?${query}` : ""}`);
}

export function getOrder(businessId: string, orderId: string) {
  return request<Order>(`/api/businesses/${businessId}/orders/${orderId}`);
}

/** Los pedidos VINCULADOS a un cliente del registro (V295), el mas reciente primero; no los de su telefono escrito. */
export function listCustomerOrders(businessId: string, customerId: string) {
  return request<Order[]>(`/api/businesses/${businessId}/orders?customerId=${encodeURIComponent(customerId)}`);
}

/**
 * Vincula a mano un pedido sin cliente a un cliente del registro (V295). 409 si ya es de otro cliente; repetir con
 * el mismo no cambia nada.
 */
// ---- Tienda > Pedidos > Crear pedido (Fase 3A) ----

/** Productos publicados para armar un pedido desde el panel (POST_PEDIDOS). Precio informativo. */
export function getPanelOrderCatalog(businessId: string, q: string, page = 0) {
  const params = new URLSearchParams({ page: String(page) });
  if (q.trim()) params.set("q", q.trim());
  return request<PanelCatalogPage>(`/api/businesses/${businessId}/orders/panel/catalog?${params}`);
}

/** La cotizacion del servidor para ese cliente del registro. No guarda nada. */
export function quotePanelOrder(businessId: string, customerId: string, items: { productId: string; quantity: number }[]) {
  return request<PanelQuote>(`/api/businesses/${businessId}/orders/panel/quote`, {
    method: "POST",
    body: JSON.stringify({ customerId, items }),
  });
}

/** Crea el pedido PENDING con lo cotizado. 409 TOTAL_CAMBIO (con la cotizacion de ahora en el cuerpo) si cambio algo. */
export function createPanelOrder(
  businessId: string,
  pedido: {
    customerId: string;
    items: { productId: string; quantity: number }[];
    quoteToken: string;
    idempotencyKey: string;
    shippingDestination: string | null;
    address: string | null;
    notes: string | null;
  },
) {
  return request<Order>(`/api/businesses/${businessId}/orders/panel`, {
    method: "POST",
    body: JSON.stringify(pedido),
  });
}

export function linkOrderCustomer(businessId: string, orderId: string, customerId: string, reason: string | null) {
  return request<Order>(`/api/businesses/${businessId}/orders/${orderId}/customer`, {
    method: "POST",
    body: JSON.stringify({ customerId, reason }),
  });
}

/**
 * Cambia el estado de un pedido: FULFILLED o CANCELLED. Confirmar un pago ya no va por aqui (el backend lo rechaza):
 * es {@link confirmOrderPayment}, con su evidencia (bloque 01 de pagos).
 */
export function setOrderStatus(
  businessId: string,
  orderId: string,
  status: Extract<OrderStatus, "FULFILLED" | "CANCELLED">,
) {
  return request<Order>(`/api/businesses/${businessId}/orders/${orderId}/status`, {
    method: "POST",
    body: JSON.stringify({ status }),
  });
}

/** En que va el pago de un pedido: comprobantes, confirmacion, total por aceptar y avisos (bloque 01 de pagos). */
export function getOrderPayment(businessId: string, orderId: string) {
  return request<OrderPayment>(`/api/businesses/${businessId}/orders/${orderId}/payment`);
}

/** Lo que registra quien confirma el pago a mano. `verified`: declara que verifico que el dinero llego. */
export interface ConfirmOrderPaymentInput {
  method: ManualPaymentMethod;
  amountReceivedCents: number;
  reference?: string | null;
  proofId?: string | null;
  alternativeEvidence?: string | null;
  note?: string | null;
  verified: boolean;
  /** Quien confirma reviso que la referencia, ya usada en otro pedido, es otra transaccion (pide nota). */
  referenceReuseReviewed?: boolean;
}

/** Confirma el pago con evidencia (CONFIRM_PAGO_PEDIDOS): descuenta el inventario y avisa al cliente. */
export function confirmOrderPayment(businessId: string, orderId: string, input: ConfirmOrderPaymentInput) {
  return request<OrderPayment>(`/api/businesses/${businessId}/orders/${orderId}/payment/confirm`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

/** Rechaza un comprobante en validacion (CONFIRM_PAGO_PEDIDOS). El pedido sigue pendiente; la nota es interna. */
export function rejectPaymentProof(
  businessId: string,
  orderId: string,
  proofId: string,
  reason: PaymentRejectionReason,
  note: string | null,
) {
  return request<OrderPayment>(
    `/api/businesses/${businessId}/orders/${orderId}/payment/proofs/${proofId}/reject`,
    { method: "POST", body: JSON.stringify({ reason, note }) },
  );
}

/**
 * Vuelve a intentar un aviso al cliente que no salio (PUT_PEDIDOS). No toca el pago, el inventario ni Lucia: solo el
 * mensaje.
 */
export function retryOrderNotice(businessId: string, orderId: string, event: OrderCustomerNotice["event"]) {
  return request<OrderPayment>(
    `/api/businesses/${businessId}/orders/${orderId}/payment/notices/${event}/retry`,
    { method: "POST" },
  );
}

/** Las plantillas de WhatsApp de cada aviso del pedido (GET_CONFIG_TIENDA). */
export function getOrderNoticeTemplates(businessId: string) {
  return request<OrderNoticeTemplate[]>(`/api/businesses/${businessId}/orders/notice-templates`);
}

/** Elige la plantilla de un aviso (PUT_CONFIG_TIENDA): aprobada, de utilidad y con los parametros del aviso. */
export function setOrderNoticeTemplate(
  businessId: string,
  event: OrderCustomerNotice["event"],
  name: string,
  language: string | null,
) {
  return request<OrderNoticeTemplate[]>(`/api/businesses/${businessId}/orders/notice-templates/${event}`, {
    method: "PUT",
    body: JSON.stringify({ name, language }),
  });
}

/** Quita la plantilla de un aviso (PUT_CONFIG_TIENDA). */
export function removeOrderNoticeTemplate(businessId: string, event: OrderCustomerNotice["event"]) {
  return request<OrderNoticeTemplate[]>(`/api/businesses/${businessId}/orders/notice-templates/${event}`, {
    method: "DELETE",
  });
}

/** Un enlace firmado y corto para ver el archivo de un comprobante (CONFIRM_PAGO_PEDIDOS). */
export function getPaymentProofUrl(businessId: string, orderId: string, proofId: string) {
  return request<{ url: string }>(
    `/api/businesses/${businessId}/orders/${orderId}/payment/proofs/${proofId}/file`,
  );
}

/**
 * Fija el envio de un pedido pendiente que quedo "por confirmar" (o lo corrige).
 * El backend vuelve a sumar el total.
 */
export function setOrderShipping(businessId: string, orderId: string, shippingCents: number) {
  return request<Order>(`/api/businesses/${businessId}/orders/${orderId}/shipping`, {
    method: "POST",
    body: JSON.stringify({ shippingCents }),
  });
}

/**
 * Cierra a mano el faltante de un producto de un pedido pagado: FILL lo
 * despacha ahora (descuenta lo que falta del stock, que tiene que alcanzar);
 * WAIVE lo cierra sin despachar y pide la nota. Devuelve el pedido como quedo.
 */
export function resolveOrderShortfall(
  businessId: string,
  orderId: string,
  productId: string,
  action: "FILL" | "WAIVE",
  note: string | null,
) {
  return request<Order>(
    `/api/businesses/${businessId}/orders/${orderId}/shortfalls/${productId}/resolve`,
    { method: "POST", body: JSON.stringify({ action, note }) },
  );
}

// ---------- Tarifas de envio ----------

/** Las tarifas de envio del negocio, en el orden en que las dejo. */
export function listShippingRates(businessId: string) {
  return request<ShippingRate[]>(`/api/businesses/${businessId}/shipping-rates`);
}

/** Reemplaza la tabla entera; una fila que no vale rechaza el cambio completo. */
export function saveShippingRates(businessId: string, rates: ShippingRateInput[]) {
  return request<ShippingRate[]>(`/api/businesses/${businessId}/shipping-rates`, {
    method: "PUT",
    body: JSON.stringify({ rates }),
  });
}

/**
 * Ventas de hoy, los ultimos 7 dias y el mes (cada una contra su tramo anterior
 * a la misma hora) y los pendientes de pago por antiguedad. Una sola definicion
 * para el inicio de la Tienda, Finanzas y el inicio del negocio.
 */
export function getSalesOverview(businessId: string) {
  return request<SalesOverview>(`/api/businesses/${businessId}/sales/overview`);
}

/** La evolucion diaria de los ultimos `days` dias, en dias de Colombia. */
export function getSalesDaily(businessId: string, days = 30) {
  return request<SalesDaily>(`/api/businesses/${businessId}/sales/daily?days=${days}`);
}

// ---------- Analitica de la Fase 3 ----------

/** Los filtros de la URL de la analitica; los vacios no se mandan. */
function filtrosDeAnalitica(filtros: Record<string, string | number | null | undefined>) {
  const q = new URLSearchParams();
  for (const [clave, valor] of Object.entries(filtros)) {
    if (valor !== null && valor !== undefined && valor !== "") q.set(clave, String(valor));
  }
  return q.toString();
}

const analitica = (businessId: string) => `/api/businesses/${businessId}/analytics`;

/** Las atenciones de los agentes: desenlaces, tiempos, herramientas y, con permiso, costos. */
export function getAgentsAnalytics(
  businessId: string,
  f: { days: number; agentId?: string | null; channelId?: string | null },
) {
  return request<AgentsAnalytics>(`${analitica(businessId)}/agents?${filtrosDeAnalitica(f)}`);
}

/** El detalle de las atenciones, de la mas reciente a la mas antigua. */
export function getAgentExecutions(
  businessId: string,
  f: {
    days: number;
    agentId?: string | null;
    channelId?: string | null;
    group?: AttentionGroup | null;
    page?: number;
    size?: number;
  },
) {
  return request<AnalyticsPage<AgentExecutionRow>>(
    `${analitica(businessId)}/agents/executions?${filtrosDeAnalitica(f)}`,
  );
}

/** Conversaciones, transiciones, cierres, derivaciones, quien habla y la carga por hora. */
export function getAttentionAnalytics(businessId: string, f: { days: number; channelId?: string | null }) {
  return request<AttentionAnalytics>(`${analitica(businessId)}/attention?${filtrosDeAnalitica(f)}`);
}

/** Ventas, ingresos y, con permiso de costos, margen; en una sola moneda. */
export function getCommerceAnalytics(businessId: string, f: { days: number; currency?: string | null }) {
  return request<CommerceAnalytics>(`${analitica(businessId)}/commerce?${filtrosDeAnalitica(f)}`);
}

/** Los productos vendidos, de mas a menos ingresos. */
export function getCommerceProducts(
  businessId: string,
  f: { days: number; currency?: string | null; page?: number; size?: number },
) {
  return request<AnalyticsPage<CommerceProductRow>>(
    `${analitica(businessId)}/commerce/products?${filtrosDeAnalitica(f)}`,
  );
}

/** Entradas, salidas, sobreventas, faltantes y la evolucion del stock que se lleva. */
export function getInventoryAnalytics(businessId: string, f: { days: number; productId?: string | null }) {
  return request<InventoryAnalytics>(`${analitica(businessId)}/inventory?${filtrosDeAnalitica(f)}`);
}

// ---------------------------------------------------------------- inventario de la Tienda (Fase 1-2)

const inventario = (businessId: string) => `/api/businesses/${businessId}/inventory`;

/** Quien manda sobre el stock, el aviso de pocas y cuantos productos hay en cada estado. */
export function getInventoryState(businessId: string) {
  return request<import("@/types").InventoryState>(inventario(businessId));
}

/**
 * @param stockControl vender solo con existencias; sin pasarlo queda como estaba
 * @param consulta     la consulta de stock con un asesor (V310); sin pasarla queda como estaba
 */
export function updateInventorySettings(
  businessId: string,
  lowStockThreshold: number,
  stockControl?: boolean,
  consulta?: { activa: boolean; maximo: number | null },
) {
  return request<import("@/types").InventoryState>(`${inventario(businessId)}/settings`, {
    method: "PUT",
    body: JSON.stringify({
      lowStockThreshold,
      stockControl,
      ...(consulta ? { agentStockCheck: consulta.activa, agentStockCheckMax: consulta.maximo } : {}),
    }),
  });
}

/**
 * Una entrada, salida o conteo. La llave hace que la misma operacion (un doble
 * clic, un reintento) no se registre dos veces.
 */
export function registerInventoryOperation(
  businessId: string,
  operacion: {
    type: import("@/types").TipoDeOperacion;
    productId: string;
    quantity: number;
    cause?: string | null;
    note?: string | null;
    seenStock?: number | null;
    locationId?: string | null;
  },
  llave: string,
) {
  return request<import("@/types").InventoryOperationResult>(`${inventario(businessId)}/operations`, {
    method: "POST",
    headers: { "Idempotency-Key": llave },
    body: JSON.stringify(operacion),
  });
}

/** Empieza a llevar el stock de varios productos con su primer conteo. */
export function startTrackingStock(
  businessId: string,
  items: { productId: string; quantity: number }[],
  note: string | null,
  llave: string,
) {
  return request<import("@/types").InventoryOperationResult[]>(`${inventario(businessId)}/tracking`, {
    method: "POST",
    headers: { "Idempotency-Key": llave },
    body: JSON.stringify({ items, note }),
  });
}

export function stopTrackingStock(businessId: string, productId: string) {
  return request<import("@/types").InventoryOperationResult>(`${inventario(businessId)}/tracking/${productId}`, {
    method: "DELETE",
  });
}

export function getProductThreshold(businessId: string, productId: string) {
  return request<import("@/types").ProductThreshold>(`${inventario(businessId)}/products/${productId}/threshold`);
}

/** @param threshold null = usa el del negocio */
export function setProductThreshold(businessId: string, productId: string, threshold: number | null) {
  return request<import("@/types").ProductThreshold>(`${inventario(businessId)}/products/${productId}/threshold`, {
    method: "PUT",
    body: JSON.stringify({ threshold }),
  });
}

/** Todo el historial de movimientos (sin limite de fechas), del mas reciente al mas antiguo. */
export function getInventoryMovements(
  businessId: string,
  f: { productId?: string | null; locationId?: string | null; reason?: string | null; page?: number; size?: number },
) {
  const params = new URLSearchParams();
  if (f.productId) params.set("productId", f.productId);
  if (f.locationId) params.set("locationId", f.locationId);
  if (f.reason) params.set("reason", f.reason);
  params.set("page", String(f.page ?? 0));
  params.set("size", String(f.size ?? 25));
  return request<AnalyticsPage<StockMovementRow>>(`${inventario(businessId)}/movements?${params}`);
}

// ---------------------------------------------------------------- ubicaciones y traslados (Fase 3)

export function getStockLocations(businessId: string) {
  return request<import("@/types").UbicacionesDelNegocio>(`${inventario(businessId)}/locations`);
}

/** Lo que se manda al crear o cambiar una ubicacion. */
export interface DatosDeUbicacion {
  name: string;
  kind: import("@/types").TipoDeUbicacion;
  branchId?: string | null;
  sellsOnline?: boolean | null;
  dispatchPriority?: number | null;
  active?: boolean | null;
}

/** Empieza a llevar el stock por ubicacion: crea la principal y le pasa lo que hay. */
export function enableStockLocations(businessId: string, principal: DatosDeUbicacion) {
  return request<import("@/types").UbicacionDeInventario>(`${inventario(businessId)}/locations/enable`, {
    method: "POST",
    body: JSON.stringify(principal),
  });
}

export function createStockLocation(businessId: string, datos: DatosDeUbicacion) {
  return request<import("@/types").UbicacionDeInventario>(`${inventario(businessId)}/locations`, {
    method: "POST",
    body: JSON.stringify(datos),
  });
}

export function updateStockLocation(businessId: string, id: string, datos: DatosDeUbicacion) {
  return request<import("@/types").UbicacionDeInventario>(`${inventario(businessId)}/locations/${id}`, {
    method: "PUT",
    body: JSON.stringify(datos),
  });
}

export function setPrincipalStockLocation(businessId: string, id: string) {
  return request<import("@/types").UbicacionDeInventario>(`${inventario(businessId)}/locations/${id}/principal`, {
    method: "POST",
  });
}

export function getProductsInLocation(businessId: string, id: string, f: { q?: string; page?: number; size?: number }) {
  const params = new URLSearchParams();
  if (f.q?.trim()) params.set("q", f.q.trim());
  params.set("page", String(f.page ?? 0));
  params.set("size", String(f.size ?? 25));
  return request<import("@/types").PaginaDeInventario<import("@/types").ProductoEnUbicacion>>(
    `${inventario(businessId)}/locations/${id}/products?${params}`,
  );
}

export function getProductStockByLocation(businessId: string, productId: string) {
  return request<import("@/types").ExistenciasDelProducto>(`${inventario(businessId)}/products/${productId}/locations`);
}

export function transferStock(
  businessId: string,
  traslado: { fromLocationId: string; toLocationId: string; lines: { productId: string; quantity: number }[]; note?: string | null },
  llave: string,
) {
  return request<import("@/types").TrasladoDeInventario>(`${inventario(businessId)}/transfers`, {
    method: "POST",
    headers: { "Idempotency-Key": llave },
    body: JSON.stringify(traslado),
  });
}

export function getStockTransfers(businessId: string, page = 0, size = 25) {
  return request<import("@/types").PaginaDeInventario<import("@/types").TrasladoDeInventario>>(
    `${inventario(businessId)}/transfers?page=${page}&size=${size}`,
  );
}

// ---------------------------------------------------------------- importar existencias (Fase 3)

/** 1. Que columnas trae el Excel y que se propone para cada una. */
export function inspectInventoryImport(businessId: string, file: File) {
  const body = new FormData();
  body.append("file", file);
  return enviarFormulario<import("@/types").EstructuraDelExcel>(
    `${inventario(businessId)}/imports/inspect`, body, "No se pudo leer el Excel",
  );
}

/** 2. Lo que haria con este mapeo, sin escribir nada. */
export function previewInventoryImport(businessId: string, file: File, mapeo: import("@/types").MapeoDeImportacion) {
  const body = new FormData();
  body.append("file", file);
  body.append("mapping", JSON.stringify(mapeo));
  return enviarFormulario<import("@/types").PlanDeImportacion>(
    `${inventario(businessId)}/imports/preview`, body, "No se pudo revisar el Excel",
  );
}

/** 3. Aplica exactamente lo revisado (la huella del plan), una vez por llave. */
export function applyInventoryImport(
  businessId: string,
  file: File,
  mapeo: import("@/types").MapeoDeImportacion,
  plan: string,
  llave: string,
) {
  const body = new FormData();
  body.append("file", file);
  body.append("mapping", JSON.stringify(mapeo));
  body.append("plan", plan);
  return enviarFormulario<import("@/types").RegistroDeImportacion>(
    `${inventario(businessId)}/imports/apply`, body, "No se pudo importar el Excel", { "Idempotency-Key": llave },
  );
}

export function getInventoryImports(businessId: string, page = 0, size = 25) {
  return request<import("@/types").PaginaDeInventario<import("@/types").RegistroDeImportacion>>(
    `${inventario(businessId)}/imports?page=${page}&size=${size}`,
  );
}

export function revertInventoryImport(businessId: string, id: string) {
  return request<import("@/types").ReversionDeImportacion>(`${inventario(businessId)}/imports/${id}/revert`, {
    method: "POST",
  });
}

/** El reporte (CSV) de lo que no se importo. */
export async function getInventoryImportReport(businessId: string, id: string): Promise<string> {
  const session = await getSession();
  if (!session) throw new BackendError(401, "no_session", "Sesion no iniciada");
  let response: Response;
  try {
    response = await alBackend(`${BASE_URL}${inventario(businessId)}/imports/${id}/report`, {
      headers: { Authorization: `Bearer ${session.token}` },
      cache: "no-store",
    });
  } catch {
    throw new BackendError(503, "backend_unreachable", "No se pudo contactar el servidor");
  }
  if (!response.ok) throw new BackendError(response.status, "report_failed", "No se pudo descargar el reporte");
  return await response.text();
}

/** El historial de movimientos de stock, del mas reciente al mas antiguo. */
export function getStockMovements(
  businessId: string,
  f: { days: number; productId?: string | null; reason?: string | null; page?: number; size?: number },
) {
  return request<AnalyticsPage<StockMovementRow>>(
    `${analitica(businessId)}/inventory/movements?${filtrosDeAnalitica(f)}`,
  );
}

/** Tiempos de resolucion de PQRS y pendientes por antiguedad, sobre todos los casos. */
export function getPqrsMetrics(businessId: string, days = 90) {
  return request<PqrsMetrics>(`/api/businesses/${businessId}/pqrs/metrics?days=${days}`);
}

/** Como terminaron las reservas pasadas y cuantas registro el agente. */
export function getReservationMetrics(businessId: string, days = 30) {
  return request<ReservationMetrics>(`/api/businesses/${businessId}/reservations/metrics?days=${days}`);
}

export function getStorefrontTheme(businessId: string) {
  return request<StorefrontTheme>(`/api/businesses/${businessId}/storefront/theme`);
}

export function saveStorefrontTheme(businessId: string, body: StorefrontThemeInput) {
  return request<StorefrontTheme>(`/api/businesses/${businessId}/storefront/theme`, {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

export async function uploadStorefrontHero(businessId: string, file: File) {
  return multipart<StorefrontTheme>(
    `/api/businesses/${businessId}/storefront/theme/portada`,
    file,
  );
}

/**
 * Sube una foto para un bloque de la pagina.
 *
 * Devuelve la clave ademas del enlace: es la clave lo que se guarda en el
 * layout, porque el enlace firmado caduca y la clave no.
 */
export async function uploadStorefrontImage(businessId: string, file: File) {
  return multipart<{ clave: string; url: string }>(
    `/api/businesses/${businessId}/storefront/theme/imagenes`,
    file,
  );
}

export function removeStorefrontHero(businessId: string) {
  return request<StorefrontTheme>(`/api/businesses/${businessId}/storefront/theme/portada`, {
    method: "DELETE",
  });
}

export function saveStorefrontLayout(businessId: string, layout: string) {
  return request<StorefrontTheme>(`/api/businesses/${businessId}/storefront/theme/layout`, {
    method: "PUT",
    body: JSON.stringify({ layout }),
  });
}

export function downloadProductImportTemplate(businessId: string) {
  return `${BASE_URL}/api/businesses/${businessId}/products/import/template`;
}

/**
 * Sube la foto y la deja puesta en el producto, en un solo paso.
 *
 * Fuera de `request` por lo mismo que el resto de multipart: fijar el
 * Content-Type a JSON rompe la subida sin dar ninguna pista.
 */
/** Agrega una foto a la galeria del producto (la primera queda de principal). */
export async function addProductImage(businessId: string, productId: string, file: File) {
  return multipart<Product>(`/api/businesses/${businessId}/products/${productId}/images`, file);
}

/** Deja las fotos en este orden (la primera, principal); las que no esten se quitan. */
export function setProductImages(businessId: string, productId: string, keys: string[]) {
  return request<Product>(`/api/businesses/${businessId}/products/${productId}/images`, {
    method: "PUT",
    body: JSON.stringify({ keys }),
  });
}

/** Lo que se leyo de la ficha tecnica de un archivo: el texto propuesto, o por que no hay. No guarda nada. */
export interface FichaLeida {
  text: string | null;
  notice: string | null;
}

export function readTechnicalSheet(businessId: string, file: File, producto: string) {
  const body = new FormData();
  body.append("file", file);
  if (producto) body.append("product", producto);
  return enviarFormulario<FichaLeida>(
    `/api/businesses/${businessId}/products/technical-sheet/read`, body, "No se pudo leer el archivo");
}

export async function uploadTechnicalSheetFile(businessId: string, productId: string, file: File) {
  return multipart<Product>(`/api/businesses/${businessId}/products/${productId}/technical-sheet-file`, file);
}

export function deleteTechnicalSheetFile(businessId: string, productId: string) {
  return request<Product>(`/api/businesses/${businessId}/products/${productId}/technical-sheet-file`, {
    method: "DELETE",
  });
}

export async function uploadProductImage(businessId: string, productId: string, file: File) {
  return multipart<Product>(
    `/api/businesses/${businessId}/products/${productId}/image`, file);
}

/**
 * Que pasa con cada presentacion de un producto al cruzar con el Excel del
 * sistema del negocio. EN_OTRO_GRUPO, PRESENTACION_DISTINTA y DATOS_INVALIDOS
 * dejan el producto como esta y dicen por que en `detalle`.
 */
export type AccionDeVariante =
  | "AGRUPAR"
  | "YA_ESTABA"
  | "CREAR"
  | "SIN_PRECIO"
  | "EN_OTRO_GRUPO"
  | "PRESENTACION_DISTINTA"
  | "DATOS_INVALIDOS";

export interface PlanDeVariantes {
  grupos: {
    grupo: string;
    nombre: string;
    marca: string | null;
    /** No estaba en mezzi: todo el producto se crea, sin foto. */
    nuevo?: boolean;
    variantes: {
      productId: string | null;
      sku: string | null;
      titulo: string;
      presentacion: string;
      precioCents: number;
      accion: AccionDeVariante;
      /** Por que no se toca; null en las que si. */
      detalle?: string | null;
    }[];
  }[];
  agrupados: number;
  creados: number;
  sinPrecio: number;
  /** Las que se dejan como estan (otro grupo, otra presentacion, datos que no sirven). */
  rechazados?: number;
}

/**
 * Variantes del catalogo (tamanos, tonos) desde el Excel de productos del
 * sistema del negocio (Lucia). Sin aplicar, solo el plan; aplicando, solo los
 * grupos elegidos.
 */
export async function variantesDesdeExcel(
  businessId: string,
  file: File,
  aplicar = false,
  grupos: string[] = [],
  nuevos = false,
) {
  const body = new FormData();
  body.append("file", file);
  const q = new URLSearchParams();
  if (aplicar) q.set("aplicar", "true");
  if (nuevos) q.set("nuevos", "true");
  for (const g of grupos) q.append("grupos", g);
  return enviarFormulario<PlanDeVariantes>(
    `/api/businesses/${businessId}/products/variantes/desde-excel${q.size ? `?${q}` : ""}`,
    body,
    "No se pudo leer el Excel",
  );
}

/** Lo que paso al importar una lista de difusion. */
export interface ResultadoDeLista {
  /** Chats creados (archivados, con la etiqueta de su lista). */
  nuevos: number;
  /** Telefonos que ya tenian chat: solo se les puso la etiqueta. */
  yaEstaban: number;
  /** Filas con un telefono que ya vino antes en el mismo Excel. */
  repetidos: number;
  listas: { etiqueta: string; contactos: number }[];
  rechazadas: { fila: number; nombre: string | null; telefono: string | null; motivo: string }[];
}

/** Una lista de difusion: la etiqueta "Lista: ..." y cuantos contactos tiene. */
export interface ListaDeDifusion {
  id: string;
  /** Sin el "Lista: " de la etiqueta. */
  nombre: string;
  etiqueta: string;
  contactos: number;
}

export interface ContactoDeLista {
  conversationId: string;
  nombre: string | null;
  telefono: string;
  /** Si el cliente le ha escrito alguna vez al negocio. */
  escribio: boolean;
}

const listasDeDifusion = (businessId: string) => `/api/businesses/${businessId}/broadcast-lists`;

export function getListasDeDifusion(businessId: string) {
  return request<ListaDeDifusion[]>(listasDeDifusion(businessId));
}

export function crearListaDeDifusion(businessId: string, nombre: string) {
  return request<ListaDeDifusion>(listasDeDifusion(businessId), {
    method: "POST",
    body: JSON.stringify({ name: nombre }),
  });
}

export function getContactosDeLista(businessId: string, listaId: string) {
  return request<ContactoDeLista[]>(`${listasDeDifusion(businessId)}/${listaId}/contacts`);
}

export function agregarContactoALista(businessId: string, listaId: string, nombre: string, telefono: string) {
  return request<ContactoDeLista>(`${listasDeDifusion(businessId)}/${listaId}/contacts`, {
    method: "POST",
    body: JSON.stringify({ name: nombre, phone: telefono }),
  });
}

export function renombrarContactoDeLista(businessId: string, listaId: string, conversationId: string, nombre: string) {
  return request<ContactoDeLista>(`${listasDeDifusion(businessId)}/${listaId}/contacts/${conversationId}`, {
    method: "PATCH",
    body: JSON.stringify({ name: nombre }),
  });
}

/** Lo saca de la lista: le quita la etiqueta. El chat se queda. */
export function quitarContactoDeLista(businessId: string, listaId: string, conversationId: string) {
  return request<void>(`${listasDeDifusion(businessId)}/${listaId}/contacts/${conversationId}`, {
    method: "DELETE",
  });
}

/**
 * La base de clientes en Excel (Categoria, Nombre, Telefono) como chats con la
 * etiqueta "Lista: <categoria>", para escribirles con una campana. MANAGE_TEMPLATES.
 */
export async function importarListaDeDifusion(businessId: string, file: File, channelId?: string | null) {
  const body = new FormData();
  body.append("file", file);
  const q = channelId ? `?${new URLSearchParams({ channelId })}` : "";
  return enviarFormulario<ResultadoDeLista>(
    `/api/businesses/${businessId}/broadcast-lists/import${q}`,
    body,
    "No se pudo importar la lista",
  );
}

/** Carga masiva desde un CSV. Actualiza por codigo en vez de duplicar. */
export async function importProducts(businessId: string, file: File) {
  return multipart<ProductImport>(`/api/businesses/${businessId}/products/import`, file);
}

/**
 * La revision del CSV antes de escribir (F6). `body` lleva `file` y, si hay,
 * `decisions` (JSON) y `rows`: entonces simula esas decisiones.
 */
export async function reviewImport(businessId: string, body: FormData) {
  return enviarFormulario<RevisionDeImportacion>(
    `/api/businesses/${businessId}/products/import/review`, body, "No se pudo revisar el archivo");
}

/** Aplica el CSV revisado: `file`, `revision`, `decisions` y `confirmationKey`. */
export async function confirmImport(businessId: string, body: FormData) {
  return enviarFormulario<ConfirmacionDeImportacion>(
    `/api/businesses/${businessId}/products/import/confirm`, body, "No se pudo confirmar la importacion");
}

async function multipart<T>(path: string, file: File): Promise<T> {
  const body = new FormData();
  body.append("file", file);
  return enviarFormulario<T>(path, body, "No se pudo subir el archivo");
}

/**
 * Manda un formulario con archivos, con la sesion de quien llama.
 *
 * Es el cuerpo de `multipart`, sacado para que un formulario con mas de un
 * campo -la solicitud de soporte con sus imagenes- no tenga que copiarlo otra
 * vez. Fuera de `request` por lo mismo: fijar el Content-Type a JSON rompe la
 * subida sin dar ninguna pista.
 */
async function enviarFormulario<T>(
  path: string,
  body: FormData,
  porDefecto: string,
  cabeceras: Record<string, string> = {},
  auth = true,
): Promise<T> {
  const session = auth ? await getSession() : null;
  if (auth && !session) throw new BackendError(401, "no_session", "Sesion no iniciada");

  let response: Response;
  try {
    response = await alBackend(`${BASE_URL}${path}`, {
      method: "POST",
      headers: session ? { ...cabeceras, Authorization: `Bearer ${session.token}` } : cabeceras,
      body,
      cache: "no-store",
    });
  } catch {
    throw new BackendError(503, "backend_unreachable", "No se pudo contactar el servidor");
  }

  if (!response.ok) {
    // El motivo lo sabe el backend ("Fila 3: falta el nombre") y es justo lo
    // que necesita quien sube el archivo para arreglarlo.
    let error: Partial<ApiError> = {};
    try {
      error = (await response.json()) as ApiError;
    } catch {
      /* un 413 de Tomcat no trae cuerpo JSON */
    }
    throw new BackendError(response.status, error.error ?? "upload_failed",
      error.message ?? porDefecto, reintentarEn(response));
  }

  return (await sinCuerpoOJson(response)) as T;
}

/** Las publicaciones de las cuentas de Facebook e Instagram. */
export function listSocialPosts(businessId: string) {
  return request<SocialPost[]>(`/api/businesses/${businessId}/comments`);
}

/**
 * Trae de Meta las publicaciones y comentarios anteriores a la conexion.
 *
 * El webhook solo manda lo que pasa desde que se conecta la pagina, y Meta no
 * reenvia lo viejo: sin esta llamada, quien lleva anos publicando ve la
 * pantalla vacia.
 */
export function importSocialComments(businessId: string) {
  return request<SocialImport>(`/api/businesses/${businessId}/comments/import`, {
    method: "POST",
  });
}

/**
 * Contesta de una los comentarios pendientes.
 *
 * Los pasa por el mismo camino que un comentario recien llegado -la misma
 * clasificacion y el mismo candado-, asi que no contesta dos veces ni le
 * escribe dos veces a la misma persona.
 *
 * @param postRef solo esa publicacion. Sin el, todas las del negocio.
 */
export function answerPendingComments(businessId: string, postRef?: string) {
  const q = postRef
    ? `?postRef=${encodeURIComponent(postRef)}`
    : "";
  return request<RespuestaEnBloque>(
    `/api/businesses/${businessId}/comments/responder-pendientes${q}`,
    { method: "POST" },
  );
}

/**
 * Trae de Meta las conversaciones recientes de Instagram y Messenger.
 *
 * El webhook solo manda lo que pasa mientras todo funciona; esto tapa el hueco
 * de lo que no llego. No contesta nada y repetirlo no duplica.
 */
export function importSocialConversations(businessId: string) {
  return request<ImportacionDeConversaciones>(
    `/api/inbox/conversations/import?businessId=${businessId}`,
    { method: "POST" },
  );
}

/** Las respuestas guardadas del equipo, de la mas reciente a la mas vieja. */
export function listQuickReplies(businessId: string, scope: "INBOX" | "COMMENT") {
  return request<QuickReply[]>(`/api/businesses/${businessId}/quick-replies?scope=${scope}`);
}

export function createQuickReply(
  businessId: string,
  scope: "INBOX" | "COMMENT",
  title: string,
  body: string,
) {
  return request<QuickReply>(`/api/businesses/${businessId}/quick-replies`, {
    method: "POST",
    body: JSON.stringify({ scope, title, body }),
  });
}

export function deleteQuickReply(businessId: string, id: string) {
  return request<void>(`/api/businesses/${businessId}/quick-replies/${id}`, { method: "DELETE" });
}

/**
 * Propone la proxima respuesta de un chat. NO la envia.
 *
 * 503 cuando el modelo no contesta, y entonces la pantalla lo dice en vez de
 * dejar la caja igual y parecer un boton roto.
 */
export function suggestReply(conversationId: string) {
  return request<{ suggestion: string }>(
    `/api/inbox/conversations/${conversationId}/suggest-reply`,
    { method: "POST" },
  );
}

/** Enciende o apaga el agente en un canal. No lo desconecta: solo deja de contestar. */
export function setChannelAgent(businessId: string, channelId: string, enabled: boolean) {
  return request<InboxChannel>(
    `/api/businesses/${businessId}/channels/${channelId}/agent`,
    { method: "PUT", body: JSON.stringify({ enabled }) },
  );
}

/** Que permisos tiene cada canal en Meta y si de verdad puede leer. */
export function getSocialDiagnostico(businessId: string) {
  return request<SocialDiagnostico[]>(
    `/api/businesses/${businessId}/comments/diagnostico`);
}

/** El hilo de una publicacion, del mas viejo al mas nuevo. */
export function getSocialThread(businessId: string, postRef: string) {
  return request<SocialComment[]>(
    `/api/businesses/${businessId}/comments/${encodeURIComponent(postRef)}`,
  );
}

/**
 * Publica una respuesta en la pagina del negocio.
 *
 * Sale a la vista de todo el mundo y no se puede deshacer desde aqui: por eso
 * el backend exige MANAGE_SETTINGS y no basta con atender la bandeja.
 */
export function replyToComment(
  businessId: string,
  commentId: string,
  text: string,
  confirmed = false,
) {
  return request<SocialComment>(
    `/api/businesses/${businessId}/comments/${commentId}/reply`,
    { method: "POST", body: JSON.stringify({ text, confirmed }) },
  );
}

/**
 * Le escribe por privado a quien dejo el comentario: abre un chat con esa persona.
 *
 * Sin `confirmed`, si hay un DM anterior que no se sabe si salio -o esa persona
 * ya tiene uno desde otro comentario de la publicacion-, el backend no manda
 * nada y contesta 409 `send_needs_confirmation` con el motivo.
 */
export function privateReplyToComment(
  businessId: string,
  commentId: string,
  text: string,
  confirmed = false,
) {
  return request<SocialComment>(
    `/api/businesses/${businessId}/comments/${commentId}/private-reply`,
    { method: "POST", body: JSON.stringify({ text, confirmed }) },
  );
}

/** Una persona miro en Instagram lo que quedo sin confirmar. No manda nada. */
export function markCommentReviewed(businessId: string, commentId: string) {
  return request<SocialComment>(
    `/api/businesses/${businessId}/comments/${commentId}/revisado`,
    { method: "POST" },
  );
}

/** La palabra clave de campana de una publicacion: lo que va en el enlace del DM automatico. */
export function getPostKeyword(businessId: string, postRef: string) {
  return request<PostKeyword>(
    `/api/businesses/${businessId}/comments/${encodeURIComponent(postRef)}/keyword`,
  );
}

/**
 * Dice de que producto habla la publicacion, o lo quita con null.
 *
 * Es lo primero que mira la respuesta automatica: con el vinculo puesto no hay
 * nada que adivinar, y el bot puede nombrar lo que el cliente esta mirando.
 */
export function linkPostProduct(businessId: string, postRef: string, productId: string | null) {
  return request<PostKeyword>(
    `/api/businesses/${businessId}/comments/${encodeURIComponent(postRef)}/producto`,
    { method: "PUT", body: JSON.stringify({ productId }) },
  );
}

/**
 * Si el agente puede actuar en los comentarios de esta publicacion.
 *
 * 404 si la publicacion no es de las cuentas conectadas del negocio.
 */
export function getPostAgent(businessId: string, postRef: string) {
  return request<PostAgent>(
    `/api/businesses/${businessId}/comments/${encodeURIComponent(postRef)}/agente`,
  );
}

/** Enciende o apaga el agente en esta publicacion. Idempotente. */
export function setPostAgent(businessId: string, postRef: string, enabled: boolean) {
  return request<PostAgent>(
    `/api/businesses/${businessId}/comments/${encodeURIComponent(postRef)}/agente`,
    { method: "PUT", body: JSON.stringify({ enabled }) },
  );
}

/** Si las respuestas automaticas a comentarios estan activas en Instagram y en Facebook. */
export function getRespuestasPorRed(businessId: string) {
  return request<RespuestasDeLaRed[]>(`/api/businesses/${businessId}/instagram-auto-reply/redes`);
}

/**
 * Enciende o apaga el mensaje privado automatico que sale de un comentario en
 * una red, sin tocar la respuesta publica. Idempotente.
 */
export function setDmDesdeComentarios(
  businessId: string,
  red: "INSTAGRAM" | "FACEBOOK",
  enabled: boolean,
) {
  return request<RespuestasDeLaRed>(
    `/api/businesses/${businessId}/instagram-auto-reply/redes/${red.toLowerCase()}/dm`,
    { method: "PUT", body: JSON.stringify({ enabled }) },
  );
}

/**
 * Activa o desactiva las respuestas automaticas de una red. Idempotente.
 *
 * Desactivar cierra lo pendiente de esa red: no se contesta al reactivarla.
 */
export function setRespuestasDeLaRed(
  businessId: string,
  red: "INSTAGRAM" | "FACEBOOK",
  enabled: boolean,
) {
  return request<RespuestasDeLaRed>(
    `/api/businesses/${businessId}/instagram-auto-reply/redes/${red.toLowerCase()}`,
    { method: "PUT", body: JSON.stringify({ enabled }) },
  );
}

/** Los hashtags de exclusion del negocio (los mismos en Instagram y Facebook). */
export function getExcludedHashtags(businessId: string) {
  return request<ExcludedHashtags>(`/api/businesses/${businessId}/comments/hashtags-excluidos`);
}

/** Deja exactamente esa lista. Con o sin #; un hashtag no valido es 400 y no cambia nada. */
export function setExcludedHashtags(businessId: string, hashtags: string[]) {
  return request<ExcludedHashtags>(`/api/businesses/${businessId}/comments/hashtags-excluidos`, {
    method: "PUT",
    body: JSON.stringify({ hashtags }),
  });
}

/** Vacia = quitarla; la publicacion vuelve a INFO. */
export function savePostKeyword(businessId: string, postRef: string, keyword: string) {
  return request<PostKeyword>(
    `/api/businesses/${businessId}/comments/${encodeURIComponent(postRef)}/keyword`,
    { method: "PUT", body: JSON.stringify({ keyword }) },
  );
}

/** Si el negocio contesta solo los comentarios de Instagram, y a que WhatsApp manda. */
/**
 * Una respuesta escrita por la IA para revisarla antes de mandarla.
 *
 * No publica nada: devuelve el texto. Los dos campos pueden venir null cuando
 * no hay modelo o no supo que escribir, y entonces la caja se queda como
 * estaba.
 */
export function sugerirRespuestaComentario(businessId: string, commentId: string) {
  return request<{ publica: string | null; privado: string | null }>(
    `/api/businesses/${businessId}/comments/${commentId}/sugerir`,
    { method: "POST" },
  );
}

// ------------------------------------------------------- tienda del negocio

export function getTienda(businessId: string) {
  return request<TiendaConectada>(`/api/businesses/${businessId}/store`);
}

/**
 * Conecta o actualiza. El backend prueba las credenciales antes de guardar: un
 * 400 aqui significa que la tienda las rechazo y que NO quedo nada guardado.
 */
export function conectarTienda(
  businessId: string,
  body: { provider: string; baseUrl: string; consumerKey: string; consumerSecret: string },
) {
  return request<TiendaConectada>(`/api/businesses/${businessId}/store`, {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

export function desconectarTienda(businessId: string) {
  return request<void>(`/api/businesses/${businessId}/store`, { method: "DELETE" });
}

/** Trae el catalogo entero de la tienda externa y lo guarda en el catalogo de mezzi. */
export function sincronizarTienda(businessId: string) {
  return request<SincronizacionDeTienda>(`/api/businesses/${businessId}/store/sync`, {
    method: "POST",
  });
}

/** Guarda el Catalog ID de Meta, solo para tenerlo a la vista. */
/** Lo que le toca pedir a una sede: lo vendido segun el POS y minimos y maximos de mezzi, en un solo calculo. */
export function getPedidoSugerido(businessId: string, sede: string, fecha?: string, metodo?: MetodoDelSugerido) {
  const q = new URLSearchParams({ sede });
  if (fecha) q.set("fecha", fecha);
  if (metodo) q.set("metodo", metodo);
  return request<PedidoSugerido>(`/api/businesses/${businessId}/abastecimiento/pedido-sugerido?${q}`);
}

export interface PedidoParaEnviar {
  /** N-05: refuerzo fuera del ciclo. */
  extraordinario?: boolean;
  sede: string;
  sedeName: string;
  orderDate: string;
  dataUntil: string | null;
  note: string | null;
  metodo?: MetodoDelSugerido;
  lines: {
    productRef: string;
    productName: string;
    unit: string | null;
    onHand: number;
    suggested: number;
    requested: number;
    justification: string | null;
  }[];
}

/** La sede envia su pedido a la bodega. */
export function enviarPedidoDeAbastecimiento(businessId: string, pedido: PedidoParaEnviar) {
  return request<PedidoDeAbastecimiento>(`/api/businesses/${businessId}/pedidos-de-abastecimiento`, {
    method: "POST",
    body: JSON.stringify(pedido),
  });
}

export function listarPedidosDeAbastecimiento(
  businessId: string,
  filtros: { sede?: string; estado?: EstadoDelPedido; desde?: string; hasta?: string } = {},
) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(filtros)) if (v) q.set(k, v);
  const sufijo = q.size ? `?${q}` : "";
  return request<ResumenDelPedido[]>(`/api/businesses/${businessId}/pedidos-de-abastecimiento${sufijo}`);
}

export function getPedidoDeAbastecimiento(businessId: string, pedidoId: string) {
  return request<PedidoDeAbastecimiento>(`/api/businesses/${businessId}/pedidos-de-abastecimiento/${pedidoId}`);
}

/** Lo que compras cambia de un insumo al aprobar. */
export interface AjusteDeLinea {
  productRef: string;
  approved: number;
  note?: string | null;
}

/** Compras aprueba (con la cantidad que acepta de cada insumo) o devuelve un pedido; devolverlo pide el motivo. */
export function decidirPedidoDeAbastecimiento(
  businessId: string,
  pedidoId: string,
  approve: boolean,
  note?: string,
  lines?: AjusteDeLinea[],
) {
  return request<PedidoDeAbastecimiento>(
    `/api/businesses/${businessId}/pedidos-de-abastecimiento/${pedidoId}/decision`,
    { method: "POST", body: JSON.stringify({ approve, note, lines }) },
  );
}

/** La bodega registra lo que despacho de cada insumo de un pedido aprobado. */
export function despacharPedidoDeAbastecimiento(
  businessId: string,
  pedidoId: string,
  lines: { productRef: string; dispatched: number }[],
  note?: string,
) {
  return request<PedidoDeAbastecimiento>(
    `/api/businesses/${businessId}/pedidos-de-abastecimiento/${pedidoId}/despacho`,
    { method: "POST", body: JSON.stringify({ lines, note }) },
  );
}

/** El traslado al POS de un pedido aprobado: numero, documentos y envio (V266). */
export function getTrasladoDelPedido(businessId: string, pedidoId: string) {
  return request<TrasladoDelPedido>(
    `/api/businesses/${businessId}/pedidos-de-abastecimiento/${pedidoId}/traslado`,
  );
}

/** La bodega registra el numero que el POS le dio al traslado. */
export function registrarNumeroDelTraslado(businessId: string, pedidoId: string, number: string) {
  return request<TrasladoDelPedido>(
    `/api/businesses/${businessId}/pedidos-de-abastecimiento/${pedidoId}/traslado/numero`,
    { method: "PUT", body: JSON.stringify({ number }) },
  );
}

/** La tirilla firmada por el conductor o la planilla de calidad. */
export function subirDocumentoDelTraslado(
  businessId: string,
  pedidoId: string,
  tipo: DocumentoDelTraslado,
  file: File,
) {
  return multipart<TrasladoDelPedido>(
    `/api/businesses/${businessId}/pedidos-de-abastecimiento/${pedidoId}/traslado/documentos/${tipo}`,
    file,
  );
}

export function enviarTrasladoDelPedido(businessId: string, pedidoId: string) {
  return request<TrasladoDelPedido>(
    `/api/businesses/${businessId}/pedidos-de-abastecimiento/${pedidoId}/traslado/envio`,
    { method: "POST" },
  );
}

/**
 * Un paso del traslado (tarea 7): guardar el traslado del POS con su numero
 * (o corregirlo), marcarlo alistado o recibido.
 */
export function pasoDelTrasladoDeAbastecimiento(
  businessId: string,
  pedidoId: string,
  status: PasoDelTraslado,
  transferNumber?: string,
  note?: string,
) {
  return request<PedidoDeAbastecimiento>(
    `/api/businesses/${businessId}/pedidos-de-abastecimiento/${pedidoId}/traslado`,
    { method: "POST", body: JSON.stringify({ status, transferNumber, note }) },
  );
}

/** La sede de quien entra, y si administra (puede pedir por cualquiera). */
export function getMiSedeDeAbastecimiento(businessId: string) {
  return request<MiSedeDeAbastecimiento>(`/api/businesses/${businessId}/pedidos-de-abastecimiento/mi-sede`);
}

/** Quien responde por cada sede (solo quien administra el negocio). */
export function listarSedesDeUsuarios(businessId: string) {
  return request<SedeDeUsuario[]>(`/api/businesses/${businessId}/pedidos-de-abastecimiento/sedes-de-usuarios`);
}

/** Asigna la sede de un usuario; sede vacia se la quita. */
export function asignarSedeDeUsuario(businessId: string, userId: string, sede: string | null, sedeName: string | null) {
  return request<void>(`/api/businesses/${businessId}/pedidos-de-abastecimiento/sedes-de-usuarios/${userId}`, {
    method: "PUT",
    body: JSON.stringify({ sede, sedeName }),
  });
}

export function getAjustesDeAbastecimiento(businessId: string) {
  return request<AjustesDeAbastecimiento>(`/api/businesses/${businessId}/abastecimiento/ajustes`);
}

/** Desde que % por encima de lo sugerido la sede justifica su pedido. */
export function guardarAjustesDeAbastecimiento(businessId: string, umbralJustificacionPct: number) {
  return request<AjustesDeAbastecimiento>(`/api/businesses/${businessId}/abastecimiento/ajustes`, {
    method: "PUT",
    body: JSON.stringify({ umbralJustificacionPct }),
  });
}

export function getConsolidadoDeAbastecimiento(businessId: string, fecha: string) {
  return request<ConsolidadoDelPedido>(
    `/api/businesses/${businessId}/pedidos-de-abastecimiento/consolidado?fecha=${encodeURIComponent(fecha)}`,
  );
}

// ---------- Recepcion de proveedor (spec recepcion-de-proveedor.md) ----------

function rutaDeRecepciones(businessId: string, resto = "") {
  return `/api/businesses/${businessId}/recepciones-de-proveedor${resto}`;
}

/** Las sedes donde quien entra puede recibir proveedor (REC-03). */
export function getMisSedesDeRecepcion(businessId: string) {
  return request<MisSedesDeRecepcion>(rutaDeRecepciones(businessId, "/mis-sedes"));
}

/** Las sedes habilitadas para recibir proveedor (REC-03). */
export function getSedesDeRecepcion(businessId: string) {
  return request<SedeDeRecepcion[]>(rutaDeRecepciones(businessId, "/sedes"));
}

/** Habilitar o quitar una sede para recibir proveedor. Lo hace quien edita Abastecimiento. */
export function habilitarSedeDeRecepcion(
  businessId: string,
  sede: string,
  sedeName: string,
  recibe: boolean,
) {
  return request<SedeDeRecepcion[]>(
    rutaDeRecepciones(businessId, `/sedes/${encodeURIComponent(sede)}`),
    { method: "PUT", body: JSON.stringify({ sedeName, recibe }) },
  );
}

/** Crear (sin id) o cambiar un proveedor (REC-02). */
export function guardarProveedorDeRecepcion(
  businessId: string,
  proveedor: ProveedorParaGuardar,
  id?: string,
) {
  return request<ProveedorDeRecepcion>(
    rutaDeRecepciones(businessId, id ? `/proveedores/${id}` : "/proveedores"),
    { method: id ? "PUT" : "POST", body: JSON.stringify(proveedor) },
  );
}

export function getProveedoresDeRecepcion(businessId: string) {
  return request<ProveedorDeRecepcion[]>(rutaDeRecepciones(businessId, "/proveedores"));
}

export function getInsumosDeRecepcion(businessId: string) {
  return request<InsumoDeRecepcion[]>(rutaDeRecepciones(businessId, "/insumos"));
}

export function getRecepcionesRecientes(businessId: string, sede?: string) {
  return request<RecepcionDeProveedor[]>(
    rutaDeRecepciones(businessId, sede ? `?sede=${encodeURIComponent(sede)}` : ""),
  );
}

/** La foto o el PDF de la factura: crea la recepcion y Mezzi la lee (REC-04, REC-05). */
export function subirFacturaDeRecepcion(businessId: string, sede: string, file: File) {
  const body = new FormData();
  body.append("sede", sede);
  body.append("file", file);
  return enviarFormulario<RecepcionDeProveedor>(rutaDeRecepciones(businessId), body,
    "No se pudo subir la factura");
}

export function getRecepcionDeProveedor(businessId: string, id: string) {
  return request<RecepcionDeProveedor>(rutaDeRecepciones(businessId, `/${id}`));
}

export function guardarFacturaDeRecepcion(businessId: string, id: string, factura: FacturaDeRecepcion) {
  return request<RecepcionDeProveedor>(rutaDeRecepciones(businessId, `/${id}/factura`), {
    method: "PUT",
    body: JSON.stringify(factura),
  });
}

export function agregarLineaDeRecepcion(businessId: string, id: string, linea: LineaParaRecepcion) {
  return request<RecepcionDeProveedor>(rutaDeRecepciones(businessId, `/${id}/lineas`), {
    method: "POST",
    body: JSON.stringify(linea),
  });
}

export function corregirLineaDeRecepcion(
  businessId: string,
  id: string,
  lineaId: string,
  linea: LineaParaRecepcion,
) {
  return request<RecepcionDeProveedor>(rutaDeRecepciones(businessId, `/${id}/lineas/${lineaId}`), {
    method: "PUT",
    body: JSON.stringify(linea),
  });
}

export function quitarLineaDeRecepcion(businessId: string, id: string, lineaId: string) {
  return request<RecepcionDeProveedor>(rutaDeRecepciones(businessId, `/${id}/lineas/${lineaId}`), {
    method: "DELETE",
  });
}

/** Recibir (REC-12): no pasa si queda una linea que necesita atencion. */
export function recibirRecepcionDeProveedor(businessId: string, id: string) {
  return request<RecepcionDeProveedor>(rutaDeRecepciones(businessId, `/${id}/recibir`), {
    method: "POST",
  });
}

/** El numero de la entrada que dio el POS y la foto del desprendible (REC-14). */
export function registrarRecepcionEnElPos(businessId: string, id: string, posNumber: string, file: File) {
  const body = new FormData();
  body.append("posNumber", posNumber);
  body.append("file", file);
  return enviarFormulario<RecepcionDeProveedor>(rutaDeRecepciones(businessId, `/${id}/registro-pos`), body,
    "No se pudo registrar la compra");
}

/** Un enlace temporal al PDF de soporte de la compra (REC-15). */
export function getSoporteDeRecepcion(businessId: string, id: string) {
  return request<{ url: string }>(rutaDeRecepciones(businessId, `/${id}/soporte`));
}

export function anularRecepcionDeProveedor(businessId: string, id: string, reason: string) {
  return request<RecepcionDeProveedor>(rutaDeRecepciones(businessId, `/${id}/anular`), {
    method: "POST",
    body: JSON.stringify({ reason }),
  });
}

/** El catalogo de Meta del negocio (tambien con catalogo propio): el agente manda productos del catalogo. */
export function getCatalogoDeMeta(businessId: string) {
  return request<{ catalogId: string | null }>(`/api/businesses/${businessId}/catalogo-meta`);
}

export function saveCatalogoDeMeta(businessId: string, catalogId: string) {
  return request<{ catalogId: string | null }>(`/api/businesses/${businessId}/catalogo-meta`, {
    method: "PUT",
    body: JSON.stringify({ catalogId }),
  });
}

export function guardarCatalogoMetaDeLaTienda(businessId: string, metaCatalogId: string) {
  return request<TiendaConectada>(`/api/businesses/${businessId}/store/meta-catalog-id`, {
    method: "PUT",
    body: JSON.stringify({ metaCatalogId }),
  });
}

export function getInstagramAutoReply(businessId: string) {
  return request<InstagramAutoReplySettings>(
    `/api/businesses/${businessId}/instagram-auto-reply`,
  );
}

export function saveInstagramAutoReply(businessId: string, body: InstagramAutoReplyInput) {
  return request<InstagramAutoReplySettings>(
    `/api/businesses/${businessId}/instagram-auto-reply`,
    { method: "PUT", body: JSON.stringify(body) },
  );
}

/** El servidor de modelos propio del negocio. 204 -> no tiene, usa el de mezzi. */
export async function getModeloDeIa(businessId: string): Promise<ModeloDeIa | null> {
  // 204 sin cuerpo: request() lo devuelve como undefined, igual que en las
  // demas consultas opcionales de este archivo.
  return (await request<ModeloDeIa | undefined>(
    `/api/businesses/${businessId}/modelo-ia`)) ?? null;
}

export function saveModeloDeIa(businessId: string, body: ModeloDeIaInput) {
  return request<ModeloDeIa>(`/api/businesses/${businessId}/modelo-ia`, {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

/** Prueba lo que hay escrito. NO guarda. */
export function probarModeloDeIa(businessId: string, body: ModeloDeIaInput) {
  return request<PruebaDeModelo>(`/api/businesses/${businessId}/modelo-ia/prueba`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function encenderModeloDeIa(businessId: string, activo: boolean) {
  return request<ModeloDeIa>(
    `/api/businesses/${businessId}/modelo-ia/encendido?activo=${activo}`,
    { method: "POST" },
  );
}

export function borrarModeloDeIa(businessId: string) {
  return request<void>(`/api/businesses/${businessId}/modelo-ia`, { method: "DELETE" });
}

export interface ModeloDeIaInput {
  baseUrl: string;
  /** En blanco al actualizar = deja la que estaba. */
  apiKey: string;
  modelo: string;
}

export function getHorario(businessId: string) {
  return request<HorarioDelNegocio>(`/api/businesses/${businessId}/horario`);
}

/** Reemplaza la semana entera: los dias que no vayan quedan cerrados. */
export function saveSemana(businessId: string, dias: DiaDeHorario[]) {
  return request<HorarioDelNegocio>(`/api/businesses/${businessId}/horario/semana`, {
    method: "PUT",
    body: JSON.stringify({ dias }),
  });
}

export function bloquearFecha(businessId: string, body: BloqueoDeFecha) {
  return request<HorarioDelNegocio>(`/api/businesses/${businessId}/horario/bloqueos`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function getReglasDeReserva(businessId: string) {
  return request<ReglasDeReserva>(`/api/businesses/${businessId}/reservations/rules`);
}

export function saveReglasDeReserva(businessId: string, reglas: ReglasDeReserva) {
  return request<ReglasDeReserva>(`/api/businesses/${businessId}/reservations/rules`, {
    method: "PUT",
    body: JSON.stringify(reglas),
  });
}

/** Una respuesta del formulario de Google de reservas y lo que paso con ella. */
export interface FilaDelFormulario {
  nombre: string | null;
  telefono: string | null;
  inicio: string | null;
  personas: number | null;
  resultado: "NUEVA" | "YA_ESTABA" | "NO_ENTRO";
  detalle: string | null;
  reservationId: string | null;
  importadaEn: string;
}

export interface FormularioDeReservas {
  url: string;
  activa: boolean;
  ultimaLectura: string | null;
  ultimoError: string | null;
  filas: FilaDelFormulario[];
}

export function getFormularioDeReservas(businessId: string) {
  return request<FormularioDeReservas>(`/api/businesses/${businessId}/reservations/form`);
}

export function saveFormularioDeReservas(businessId: string, url: string, activa: boolean) {
  return request<FormularioDeReservas>(`/api/businesses/${businessId}/reservations/form`, {
    method: "PUT",
    body: JSON.stringify({ url, activa }),
  });
}

export function importarFormularioDeReservas(businessId: string) {
  return request<{ nuevas: number; yaEstaban: number; noEntraron: number; error: string | null }>(
    `/api/businesses/${businessId}/reservations/form/importar`,
    { method: "POST" },
  );
}

export function desbloquearFecha(businessId: string, fecha: string) {
  return request<HorarioDelNegocio>(
    `/api/businesses/${businessId}/horario/bloqueos/${fecha}`,
    { method: "DELETE" },
  );
}


export function getEscalation(businessId: string) {
  return request<EscalationSettings>(`/api/businesses/${businessId}/escalation`);
}

export function saveEscalation(businessId: string, body: EscalationInput) {
  return request<EscalationSettings>(`/api/businesses/${businessId}/escalation`, {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

/** Prueba una frase contra las reglas guardadas. No guarda nada. */
export function probarEscalation(businessId: string, texto: string) {
  return request<EscalationTest>(`/api/businesses/${businessId}/escalation/probar`, {
    method: "POST",
    body: JSON.stringify({ texto }),
  });
}

/** Lo que la pantalla necesita para abrir el dialogo de las paginas. */
export function getSocialSetup(businessId: string) {
  return request<SocialSetup>(`/api/businesses/${businessId}/channels/meta/social/setup`);
}

/**
 * Conecta las paginas que el dueno autorizo.
 *
 * Devuelve varias de una vez: cada pagina da un Messenger y, si tiene
 * Instagram enlazado, tambien un Instagram.
 */
export function connectSocialChannels(businessId: string, code: string, redirectUri?: string) {
  return request<SocialChannel[]>(`/api/businesses/${businessId}/channels/meta/social`, {
    method: "POST",
    body: JSON.stringify({ code, redirectUri }),
  });
}

/** Lo que la pantalla necesita para abrir el dialogo de Meta. */
/**
 * Pregunta al asistente interno del negocio.
 *
 * Quien pregunta NO viaja en el cuerpo: lo resuelve el backend con la sesion.
 * Mandarlo desde el navegador seria dejar que quien llama diga quien es, que
 * es justo lo que decide si el asistente puede mirar el correo del dueno.
 */
export function askAssistant(
  businessId: string,
  pregunta: string,
  historial: { deLaPersona: boolean; texto: string }[],
) {
  // imagenes es opcional a proposito: un backend anterior no la manda, y la
  // respuesta tiene que seguir pintandose igual.
  return request<{ respuesta: string; imagenes?: ImagenDelAsistente[] }>(
    `/api/businesses/${businessId}/assistant/ask`,
    { method: "POST", body: JSON.stringify({ pregunta, historial }) },
  );
}

/** Lo que dice una foto adjunta en el chat del asistente. El backend la lee y no la guarda. */
export function readAssistantPhoto(businessId: string, foto: File) {
  const body = new FormData();
  body.append("file", foto);
  // request() marca todo como JSON y el servidor no encontraria el archivo.
  return enviarFormulario<{ lectura: string }>(`/api/businesses/${businessId}/assistant/photo`, body,
    "No se pudo leer la foto");
}

/**
 * Una URL nueva para una imagen que el asistente ya enseno. La clave sale del
 * historial del navegador; el servidor comprueba que sea de este negocio.
 */
export function renewAssistantImageUrl(businessId: string, clave: string) {
  return request<{ url: string }>(
    `/api/businesses/${businessId}/assistant/images/url?clave=${encodeURIComponent(clave)}`,
  );
}

/** Los numeros de WhatsApp autorizados a hablar con el asistente. */
export function listAssistantChannels(businessId: string) {
  return request<AssistantChannel[]>(`/api/businesses/${businessId}/assistant/channels`);
}

export function addAssistantChannel(businessId: string, phone: string, label: string | null) {
  return request<AssistantChannel>(`/api/businesses/${businessId}/assistant/channels`, {
    method: "POST",
    body: JSON.stringify({ phone, label }),
  });
}

export function removeAssistantChannel(businessId: string, id: string) {
  return request<void>(`/api/businesses/${businessId}/assistant/channels/${id}`, {
    method: "DELETE",
  });
}

/**
 * Suspende o reactiva el asistente de un numero, sin quitarlo de la lista.
 *
 * Es lo que evita que suspender a alguien cueste borrar su fila y perder de
 * quien era el numero y desde cuando estaba.
 */
export function setAssistantChannelEnabled(
  businessId: string,
  id: string,
  enabled: boolean,
) {
  return request<AssistantChannel>(
    `/api/businesses/${businessId}/assistant/channels/${id}/estado`,
    { method: "PUT", body: JSON.stringify({ enabled }) },
  );
}

/**
 * El resumen diario del asistente, con los numeros que se pueden elegir. Solo
 * lo ve y lo cambia quien configura el negocio.
 */
export function getDailySummary(businessId: string) {
  return request<DailySummarySettings>(
    `/api/businesses/${businessId}/assistant/daily-summary`,
  );
}

/**
 * @param sendAt "HH:mm" en la zona del negocio.
 * @param selectedAssistantChannelIds la lista entera de destinatarios: el que
 *   no venga deja de recibirlo. Vacia si no hay ninguno.
 * @param templateAssistantChannelIds a cuales de esos se les pregunta con la
 *   plantilla del negocio fuera de la ventana de 24 horas: la lista entera, y
 *   cada uno tiene que estar elegido. Sin el campo, cada uno sigue como estaba.
 */
export function saveDailySummary(
  businessId: string,
  input: {
    enabled: boolean;
    sendAt: string;
    selectedAssistantChannelIds: string[];
    templateAssistantChannelIds?: string[];
  },
) {
  return request<DailySummarySettings>(
    `/api/businesses/${businessId}/assistant/daily-summary`,
    { method: "PUT", body: JSON.stringify(input) },
  );
}

/**
 * Elige la plantilla del negocio para preguntar fuera de la ventana. El
 * backend la busca en la cuenta de WhatsApp Business del propio negocio: la
 * cuenta no se manda.
 */
export function saveDailySummaryTemplate(
  businessId: string,
  input: { name: string; language: string },
) {
  return request<DailySummarySettings>(
    `/api/businesses/${businessId}/assistant/daily-summary/template`,
    { method: "PUT", body: JSON.stringify(input) },
  );
}

/** Quita la plantilla del negocio: fuera de la ventana no se le pregunta a nadie. */
export function clearDailySummaryTemplate(businessId: string) {
  return request<DailySummarySettings>(
    `/api/businesses/${businessId}/assistant/daily-summary/template`,
    { method: "DELETE" },
  );
}

/**
 * Que informacion puede usar el resumen diario: el catalogo, cual tiene este
 * negocio y cual eligio. Solo lo ve y lo cambia quien configura el negocio.
 */
export function getDailySummarySources(businessId: string) {
  return request<DailySummarySources>(
    `/api/businesses/${businessId}/assistant/daily-summary/sources`,
  );
}

/**
 * @param sources la lista entera de claves ("AGENDA", "NOTES"...): la que no
 *   venga deja de usarse. Vacia si no hay ninguna.
 */
export function saveDailySummarySources(businessId: string, sources: string[]) {
  return request<DailySummarySources>(
    `/api/businesses/${businessId}/assistant/daily-summary/sources`,
    { method: "PUT", body: JSON.stringify({ sources }) },
  );
}

/**
 * En que orden usa el resumen diario las fuentes elegidas. Solo lo ve y lo
 * cambia quien configura el negocio.
 */
export function getDailySummarySourceOrder(businessId: string) {
  return request<DailySummarySourceOrder>(
    `/api/businesses/${businessId}/assistant/daily-summary/sources/order`,
  );
}

/**
 * @param orderedSources las claves en orden: la primera es la de mayor
 *   prioridad. Solo elegidas y sin repetir; el backend rechaza lo demas.
 */
/** Como le fue al ultimo resumen diario del negocio. Solo para quien configura el negocio. */
export function getDailySummaryLastExecution(businessId: string) {
  return request<DailySummaryLastExecution>(
    `/api/businesses/${businessId}/assistant/daily-summary/executions/latest`,
  );
}

export function saveDailySummarySourceOrder(businessId: string, orderedSources: string[]) {
  return request<DailySummarySourceOrder>(
    `/api/businesses/${businessId}/assistant/daily-summary/sources/order`,
    { method: "PUT", body: JSON.stringify({ orderedSources }) },
  );
}

/**
 * Las herramientas del asistente de este negocio, con su estado.
 *
 * El catalogo sale del backend. Aqui no hay lista que mantener: una
 * herramienta nueva aparece sola, y una que este negocio no puede tener no
 * llega.
 */
export function listAssistantTools(businessId: string) {
  return request<AssistantTool[]>(`/api/businesses/${businessId}/assistant/tools`);
}

/**
 * Enciende o apaga una.
 *
 * Devuelve como quedo GUARDADA, no lo que se pidio: la pantalla pinta eso,
 * para que un estado distinto del esperado se vea en vez de quedarse bonito en
 * el navegador y falso en el servidor.
 */
export function setAssistantToolEnabled(
  businessId: string,
  key: string,
  enabled: boolean,
) {
  return request<AssistantTool>(
    `/api/businesses/${businessId}/assistant/tools/${encodeURIComponent(key)}`,
    { method: "PUT", body: JSON.stringify({ enabled }) },
  );
}

export function getAssistantStyle(businessId: string) {
  return request<{ style: string | null }>(
    `/api/businesses/${businessId}/assistant/style`);
}

export function saveAssistantStyle(businessId: string, style: string | null) {
  return request<{ style: string | null }>(
    `/api/businesses/${businessId}/assistant/style`,
    { method: "PUT", body: JSON.stringify({ style }) });
}

export function listLearnings(businessId: string, status?: LearningStatus) {
  const q = status ? `?status=${status}` : "";
  return request<Learning[]>(`/api/businesses/${businessId}/learnings${q}`);
}

export function proposeLearning(
  businessId: string,
  text: string,
  conversationId?: string | null,
) {
  return request<Learning>(`/api/businesses/${businessId}/learnings`, {
    method: "POST",
    body: JSON.stringify({ text, conversationId: conversationId ?? null }),
  });
}

export function correctLearning(businessId: string, id: string, text: string) {
  return request<Learning>(`/api/businesses/${businessId}/learnings/${id}`, {
    method: "PUT",
    body: JSON.stringify({ text }),
  });
}

export function approveLearning(businessId: string, id: string) {
  return request<Learning>(`/api/businesses/${businessId}/learnings/${id}/approve`, {
    method: "POST",
  });
}

export function discardLearning(businessId: string, id: string) {
  return request<Learning>(`/api/businesses/${businessId}/learnings/${id}/discard`, {
    method: "POST",
  });
}

export function listApiKeys(businessId: string) {
  return request<ApiKey[]>(`/api/businesses/${businessId}/api-keys`);
}

/** Devuelve el secreto EN CLARO. Es la unica vez que viaja: no se guarda. */
export function createApiKey(businessId: string, name: string) {
  return request<CreatedApiKey>(`/api/businesses/${businessId}/api-keys`, {
    method: "POST",
    body: JSON.stringify({ name }),
  });
}

export function revokeApiKey(businessId: string, keyId: string) {
  return request<ApiKey>(`/api/businesses/${businessId}/api-keys/${keyId}`, {
    method: "DELETE",
  });
}

/** Solo llaves ya revocadas. Borra la fila de la lista. */
export function deleteApiKey(businessId: string, keyId: string) {
  return request<void>(`/api/businesses/${businessId}/api-keys/${keyId}/permanent`, {
    method: "DELETE",
  });
}

export function getMetaSetup(businessId: string) {
  return request<MetaSetup>(`/api/businesses/${businessId}/channels/meta/setup`);
}

/**
 * Telefono y nombre verificado de cada WhatsApp de Meta.
 *
 * El id del numero vive en el canal; esto pregunta a Graph el telefono y el
 * nombre verificado, que al conectar a veces no se guardaron.
 */
export function getWhatsAppNumbers(businessId: string) {
  return request<WhatsAppNumber[]>(
    `/api/businesses/${businessId}/channels/meta/numbers`,
  );
}

/**
 * Cambia el codigo del Embedded Signup por la cuenta conectada.
 *
 * Va por el servidor y no por el navegador aunque el codigo nazca alli: es lo
 * unico que tiene el token de sesion, y el intercambio con Meta necesita el
 * secreto de la app, que nunca baja al cliente.
 */
export function connectMetaChannel(
  businessId: string,
  body: {
    code: string;
    wabaId: string | null;
    phoneNumberId: string | null;
    coexistence: boolean;
    redirectUri?: string;
  },
) {
  return request<MetaConnected>(`/api/businesses/${businessId}/channels/meta`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

/**
 * Conecta un numero concreto de la cuenta ya vinculada, sin dialogo.
 *
 * El numero va por su id de Meta: es la identidad del canal y aqui nunca se
 * deduce de "el negocio y Meta". Es el camino cuando la cuenta tiene varios
 * numeros y el dialogo no dijo cual, y el de sumar otro de la misma cuenta.
 */
export function connectMetaNumber(
  businessId: string,
  body: { phoneNumberId: string; coexistence: boolean },
) {
  return request<MetaConnected>(`/api/businesses/${businessId}/channels/meta/numbers`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

/** Los numeros de la cuenta vinculada, con cuales ya son canal. Vacio sin cuenta. */
export function getMetaNumberCandidates(businessId: string) {
  return request<MetaNumberCandidate[]>(
    `/api/businesses/${businessId}/channels/meta/numbers/candidates`,
  );
}

/**
 * Abre una solicitud de soporte tecnico.
 *
 * <b>No lleva businessId, y eso es la funcionalidad.</b> Ni en la ruta, ni en
 * el cuerpo: el backend lo saca del token. Todas las demas funciones de este
 * archivo lo reciben porque sus rutas lo llevan; aqui no existe el parametro,
 * asi que no hay forma de pedir soporte a nombre de otra empresa —ni por error
 * al llamar a esta funcion desde una pantalla equivocada.
 *
 * La fecha del mantenimiento tampoco viaja: la asigna la plataforma despues.
 */
export function createSupportRequest(description: string) {
  return request<SupportRequest>("/api/support/requests", {
    method: "POST",
    body: JSON.stringify({ description }),
  });
}

/**
 * Abre una solicitud de soporte con las imagenes que la acompanan.
 *
 * La misma ruta que {@link createSupportRequest}, en formulario en vez de JSON:
 * el backend distingue los dos por el tipo del cuerpo. Todo o nada: si una
 * imagen no vale, no se guarda ni la solicitud ni las demas, y el mensaje dice
 * cual es.
 *
 * Sin businessId, por lo mismo que la otra: el negocio sale del token.
 */
export function createSupportRequestWithEvidence(description: string, imagenes: File[]) {
  const body = new FormData();
  body.append("description", description);
  for (const imagen of imagenes) body.append("evidence", imagen, imagen.name);
  return enviarFormulario<SupportRequest>(
    "/api/support/requests",
    body,
    "No se pudo enviar la solicitud con sus imagenes",
  );
}

/**
 * El historial de solicitudes del negocio de quien pregunta.
 *
 * Sin negocio en la firma, por lo mismo. Cada fila trae ya la fecha de su cita
 * cuando la tiene, asi que la pantalla no necesita una segunda llamada por
 * solicitud para contar en que va cada una.
 */
export function listSupportRequests(status?: SupportRequestStatus) {
  const q = status ? `?status=${status}` : "";
  return request<SupportRequest[]>(`/api/support/requests${q}`);
}

/**
 * El tablero de soporte de la plataforma.
 *
 * Una sola llamada trae las tres cosas que la pantalla pinta a la vez -filas,
 * cifras y negocios que no han pedido nunca- porque describen el mismo
 * instante. El filtro por estado cambia las filas; las cifras no, que es lo que
 * permite comparar lo que se esta mirando contra el total.
 */
export function getSupportBoard(status?: SupportRequestStatus) {
  const q = status ? `?status=${status}` : "";
  return request<SupportBoard>(`/api/platform/support${q}`);
}

/** Quien puede figurar como responsable de un mantenimiento. */
export function listSupportStaff() {
  return request<SupportStaff[]>("/api/platform/support/staff");
}

/** Una solicitud con su negocio, quien la pidio y todas sus citas. */
export function getSupportRequestDetail(requestId: string) {
  return request<SupportRequestDetail>(`/api/platform/support/requests/${requestId}`);
}

/**
 * Las imagenes que el cliente adjunto a una solicitud, con su enlace para verlas.
 *
 * Aparte del detalle porque los enlaces caducan a los minutos: se piden al
 * pintar la pantalla y otra vez cuando alguno ya no carga.
 */
export function listSupportEvidence(requestId: string) {
  return request<SupportEvidence[]>(`/api/platform/support/requests/${requestId}/evidence`);
}

/**
 * Le pone fecha a una solicitud.
 *
 * <b>No lleva businessId</b>, igual que las funciones del lado del negocio: el
 * inquilino sale de la solicitud que se nombra en la ruta, que en la base esta
 * atada a su negocio por la foranea compuesta. No hay donde escribir el de otra
 * empresa.
 */
export function scheduleSupport(requestId: string, body: ScheduleSupportInput) {
  return request<SupportAppointment>(
    `/api/platform/support/requests/${requestId}/appointments`,
    { method: "POST", body: JSON.stringify(body) },
  );
}

/**
 * Abre la sesion temporal con la que soporte entra al panel de un negocio.
 *
 * <b>No lleva negocio ni usuario.</b> El negocio sale de la cita de la solicitud
 * y el usuario del token, los dos en el servidor. Si esta firma aceptara un
 * `businessId`, seria el unico camino por el que un valor escrito en el
 * navegador podria decidir a que cliente se entra.
 *
 * Devuelve el token con el que hablar como esa sesion. Lo guarda la cookie del
 * servidor de Next: no llega nunca al JavaScript del navegador.
 */
export function startSupportSession(body: StartSupportSessionInput) {
  return request<StartedSupportSession>("/api/platform/support/sessions", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

/**
 * Cierra la sesion.
 *
 * Se puede llamar con el token de soporte -lo normal, desde la banda- o con el
 * de plataforma, que es como se cierra una que quedo abierta en otro navegador.
 * Quien puede cerrarla lo comprueba el backend contra la sesion, no contra el
 * token que llega.
 */
/**
 * Soporte pide permiso para leer las conversaciones del negocio.
 *
 * <b>Solo viaja el motivo.</b> La sesion, quien pide y el negocio salen del
 * token en el servidor. Es la misma regla que al abrir la sesion: si el negocio
 * pudiera escribirse aqui, seria el unico camino por el que un valor del
 * navegador decidiria sobre los chats de un cliente.
 */
export function requestConversationAccess(reason: string) {
  return request<ConversationAccess>("/api/platform/support/conversation-access", {
    method: "POST",
    body: JSON.stringify({ reason }),
  });
}

/**
 * En que va el permiso de la sesion en curso.
 *
 * Devuelve null cuando no se ha pedido nada: el backend contesta 204, que es lo
 * que distingue "no hay nada" de "hay algo y esta vacio".
 */
export async function currentConversationAccess(): Promise<ConversationAccess | null> {
  return (await request<ConversationAccess | undefined>(
    "/api/platform/support/conversation-access",
  )) ?? null;
}

/** Lo que soporte le esta pidiendo a este negocio. Lo lee el panel del dueno. */
export function listConversationAccess() {
  return request<ConversationAccess[]>("/api/support/conversation-access");
}

/** El dueno autoriza. Solo el: el backend rechaza a cualquier otro. */
export function grantConversationAccess(authorizationId: string) {
  return request<ConversationAccess>(
    `/api/support/conversation-access/${authorizationId}/grant`,
    { method: "POST" },
  );
}

/** El dueno lo retira, o niega lo pedido. Vale desde la siguiente peticion. */
export function revokeConversationAccess(authorizationId: string) {
  return request<ConversationAccess>(
    `/api/support/conversation-access/${authorizationId}/revoke`,
    { method: "POST" },
  );
}

/**
 * La sesion de soporte que quien llama tiene abierta, si la hay.
 *
 * Devuelve null cuando no hay ninguna: el backend contesta 204. Solo devuelve la
 * propia —el empleado sale del token—, asi que esto no sirve para saber donde
 * estan los companeros.
 */
export async function currentSupportSession(): Promise<OpenSupportSession | null> {
  return (await request<OpenSupportSession | undefined>(
    "/api/platform/support/sessions/current",
  )) ?? null;
}

/**
 * Habilita la escritura durante una sesion de soporte.
 *
 * <b>No manda duracion.</b> La decide el backend y la recorta contra el final
 * de la atencion: si viajara desde aqui, el navegador estaria eligiendo cuanto
 * dura su propio permiso.
 */
/**
 * Da el mantenimiento por hecho desde el panel de plataforma.
 *
 * Es para la cita que se quedo en curso porque a su sesion se le acabo el
 * tiempo: expirar retira el acceso y no dice nada sobre el trabajo. Desde dentro
 * del negocio se cierra con "Finalizar soporte", que hace las dos cosas.
 */
export function finishSupportIntervention(appointmentId: string, outcome?: string) {
  return request<void>(
    `/api/platform/support/appointments/${appointmentId}/finish`,
    { method: "POST", body: JSON.stringify({ outcome }) },
  );
}

/**
 * Cancela el mantenimiento. No es lo mismo que finalizarlo.
 *
 * Finalizar dice que el trabajo se hizo; cancelar dice que no se va a hacer, y
 * la solicitud vuelve a la cola para que se le ponga otra fecha. Si hay alguien
 * dentro, el backend lo saca antes de cancelar.
 */
export function cancelSupportIntervention(appointmentId: string, reason?: string) {
  return request<void>(
    `/api/platform/support/appointments/${appointmentId}/cancel`,
    { method: "POST", body: JSON.stringify({ reason }) },
  );
}

export function enableSupportWrite(sessionId: string) {
  return request<SupportSession>(
    `/api/platform/support/sessions/${sessionId}/write`,
    { method: "POST" },
  );
}

/** Vuelve a solo lectura. La sesion y el permiso de chats siguen igual. */
export function disableSupportWrite(sessionId: string) {
  return request<SupportSession>(
    `/api/platform/support/sessions/${sessionId}/write/end`,
    { method: "POST" },
  );
}

export function endSupportSession(sessionId: string, reason?: string) {
  return request<SupportSession>(
    `/api/platform/support/sessions/${sessionId}/end`,
    { method: "POST", body: JSON.stringify({ reason: reason ?? null }) },
  );
}

/**
 * Los avisos de quien tiene la sesion abierta, y cuantos le quedan sin leer.
 *
 * Sin destinatario en la firma: un aviso es de una persona y esa persona sale
 * del token. Las dos cosas en una llamada porque se pintan a la vez —el
 * indicador y la lista— y pedirlas por separado daria un contador que dice tres
 * sobre una lista donde ya solo hay dos.
 */
export function getNotifications() {
  return request<NotificationInbox>("/api/notifications");
}

export function markNotificationRead(id: string) {
  return request<void>(`/api/notifications/${id}/read`, { method: "POST" });
}

export function markAllNotificationsRead() {
  return request<{ marked: number }>("/api/notifications/read-all", { method: "POST" });
}


/* ── Como habla el negocio ─────────────────────────────────────────────── */

export interface EstiloDelNegocio {
  /** La voz general, en prosa. null mientras no se haya aprendido de nadie. */
  text: string | null;
  /** De cuantas personas se ha aprendido. */
  people: number;
}

/** Como le habla el negocio a una persona concreta. */
export interface PerfilDeVoz {
  id: string;
  conversationId: string;
  contactName: string;
  profile: string;
  /** Si el repaso nocturno lo sigue revisando. */
  learning: boolean;
  learnedReplies: number;
  lastLearnedAt: string;
}

export function getStyle(businessId: string) {
  return request<EstiloDelNegocio>(`/api/businesses/${businessId}/style`);
}

export function getVoiceProfiles(businessId: string) {
  return request<PerfilDeVoz[]>(`/api/businesses/${businessId}/style/profiles`);
}

/** Lee el chat entero y escribe el perfil de esa persona. Lo deja aprendiendo. */
export function learnFromConversation(businessId: string, conversationId: string) {
  return request<PerfilDeVoz>(
    `/api/businesses/${businessId}/style/profiles/conversation/${conversationId}`,
    { method: "POST" },
  );
}

export function setVoiceLearning(businessId: string, profileId: string, learning: boolean) {
  return request<PerfilDeVoz>(
    `/api/businesses/${businessId}/style/profiles/${profileId}/learning`,
    { method: learning ? "POST" : "DELETE" },
  );
}

export function writeVoiceProfile(businessId: string, profileId: string, text: string) {
  return request<PerfilDeVoz>(`/api/businesses/${businessId}/style/profiles/${profileId}`, {
    method: "PUT",
    body: JSON.stringify({ text }),
  });
}

export function forgetVoiceProfile(businessId: string, profileId: string) {
  return request<void>(`/api/businesses/${businessId}/style/profiles/${profileId}`, {
    method: "DELETE",
  });
}

/** Reescribe la voz general a partir de los perfiles por persona. */
export function rebuildStyle(businessId: string) {
  return request<EstiloDelNegocio>(`/api/businesses/${businessId}/style/rebuild`, {
    method: "POST",
  });
}

/** Lo que corrige una persona a mano en la voz general. */
export function writeStyle(businessId: string, text: string) {
  return request<EstiloDelNegocio>(`/api/businesses/${businessId}/style`, {
    method: "PUT",
    body: JSON.stringify({ text }),
  });
}

// --------------------------------------------- el reporte de mantenimiento

/**
 * Las actas de una solicitud, vistas desde la plataforma.
 *
 * Incluye los borradores: aqui el borrador no es informacion a medias, es
 * trabajo pendiente de quien esta mirando la pantalla.
 */
export function listSupportReports(requestId: string) {
  return request<SupportReport[]>(
    `/api/platform/support/requests/${requestId}/reports`,
  );
}

/**
 * Abre el acta de un mantenimiento terminado, o devuelve la que ya tenia.
 *
 * Es idempotente: el cierre de la intervencion ya la abre, y esto es la segunda
 * oportunidad para la cita que se cerro por vencimiento.
 */
export function openSupportReport(appointmentId: string) {
  return request<SupportReport>(
    `/api/platform/support/appointments/${appointmentId}/report`,
    { method: "POST" },
  );
}

/** Guarda el borrador entero. No exige nada: lo obligatorio se pide al entregar. */
export function saveSupportReport(reportId: string, body: SupportReportInput) {
  return request<SupportReport>(`/api/platform/support/reports/${reportId}`, {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

/**
 * Cierra el acta y se la entrega al cliente.
 *
 * Llamada aparte de guardar y no un campo suyo: deja el documento inmutable y
 * manda un correo, y eso es un acto, no una casilla de un formulario.
 */
export function finalizeSupportReport(reportId: string) {
  return request<SupportReport>(
    `/api/platform/support/reports/${reportId}/finalize`,
    { method: "POST" },
  );
}

/**
 * Las actas que el negocio puede leer de una solicitud suya.
 *
 * Solo las entregadas, y no hace falta ninguna sesion de soporte: el acta es
 * historica y se lee meses despues, con el acceso de soporte caducado hace
 * mucho.
 */
export function listBusinessSupportReports(requestId: string) {
  return request<BusinessSupportReport[]>(
    `/api/support/requests/${requestId}/reports`,
  );
}


/** Que webhooks tiene Meta hacia mezzi. Solo plataforma. */
export function getMetaWebhooks() {
  return request<MetaWebhooks>("/api/platform/meta/webhooks");
}

/** Los ultimos avisos que Meta mando de verdad. Sin el contenido de nadie. */
export function getMetaWebhookEvents(limite = 50) {
  return request<WebhookEvento[]>(`/api/platform/meta/webhooks/events?limite=${limite}`);
}

/** Lo gastado en IA este mes y como va el cupo. Para el negocio, desde Ajustes. */
export function getConsumoIa(businessId: string) {
  return request<ConsumoIa>(`/api/businesses/${businessId}/consumo-ia`);
}

/** Lo mismo, visto desde la ficha del negocio en la plataforma. */
export function getConsumoIaAsPlatform(businessId: string) {
  return request<ConsumoIa>(`/api/platform/businesses/${businessId}/consumo-ia`);
}

export function listRecargasIa(businessId: string) {
  return request<RecargaIa[]>(`/api/platform/businesses/${businessId}/consumo-ia/recargas`);
}

/** Suma saldo de IA a un negocio. No cobra nada: es el registro de que se le dio. */
export function recargarIa(businessId: string, usd: number, nota: string | null) {
  return request<ConsumoIa>(`/api/platform/businesses/${businessId}/consumo-ia/recargas`, {
    method: "POST",
    body: JSON.stringify({ usd, nota }),
  });
}

/** El cupo mensual de IA de un plan, en dolares. null es sin tope. */
export function getCupoIaDelPlan(planId: string) {
  return request<{ usd: number | null }>(`/api/platform/plans/${planId}/cupo-ia`);
}

export function setCupoIaDelPlan(planId: string, usd: number | null) {
  return request<{ usd: number | null }>(`/api/platform/plans/${planId}/cupo-ia`, {
    method: "PUT",
    body: JSON.stringify({ usd }),
  });
}

/** Dolares de IA al mes que trae cada plan. El que no aparece no tiene tope. */
export function getCuposIaDePlanes(businessId: string) {
  return request<Record<string, number>>(`/api/businesses/${businessId}/consumo-ia/planes`);
}


// ---------- Abastecimiento ----------

/** Si mezzi tiene orquestador de integraciones configurado. */
export function getAbastecimientoEstado(businessId: string) {
  return request<{ configurado: boolean }>(`/api/businesses/${businessId}/abastecimiento/estado`);
}

/**
 * Una consulta al POS del restaurante por el orquestador. El backend filtra
 * que acciones y parametros se permiten; aqui solo se arma la URL.
 */
/** Minimos y maximos de inventario de una sede (los guarda mezzi). */
export function getLimitesDeStock(businessId: string, sede: string) {
  return request<LimiteDeStock[]>(
    `/api/businesses/${businessId}/inventario/limites?sede=${encodeURIComponent(sede)}`,
  );
}

/** Guarda una o varias filas; una sin minimo ni maximo se quita. Todo o nada. */
export function saveLimitesDeStock(
  businessId: string,
  sede: string,
  filas: {
    productRef: string;
    productName: string | null;
    min: number | null;
    max: number | null;
    enabled?: boolean;
    counted?: boolean;
  }[],
) {
  return request<{ guardados: number; quitados: number }>(`/api/businesses/${businessId}/inventario/limites`, {
    method: "PUT",
    body: JSON.stringify({ sede, filas }),
  });
}

export async function consultarAbastecimiento<T>(
  businessId: string,
  accion: "sedes" | "existencias" | "inventario" | "simulacion-pedido" | "precision-historica",
  parametros: Record<string, string | number | undefined | null> = {},
): Promise<T> {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(parametros)) {
    if (v !== undefined && v !== null && String(v).trim() !== "") q.set(k, String(v));
  }
  const sufijo = q.size ? `?${q}` : "";
  const r = await request<{ datos: T }>(`/api/businesses/${businessId}/abastecimiento/${accion}${sufijo}`);
  return r.datos;
}

// ---------------------------------------------------------------------------
// Lucia: facturacion de los pedidos pagados (V237)
// ---------------------------------------------------------------------------

/** 204 -> el negocio no tiene Lucia conectada. */
export async function getConexionLucia(businessId: string): Promise<ConexionLucia | null> {
  return (await request<ConexionLucia | undefined>(`/api/businesses/${businessId}/lucia`)) ?? null;
}

export interface ConexionLuciaInput {
  baseUrl: string;
  luciaBusinessId: string;
  /** En blanco al actualizar = deja el que estaba. */
  token: string;
  subsidiaryId: number | null;
  shippingCode: string | null;
}

export function saveConexionLucia(businessId: string, body: ConexionLuciaInput) {
  return request<ConexionLucia>(`/api/businesses/${businessId}/lucia`, {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

export function encenderLucia(businessId: string, activo: boolean) {
  return request<ConexionLucia>(`/api/businesses/${businessId}/lucia/encendido?activo=${activo}`, {
    method: "POST",
  });
}

export function borrarConexionLucia(businessId: string) {
  return request<void>(`/api/businesses/${businessId}/lucia`, { method: "DELETE" });
}

export function getPedidoEnLucia(businessId: string, orderId: string) {
  return request<PedidoEnLucia>(`/api/businesses/${businessId}/lucia/orders/${orderId}`);
}

export function reenviarPedidoALucia(businessId: string, orderId: string) {
  return request<PedidoEnLucia>(`/api/businesses/${businessId}/lucia/orders/${orderId}/send`, {
    method: "POST",
  });
}

// ---------------------------------------------------------------- facturacion en Siigo (V328)

export async function getConexionSiigo(businessId: string): Promise<ConexionSiigo | null> {
  return (await request<ConexionSiigo | undefined>(`/api/businesses/${businessId}/siigo`)) ?? null;
}

export function conectarSiigo(businessId: string, username: string, accessKey: string) {
  return request<ConexionSiigo>(`/api/businesses/${businessId}/siigo/credentials`, {
    method: "PUT",
    body: JSON.stringify({ username, accessKey }),
  });
}

export function getOpcionesDeSiigo(businessId: string) {
  return request<OpcionesDeSiigo>(`/api/businesses/${businessId}/siigo/options`);
}

export interface EleccionDeSiigo {
  documentTypeId: number;
  sellerId: number;
  paymentTypeId: number;
  shippingCode: string | null;
}

export function elegirEnSiigo(businessId: string, body: EleccionDeSiigo) {
  return request<ConexionSiigo>(`/api/businesses/${businessId}/siigo`, {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

export function encenderSiigo(businessId: string, activo: boolean) {
  return request<ConexionSiigo>(`/api/businesses/${businessId}/siigo/enabled?value=${activo}`, { method: "POST" });
}

export function borrarConexionSiigo(businessId: string) {
  return request<void>(`/api/businesses/${businessId}/siigo`, { method: "DELETE" });
}

export function traerProductosDeSiigo(businessId: string, conExistencias: boolean) {
  return request<ProductosDeSiigo>(`/api/businesses/${businessId}/siigo/products?stock=${conExistencias}`, {
    method: "POST",
  });
}

export function getPedidoEnSiigo(businessId: string, orderId: string) {
  return request<PedidoEnSiigo>(`/api/businesses/${businessId}/siigo/orders/${orderId}`);
}

export function reenviarPedidoASiigo(businessId: string, orderId: string) {
  return request<PedidoEnSiigo>(`/api/businesses/${businessId}/siigo/orders/${orderId}/send`, { method: "POST" });
}

export function resolverPedidoEnSiigo(businessId: string, orderId: string, created: boolean, number: string) {
  return request<PedidoEnSiigo>(`/api/businesses/${businessId}/siigo/orders/${orderId}/resolve`, {
    method: "POST",
    body: JSON.stringify({ created, number: number || null }),
  });
}

// ---------------------------------------------------------------- stock por sede desde Lucia (V247)

export function getStockDesdeLucia(businessId: string) {
  return request<import("@/types").StockDesdeLucia>(`/api/businesses/${businessId}/products/lucia/stock`);
}

export function crearClaveDeStockLucia(businessId: string) {
  return request<import("@/types").ClaveDeStockLucia>(`/api/businesses/${businessId}/products/lucia/stock/clave`, {
    method: "POST",
  });
}

export function elegirSedeWebLucia(businessId: string, sedeWeb: string | null) {
  return request<import("@/types").StockDesdeLucia>(`/api/businesses/${businessId}/products/lucia/stock`, {
    method: "PUT",
    body: JSON.stringify({ sedeWeb }),
  });
}

const RUTA_INFORME_DE_STOCK_LUCIA = (businessId: string) =>
  `/api/businesses/${businessId}/products/lucia/stock/sincronizacion/informe`;

/** Empieza el cruce con Lucia (no escribe nada). Tarda: se consulta despues con getInformeDeStockLucia. */
export function pedirInformeDeStockLucia(businessId: string) {
  return request<import("@/types").EstadoDelInformeDeStockLucia>(RUTA_INFORME_DE_STOCK_LUCIA(businessId), {
    method: "POST",
  });
}

/** El ultimo cruce, o null si no se ha hecho ninguno desde que arranco el servidor (204). */
export async function getInformeDeStockLucia(businessId: string) {
  const r = await request<import("@/types").EstadoDelInformeDeStockLucia | null | undefined>(
    RUTA_INFORME_DE_STOCK_LUCIA(businessId),
  );
  return r ?? null;
}

// ---------------------------------------------------------------- catalogo desde Lucia (V241)

const RUTA_LUCIA = (businessId: string) => `/api/businesses/${businessId}/products/lucia`;

export function getPanoramaLucia(businessId: string) {
  return request<import("@/lib/catalogo-lucia").PanoramaLucia>(RUTA_LUCIA(businessId));
}

/** Sube la exportacion oficial: la vista previa, sin cambiar nada. */
export function previsualizarLucia(businessId: string, file: File, empresa: string,
                                   modo: import("@/lib/catalogo-lucia").ModoLucia) {
  const body = new FormData();
  body.append("file", file);
  body.append("empresa", empresa);
  body.append("modo", modo);
  return enviarFormulario<import("@/lib/catalogo-lucia").ImportacionLucia>(`${RUTA_LUCIA(businessId)}/preview`, body,
    "No se pudo leer el archivo de Lucia");
}

export function getHistorialLucia(businessId: string, page = 0, size = 20) {
  return request<import("@/lib/catalogo-lucia").HistorialLucia>(
    `${RUTA_LUCIA(businessId)}/imports?page=${page}&size=${size}`);
}

export function getImportacionLucia(businessId: string, importId: string) {
  return request<import("@/lib/catalogo-lucia").ImportacionLucia>(`${RUTA_LUCIA(businessId)}/imports/${importId}`);
}

export function getFilasLucia(businessId: string, importId: string,
                              filtro: { clase?: string; resultado?: string; page?: number; size?: number }) {
  const q = new URLSearchParams();
  if (filtro.clase) q.set("clase", filtro.clase);
  if (filtro.resultado) q.set("resultado", filtro.resultado);
  q.set("page", String(filtro.page ?? 0));
  q.set("size", String(filtro.size ?? 25));
  return request<import("@/lib/catalogo-lucia").PaginaLucia<import("@/lib/catalogo-lucia").FilaLucia>>(
    `${RUTA_LUCIA(businessId)}/imports/${importId}/rows?${q}`);
}

/** Confirma; la aplicacion sigue en el servidor (202) y se consulta la importacion hasta que termina. */
export function confirmarLucia(businessId: string, importId: string,
                               decisiones: import("@/lib/catalogo-lucia").DecisionesLucia) {
  return request<import("@/lib/catalogo-lucia").ImportacionLucia>(
    `${RUTA_LUCIA(businessId)}/imports/${importId}/confirm`, { method: "POST", body: JSON.stringify(decisiones) });
}

// ------------------------------------------------------------------ kits y combos (V307)

const RUTA_KITS_LUCIA = (businessId: string) => `${RUTA_LUCIA(businessId)}/kits`;

/** Sube el reporte "Listado de Combos/Kits" de Lucia: vista previa, no cambia ningun kit. */
export function previsualizarKitsLucia(businessId: string, file: File, empresa: string) {
  const body = new FormData();
  body.append("file", file);
  body.append("empresa", empresa);
  return enviarFormulario<import("@/lib/kits-lucia").ImportacionKits>(`${RUTA_KITS_LUCIA(businessId)}/preview`, body,
    "No se pudo leer el reporte de kits de Lucia");
}

export function getImportacionKitsLucia(businessId: string, importId: string) {
  return request<import("@/lib/kits-lucia").ImportacionKits>(`${RUTA_KITS_LUCIA(businessId)}/imports/${importId}`);
}

export function getHistorialKitsLucia(businessId: string, page = 0, size = 20) {
  return request<import("@/lib/kits-lucia").ImportacionKits[]>(
    `${RUTA_KITS_LUCIA(businessId)}/imports?page=${page}&size=${size}`);
}

export function confirmarKitsLucia(businessId: string, importId: string,
                                   elecciones: import("@/lib/kits-lucia").EleccionesKits) {
  return request<import("@/lib/kits-lucia").ImportacionKits>(
    `${RUTA_KITS_LUCIA(businessId)}/imports/${importId}/confirm`, { method: "POST", body: JSON.stringify(elecciones) });
}

export function descartarKitsLucia(businessId: string, importId: string) {
  return request<void>(`${RUTA_KITS_LUCIA(businessId)}/imports/${importId}/discard`, { method: "POST" });
}

export function buscarCandidatosKitsLucia(businessId: string, empresa: string, q: string) {
  const params = new URLSearchParams({ empresa, q });
  return request<import("@/lib/kits-lucia").CandidatoKit[]>(`${RUTA_KITS_LUCIA(businessId)}/candidates?${params}`);
}

export function descartarLucia(businessId: string, importId: string) {
  return request<void>(`${RUTA_LUCIA(businessId)}/imports/${importId}/discard`, { method: "POST" });
}

export function getAusenciasLucia(businessId: string, estado?: string, page = 0, size = 25) {
  const q = new URLSearchParams({ page: String(page), size: String(size) });
  if (estado) q.set("estado", estado);
  return request<import("@/lib/catalogo-lucia").PaginaLucia<import("@/lib/catalogo-lucia").AusenciaLucia>>(
    `${RUTA_LUCIA(businessId)}/absences?${q}`);
}

export function revisarAusenciaLucia(businessId: string, ausenciaId: string, nota: string) {
  return request<import("@/lib/catalogo-lucia").AusenciaLucia>(
    `${RUTA_LUCIA(businessId)}/absences/${ausenciaId}/review`, { method: "POST", body: JSON.stringify({ nota }) });
}

export function getAusentesLucia(businessId: string, importId: string) {
  return request<import("@/lib/catalogo-lucia").AusenteLucia[]>(`${RUTA_LUCIA(businessId)}/imports/${importId}/absent`);
}

/** Los creados desde Lucia, sin publicar, que se parecen a uno que ya estaba (V242). Solo lee. */
export function getDuplicadosLucia(businessId: string, page = 0, size = 24) {
  return request<import("@/lib/catalogo-lucia").DuplicadosLucia>(
    `${RUTA_LUCIA(businessId)}/duplicates?page=${page}&size=${size}`);
}

/** Que pasaria al unir el par, sin unir nada (H9): bloqueos, avisos, unidades que pasan y la huella. */
export function getRevisionUnionLucia(businessId: string, creado: string, existente: string) {
  const q = new URLSearchParams({ creado, existente });
  return request<import("@/lib/catalogo-lucia").RevisionUnionLucia>(
    `${RUTA_LUCIA(businessId)}/duplicates/merge-preview?${q.toString()}`);
}

/**
 * "Es este": el que ya estaba se queda con el vinculo de Lucia y el creado se
 * borra. La huella es la de la vista previa: si algo cambio, no se une (409).
 */
export function unirDuplicadoLucia(businessId: string, creado: string, existente: string, huella: string) {
  return request<import("@/lib/catalogo-lucia").UnionLucia>(`${RUTA_LUCIA(businessId)}/duplicates/merge`, {
    method: "POST",
    body: JSON.stringify({ creado, existente, huella }),
  });
}

/** "Es otro producto": el creado se queda y no se vuelve a sugerir. */
export function noEsDuplicadoLucia(businessId: string, creado: string) {
  return request<void>(`${RUTA_LUCIA(businessId)}/duplicates/${creado}/dismiss`, { method: "POST" });
}

// ---------------------------------------------------------------- identificacion en Lucia (Fase 1)

/** Los indicadores del catalogo, calculados en cada llamada. Solo lee. */
export function getResumenIdentificacionLucia(businessId: string) {
  return request<import("@/lib/identificacion-lucia").ResumenIdentificacion>(
    `${RUTA_LUCIA(businessId)}/identification/summary`);
}

/** Una pagina del diagnostico, con los filtros ya como parametros (ver comoParametros). */
export function getIdentificacionLucia(businessId: string, filtros: URLSearchParams, page = 0, size = 25) {
  const q = new URLSearchParams(filtros);
  q.set("page", String(page));
  q.set("size", String(size));
  return request<import("@/lib/identificacion-lucia").PaginaIdentificacion>(
    `${RUTA_LUCIA(businessId)}/identification?${q}`);
}

/** La empresa de Lucia del negocio para identificar su catalogo (no es la de facturacion). */
export function definirEmpresaLucia(businessId: string, empresa: string) {
  return request<unknown>(`${RUTA_LUCIA(businessId)}/identification/company`, {
    method: "PUT",
    body: JSON.stringify({ empresa }),
  });
}

/** Quita la empresa definida: vuelve a valer la del catalogo. */
export function quitarEmpresaLucia(businessId: string) {
  return request<unknown>(`${RUTA_LUCIA(businessId)}/identification/company`, { method: "DELETE" });
}

/** Lo que vio el modo sombra en las ventas de los ultimos dias. */
export function getSombraIdentificacionLucia(businessId: string, dias = 30) {
  return request<import("@/lib/identificacion-lucia").SombraIdentificacion>(
    `${RUTA_LUCIA(businessId)}/identification/shadow?dias=${dias}`);
}

// ---------------------------------------------------------------- conciliacion con Lucia (Fase 2)

const RUTA_CONCILIACION = (businessId: string) => `${RUTA_LUCIA(businessId)}/reconciliation`;
const REFERENCIA = (businessId: string, empresa: string, luciaId: number) =>
  `${RUTA_CONCILIACION(businessId)}/pending/${encodeURIComponent(empresa)}/${luciaId}`;

/** Las referencias de Lucia sin resolver de importaciones ya aplicadas, con sus candidatos. Solo lee. */
export function getPendientesConciliacionLucia(businessId: string, filtros: URLSearchParams, page = 0, size = 25) {
  const q = new URLSearchParams(filtros);
  q.set("page", String(page));
  q.set("size", String(size));
  return request<import("@/lib/conciliacion-lucia").PaginaDePendientes>(`${RUTA_CONCILIACION(businessId)}/pending?${q}`);
}

export function getDetalleConciliacionLucia(businessId: string, empresa: string, luciaId: number) {
  return request<import("@/lib/conciliacion-lucia").DetalleDePendiente>(REFERENCIA(businessId, empresa, luciaId));
}

/** Que pasaria al vincular la referencia con el producto, sin vincular nada. */
export function getRevisionVinculoConciliacionLucia(businessId: string, empresa: string, luciaId: number,
                                                    producto: string) {
  return request<import("@/lib/conciliacion-lucia").RevisionDeVinculo>(
    `${REFERENCIA(businessId, empresa, luciaId)}/link-preview?${new URLSearchParams({ producto })}`);
}

/** Vincula con la huella de la vista previa: si algo cambio, el backend no vincula (409). */
export function vincularConciliacionLucia(businessId: string, empresa: string, luciaId: number,
                                          body: { producto: string; huella: string; motivo: string | null; clave: string }) {
  return request<import("@/lib/conciliacion-lucia").HechoDeConciliacion>(`${REFERENCIA(businessId, empresa, luciaId)}/link`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function getRevisionCreacionConciliacionLucia(businessId: string, empresa: string, luciaId: number) {
  return request<import("@/lib/conciliacion-lucia").RevisionDeCreacion>(
    `${REFERENCIA(businessId, empresa, luciaId)}/create-preview`);
}

/** Crea el producto (sin publicar) desde la referencia oficial, con la huella de su vista previa. */
export function crearConciliacionLucia(businessId: string, empresa: string, luciaId: number,
                                       body: { huella: string; motivo: string | null; clave: string }) {
  return request<import("@/lib/conciliacion-lucia").HechoDeConciliacion>(`${REFERENCIA(businessId, empresa, luciaId)}/create`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

/** Una decision que no cambia vinculos: otro producto, dejar pendiente, conflicto en Lucia, reabrir. */
export function decidirConciliacionLucia(businessId: string, empresa: string, luciaId: number, body: {
  operacion: import("@/lib/conciliacion-lucia").OperacionConciliacion;
  producto: string | null;
  conflicto: import("@/lib/conciliacion-lucia").TipoDeConflicto | null;
  motivo: string | null;
  clave: string;
}) {
  return request<import("@/lib/conciliacion-lucia").HechoDeConciliacion>(`${REFERENCIA(businessId, empresa, luciaId)}/decision`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

/** Que pasaria al pasar el vinculo de la referencia a otro producto (por id o por SKU). No cambia nada. */
export function getRevisionTrasladoConciliacionLucia(businessId: string, empresa: string, luciaId: number,
                                                     destino: { id?: string; sku?: string },
                                                     mismoArticulo = false) {
  const q = new URLSearchParams();
  if (destino.id) q.set("destino", destino.id);
  if (destino.sku) q.set("destinoSku", destino.sku);
  if (mismoArticulo) q.set("mismoArticulo", "true");
  return request<import("@/lib/conciliacion-lucia").RevisionDeTraslado>(
    `${RUTA_CONCILIACION(businessId)}/links/${encodeURIComponent(empresa)}/${luciaId}/move-preview?${q}`);
}

/** Corrige el vinculo con la huella de su vista previa. No mueve inventario. */
export function trasladarConciliacionLucia(businessId: string, empresa: string, luciaId: number,
                                           body: { destino: string; huella: string; motivo: string; clave: string;
                                                   mismoArticulo?: boolean }) {
  return request<import("@/lib/conciliacion-lucia").HechoDeConciliacion>(
    `${RUTA_CONCILIACION(businessId)}/links/${encodeURIComponent(empresa)}/${luciaId}/move`, {
      method: "POST",
      body: JSON.stringify(body),
    });
}

export function getEventosConciliacionLucia(businessId: string, page = 0, size = 25) {
  return request<import("@/lib/conciliacion-lucia").HistorialDeConciliacion>(
    `${RUTA_CONCILIACION(businessId)}/events?page=${page}&size=${size}`);
}

export function getUnionesConciliacionLucia(businessId: string, page = 0, size = 25) {
  return request<import("@/lib/conciliacion-lucia").UnionesHechas>(
    `${RUTA_CONCILIACION(businessId)}/merges?page=${page}&size=${size}`);
}

/** Si una union se podria deshacer y como hacerlo a mano. Nunca la deshace. */
export function getRevisionReversionLucia(businessId: string, unionId: string) {
  return request<import("@/lib/conciliacion-lucia").RevisionDeReversion>(
    `${RUTA_CONCILIACION(businessId)}/merges/${encodeURIComponent(unionId)}/reversal-review`);
}

export function getVariantesConciliacionLucia(businessId: string) {
  return request<import("@/lib/conciliacion-lucia").GrupoDeVariantes[]>(`${RUTA_CONCILIACION(businessId)}/variants`);
}

/** El stock rechazado de la ultima carga, frente a la conciliacion. No vuelve a importar nada. */
export function getStockRechazadoConciliacionLucia(businessId: string) {
  return request<import("@/lib/conciliacion-lucia").InformeDeStock>(`${RUTA_CONCILIACION(businessId)}/stock-report`);
}

// ---------------------------------------------------------------- variantes desde Lucia (Fase 2B)

const RUTA_VARIANTES = (businessId: string) => `${RUTA_LUCIA(businessId)}/variant-groups`;

/** Los grupos de variantes del negocio, con su identificacion en Lucia y sus unidades por ubicacion. */
export function getGruposDeVariantesLucia(businessId: string) {
  return request<import("@/lib/variantes-lucia").GrupoConEstado[]>(RUTA_VARIANTES(businessId));
}

/** Las referencias de Lucia que parecen variantes del generico, con el atributo sugerido. Solo lee. */
export function getPropuestaDeVariantesLucia(businessId: string, generico: string) {
  return request<import("@/lib/variantes-lucia").PropuestaDeSeparacion>(
    `${RUTA_VARIANTES(businessId)}/proposal?${new URLSearchParams({ generico })}`);
}

/** Que pasaria al separar el generico. No escribe nada. */
export function revisarSeparacionLucia(businessId: string, separacion: import("@/lib/variantes-lucia").Separacion) {
  return request<import("@/lib/variantes-lucia").RevisionDeSeparacion>(`${RUTA_VARIANTES(businessId)}/split-preview`, {
    method: "POST",
    body: JSON.stringify(separacion),
  });
}

/** Separa con la huella de la vista previa: si algo cambio, el backend no hace nada (409). */
export function separarVariantesLucia(businessId: string, body: {
  separacion: import("@/lib/variantes-lucia").Separacion;
  huella: string;
  motivo: string | null;
  clave: string;
}) {
  return request<import("@/lib/variantes-lucia").HechoDeVariantes>(`${RUTA_VARIANTES(businessId)}/split`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

/** Que pasaria al repartir unidades del generico a sus variantes. No mueve nada. */
export function revisarRepartoLucia(businessId: string, generico: string,
                                    repartos: import("@/lib/variantes-lucia").Reparto[]) {
  return request<import("@/lib/variantes-lucia").RevisionDeReparto>(`${RUTA_VARIANTES(businessId)}/distribute-preview`, {
    method: "POST",
    body: JSON.stringify({ generico, repartos }),
  });
}

export function repartirVariantesLucia(businessId: string, body: {
  reparto: { generico: string; repartos: import("@/lib/variantes-lucia").Reparto[] };
  huella: string;
  motivo: string | null;
  clave: string;
}) {
  return request<import("@/lib/variantes-lucia").HechoDeVariantes>(`${RUTA_VARIANTES(businessId)}/distribute`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

/** Las referencias de Lucia sin vinculo que parecen otra variante del grupo. Solo lee. */
export function getCandidatasDelGrupoLucia(businessId: string, grupo: string) {
  return request<import("@/lib/variantes-lucia").CandidataDelGrupo[]>(
    `${RUTA_VARIANTES(businessId)}/candidates?${new URLSearchParams({ grupo })}`);
}

/** Que pasaria al agregar la variante al grupo. No escribe nada. */
export function revisarAgregadoLucia(businessId: string, agregado: import("@/lib/variantes-lucia").Agregado) {
  return request<import("@/lib/variantes-lucia").RevisionDeAgregado>(`${RUTA_VARIANTES(businessId)}/add-preview`, {
    method: "POST",
    body: JSON.stringify(agregado),
  });
}

/** Agrega con la huella de la vista previa: si el grupo o la referencia cambiaron, no hace nada (409). */
export function agregarVarianteLucia(businessId: string, body: {
  agregado: import("@/lib/variantes-lucia").Agregado;
  huella: string;
  motivo: string | null;
  clave: string;
}) {
  return request<import("@/lib/variantes-lucia").HechoDeVariantes>(`${RUTA_VARIANTES(businessId)}/add`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function getOperacionesDeVariantesLucia(businessId: string, page = 0, size = 25) {
  return request<import("@/lib/variantes-lucia").HistorialDeVariantes>(
    `${RUTA_VARIANTES(businessId)}/operations?page=${page}&size=${size}`);
}

/** El maestro de insumos de abastecimiento (V246): modalidad, origen, limites por categoria. */
export function getMaestroDeInsumos(businessId: string) {
  return request<import("@/types").InsumoDelMaestroConEntrega[]>(
    `/api/businesses/${businessId}/abastecimiento-maestro/insumos`,
  );
}

export function guardarInsumoDelMaestro(
  businessId: string,
  insumo: Omit<import("@/types").InsumoDelMaestro, "id"> & { id?: string | null },
) {
  const { id, ...cuerpo } = insumo;
  return request<import("@/types").InsumoDelMaestro>(
    id
      ? `/api/businesses/${businessId}/abastecimiento-maestro/insumos/${id}`
      : `/api/businesses/${businessId}/abastecimiento-maestro/insumos`,
    { method: id ? "PUT" : "POST", body: JSON.stringify(cuerpo) },
  );
}

export function getCategoriasDeSedes(businessId: string) {
  return request<{ nombre: string; categoria: import("@/types").CategoriaDeSede }[]>(
    `/api/businesses/${businessId}/abastecimiento-maestro/categorias`,
  );
}

export function guardarCategoriaDeSede(businessId: string, nombre: string, categoria: string | null) {
  return request<{ nombre: string; categoria: import("@/types").CategoriaDeSede }[]>(
    `/api/businesses/${businessId}/abastecimiento-maestro/categorias`,
    { method: "PUT", body: JSON.stringify({ nombre, categoria }) },
  );
}

// ---------------------------------------------------------------------------
// Profesiogramas (Equivida, V257)
// ---------------------------------------------------------------------------

const RUTA_PROF = (businessId: string) => `/api/businesses/${businessId}/profesiogramas`;

export function getFuenteDeProfesiogramas(businessId: string) {
  return request<import("@/types").FuenteDeProfesiogramas>(`${RUTA_PROF(businessId)}/fuente`);
}

export interface FuenteDeProfesiogramasInput {
  baseUrl: string;
  usuario: string;
  /** Vacia: se conserva la guardada. Nunca vuelve del backend. */
  clave: string;
  macroProceso: string;
  subdocumento: string;
  habilitada: boolean;
}

export function guardarFuenteDeProfesiogramas(businessId: string, datos: FuenteDeProfesiogramasInput) {
  return request<import("@/types").FuenteDeProfesiogramas>(`${RUTA_PROF(businessId)}/fuente`, {
    method: "PUT",
    body: JSON.stringify(datos),
  });
}

export function sincronizarProfesiogramas(businessId: string) {
  return request<{ resultado: string; documentos: number; nuevos: number; cambiados: number; inactivados: number;
    errores: number; detalles: string[] }>(`${RUTA_PROF(businessId)}/sincronizar`, { method: "POST" });
}

export function getCelularesDeProfesiogramas(businessId: string) {
  return request<import("@/types").CelularDeProfesiogramas[]>(`${RUTA_PROF(businessId)}/telefonos`);
}

export function agregarCelularDeProfesiogramas(businessId: string, telefono: string, nombre: string | null) {
  return request<import("@/types").CelularDeProfesiogramas[]>(`${RUTA_PROF(businessId)}/telefonos`, {
    method: "POST",
    body: JSON.stringify({ telefono, nombre }),
  });
}

export function quitarCelularDeProfesiogramas(businessId: string, id: string) {
  return request<import("@/types").CelularDeProfesiogramas[]>(`${RUTA_PROF(businessId)}/telefonos/${id}`, { method: "DELETE" });
}

export function getDocumentosDeProfesiogramas(businessId: string) {
  return request<import("@/types").DocumentoDeProfesiograma[]>(`${RUTA_PROF(businessId)}/documentos`);
}

export function subirProfesiograma(businessId: string, file: File, empresa: string) {
  const body = new FormData();
  body.append("file", file);
  body.append("empresa", empresa);
  return enviarFormulario<import("@/types").VersionDeProfesiograma>(`${RUTA_PROF(businessId)}/documentos`, body,
    "No se pudo subir el profesiograma");
}

export function getVersionDeProfesiograma(businessId: string, versionId: string) {
  return request<import("@/types").DetalleDeVersion>(`${RUTA_PROF(businessId)}/versiones/${versionId}`);
}

export function procesarVersionDeProfesiograma(businessId: string, versionId: string) {
  return request<import("@/types").VersionDeProfesiograma>(`${RUTA_PROF(businessId)}/versiones/${versionId}/procesar`,
    { method: "POST" });
}

export function validarVersionDeProfesiograma(businessId: string, versionId: string) {
  return request<import("@/types").VersionDeProfesiograma>(`${RUTA_PROF(businessId)}/versiones/${versionId}/validar`,
    { method: "POST" });
}

export function rechazarVersionDeProfesiograma(businessId: string, versionId: string, motivo: string) {
  return request<import("@/types").VersionDeProfesiograma>(`${RUTA_PROF(businessId)}/versiones/${versionId}/rechazar`,
    { method: "POST", body: JSON.stringify({ motivo }) });
}

export function buscarEmpresasConProfesiograma(businessId: string, q: string) {
  return request<import("@/types").DocumentoDeProfesiograma[]>(
    `${RUTA_PROF(businessId)}/empresas?q=${encodeURIComponent(q)}`);
}

export function consultarProfesiograma(businessId: string,
                                       datos: { documentoId: string; cargo: string; tipo: string; ordenRef?: string }) {
  return request<import("@/types").RespuestaDeProfesiograma>(`${RUTA_PROF(businessId)}/consultas`, {
    method: "POST",
    body: JSON.stringify(datos),
  });
}

export function confirmarConsultaDeProfesiograma(businessId: string, consultaId: string) {
  return request<{ ok: boolean }>(`${RUTA_PROF(businessId)}/consultas/${consultaId}/confirmar`, { method: "POST" });
}

export function escalarConsultaDeProfesiograma(businessId: string, consultaId: string, motivo: string) {
  return request<{ ok: boolean }>(`${RUTA_PROF(businessId)}/consultas/${consultaId}/escalar`, {
    method: "POST",
    body: JSON.stringify({ motivo }),
  });
}

// ---------------------------------------------------------------------------
// Respuestas a las campanas de plantillas (V262)
// ---------------------------------------------------------------------------

export function getRespuestasDeCampana(businessId: string, campaignId: string) {
  return request<import("@/types").RespuestasDeCampana>(
    `/api/businesses/${businessId}/template-campaigns/${campaignId}/respuestas`);
}

export function elegirEventoDeCampana(businessId: string, campaignId: string, eventId: string | null) {
  return request<import("@/types").RespuestasDeCampana>(
    `/api/businesses/${businessId}/template-campaigns/${campaignId}/evento-si-responden`,
    { method: "PUT", body: JSON.stringify({ eventId }) },
  );
}

/** El mensaje de la fase 2 de la campana; vacio lo quita (V272). */
export function guardarMensajeDeCampana(businessId: string, campaignId: string, mensaje: string) {
  return request<import("@/types").RespuestasDeCampana>(
    `/api/businesses/${businessId}/template-campaigns/${campaignId}/mensaje-si-responden`,
    { method: "PUT", body: JSON.stringify({ mensaje }) },
  );
}

// ---------- Tienda > Clientes (V268) ----------

function rutaDeClientes(businessId: string, resto = "") {
  return `/api/businesses/${businessId}/customers${resto}`;
}

/** Los filtros como query: los vacios no viajan. */
export function consultaDeClientes(filtros: CustomerFilters & { page?: number; size?: number }): string {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(filtros)) {
    if (v === undefined || v === null || String(v).trim() === "") continue;
    q.set(k, String(v).trim());
  }
  return q.size ? `?${q}` : "";
}

export function listCustomers(businessId: string, filtros: CustomerFilters & { page?: number; size?: number }) {
  return request<CustomerPage>(rutaDeClientes(businessId, consultaDeClientes(filtros)));
}

export function listCustomerCities(businessId: string) {
  return request<CustomerCity[]>(rutaDeClientes(businessId, "/cities"));
}

export type CustomerInput = {
  name: string;
  phone?: string | null;
  email?: string | null;
  document?: string | null;
  address?: string | null;
  city?: string | null;
  typeId?: string | null;
};

export function createCustomer(businessId: string, datos: CustomerInput) {
  return request<Customer>(rutaDeClientes(businessId), { method: "POST", body: JSON.stringify(datos) });
}

export function updateCustomer(businessId: string, customerId: string, datos: CustomerInput) {
  return request<Customer>(rutaDeClientes(businessId, `/${customerId}`), {
    method: "PUT",
    body: JSON.stringify(datos),
  });
}

export function deleteCustomer(businessId: string, customerId: string) {
  return request<void>(rutaDeClientes(businessId, `/${customerId}`), { method: "DELETE" });
}

export function listCustomerTypes(businessId: string) {
  return request<CustomerType[]>(rutaDeClientes(businessId, "/types"));
}

/** Sin opciones nace sin criterio y en OFF, como antes de la V275. */
export function createCustomerType(
  businessId: string,
  name: string,
  opciones: { criteria?: string | null; mode?: ModoDeClasificacion; requiresAuthorization?: boolean } = {},
) {
  return request<CustomerType>(rutaDeClientes(businessId, "/types"), {
    method: "POST",
    body: JSON.stringify({ name, ...opciones }),
  });
}

export function renameCustomerType(businessId: string, typeId: string, name: string) {
  return updateCustomerType(businessId, typeId, { name });
}

/**
 * Nombre, criterio y modo (V275). Lo que no se manda no se toca; un criterio
 * vacio ("") lo quita. No le cambia el tipo a ningun cliente.
 */
export function updateCustomerType(
  businessId: string,
  typeId: string,
  cambios: { name?: string; criteria?: string; mode?: ModoDeClasificacion; requiresAuthorization?: boolean },
) {
  return request<CustomerType>(rutaDeClientes(businessId, `/types/${typeId}`), {
    method: "PUT",
    body: JSON.stringify(cambios),
  });
}

/** Lo que el cliente compartio por el chat despues de pagar una compra mayorista (Fase 3). Solo lectura. */
export function customerCommercialDetails(businessId: string, customerId: string) {
  return request<CustomerCommercialDetails[]>(rutaDeClientes(businessId, `/${customerId}/commercial-details`));
}

/** Las decisiones sobre el tipo de un cliente, de la mas reciente a la mas vieja (solo lectura). */
export function customerTypeHistory(businessId: string, customerId: string, limit = 50) {
  return request<CustomerTypeAssignment[]>(
    rutaDeClientes(businessId, `/${customerId}/type-history?limit=${limit}`),
  );
}

/**
 * Las sugerencias de tipo de cliente de la IA (V285), de la mas nueva a la
 * mas vieja. `pending` son las pendientes del negocio, filtre lo que filtre.
 */
export function listTypeSuggestions(
  businessId: string,
  filtros: { status?: EstadoDeSugerencia | "ALL"; type?: string; page?: number; size?: number } = {},
) {
  const q = new URLSearchParams();
  if (filtros.status && filtros.status !== "ALL") q.set("status", filtros.status);
  if (filtros.type) q.set("type", filtros.type);
  if (filtros.page) q.set("page", String(filtros.page));
  if (filtros.size) q.set("size", String(filtros.size));
  const consulta = q.toString();
  return request<CustomerTypeSuggestionPage>(
    rutaDeClientes(businessId, `/type-suggestions${consulta ? `?${consulta}` : ""}`),
  );
}

/** Una sugerencia con las promociones que recibiria el cliente si se aprueba. */
export function getTypeSuggestion(businessId: string, suggestionId: string) {
  return request<CustomerTypeSuggestionDetail>(rutaDeClientes(businessId, `/type-suggestions/${suggestionId}`));
}

/**
 * Aprueba: el cliente pasa a tener el tipo sugerido (y, si era un contacto, se
 * registra). Quien aprueba sale de la sesion.
 */
export function approveTypeSuggestion(
  businessId: string,
  suggestionId: string,
  datos: { verificationConfirmed: boolean; customerName?: string | null },
) {
  return request<{ customerId: string; customerCreated: boolean }>(
    rutaDeClientes(businessId, `/type-suggestions/${suggestionId}/approve`),
    { method: "POST", body: JSON.stringify(datos) },
  );
}

/** Rechaza: el tipo no cambia. */
export function rejectTypeSuggestion(businessId: string, suggestionId: string, note?: string | null) {
  return request<void>(rutaDeClientes(businessId, `/type-suggestions/${suggestionId}/reject`), {
    method: "POST",
    body: JSON.stringify({ note: note ?? null }),
  });
}

/** Con `unassign`, se le quita antes a sus clientes; sin eso, un tipo con clientes no se borra. */
export function deleteCustomerType(businessId: string, typeId: string, unassign: boolean) {
  return request<{ unassignedCustomers: number }>(
    rutaDeClientes(businessId, `/types/${typeId}${unassign ? "?unassign=true" : ""}`),
    { method: "DELETE" },
  );
}

/** La revision del Excel: no guarda nada. */
export function previewCustomerImport(businessId: string, file: File) {
  const body = new FormData();
  body.append("file", file);
  return enviarFormulario<CustomerImportPreview>(rutaDeClientes(businessId, "/import/preview"), body,
    "No se pudo revisar el Excel");
}

/** Guarda las filas nuevas del Excel; los tipos que faltan solo se crean con `createTypes`. */
export function importCustomers(businessId: string, file: File, createTypes: boolean) {
  const body = new FormData();
  body.append("file", file);
  return enviarFormulario<CustomerImportResult>(
    rutaDeClientes(businessId, `/import${createTypes ? "?createTypes=true" : ""}`), body,
    "No se pudo importar el Excel");
}

export type CustomerSelection = {
  customerIds?: string[];
  allMatching?: boolean;
  filters?: CustomerFilters;
  excludedIds?: string[];
};

/** Los elegidos a una lista de difusion nueva. No envia nada. */
export function customersToBroadcastList(
  businessId: string,
  seleccion: CustomerSelection,
  listName: string,
  channelId: string | null,
) {
  return request<CustomerBroadcastList>(rutaDeClientes(businessId, "/broadcast-list"), {
    method: "POST",
    body: JSON.stringify({ ...seleccion, listName, channelId }),
  });
}

export function customersFromConversations(businessId: string, conversationIds: string[]) {
  return request<CustomersFromChats>(rutaDeClientes(businessId, "/from-conversations"), {
    method: "POST",
    body: JSON.stringify({ conversationIds }),
  });
}

/** De esos telefonos, los que ya tienen cliente (normalizados). */
export function registeredCustomerPhones(businessId: string, phones: string[]) {
  return request<string[]>(rutaDeClientes(businessId, "/registered-phones"), {
    method: "POST",
    body: JSON.stringify({ phones }),
  });
}

/** Los agentes que se le pueden asignar a un cliente (los de WhatsApp del negocio), con cuantos tiene cada uno. */
export function listCustomerAgents(businessId: string) {
  return request<CustomerAgentOption[]>(rutaDeClientes(businessId, "/agents"));
}

/** Pone ese agente a los elegidos, o se lo quita con `agentId` null. No cambia su tipo ni otros datos. */
export function assignCustomerAgent(businessId: string, seleccion: CustomerSelection, agentId: string | null) {
  return request<CustomerAgentAssignment>(rutaDeClientes(businessId, "/agent"), {
    method: "POST",
    body: JSON.stringify({ ...seleccion, agentId }),
  });
}

// ---------------------------------------------------------------- reglas de despacho por destino (V305)

/** Tienda > Inventario > Reglas de despacho: configuracion, ubicaciones, destinos y estado. */
export function getDispatchRules(businessId: string) {
  return request<import("@/lib/admin/reglas-de-despacho").DispatchRules>(`${inventario(businessId)}/dispatch-rules`);
}

/** Guarda TODA la configuracion con la version leida; 409 si otro guardo antes. */
export function saveDispatchRules(
  businessId: string,
  body: import("@/lib/admin/reglas-de-despacho").DispatchRulesRequest,
) {
  return request<import("@/lib/admin/reglas-de-despacho").DispatchRules>(`${inventario(businessId)}/dispatch-rules`, {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

/** Simula desde que ubicaciones saldria un pedido. No reserva ni descuenta nada. */
export function simulateDispatch(
  businessId: string,
  body: import("@/lib/admin/reglas-de-despacho").DispatchSimulationRequest,
) {
  return request<import("@/lib/admin/reglas-de-despacho").DispatchSimulation>(
    `${inventario(businessId)}/dispatch-rules/simulations`,
    { method: "POST", body: JSON.stringify(body) },
  );
}

/** Enciende o apaga el motor en los pedidos reales del negocio (Fase 2, V318). */
export function setDispatchOperation(businessId: string, active: boolean) {
  return request<import("@/lib/admin/reglas-de-despacho").DispatchStatus>(
    `${inventario(businessId)}/dispatch-rules/operation`,
    { method: "POST", body: JSON.stringify({ active }) },
  );
}

// ---------------------------------------------------------------- despacho de cada pedido (V318)

type DespachoDelPedidoApi = import("@/lib/admin/despacho-del-pedido").DespachoDelPedido;
const despachoDe = (businessId: string, orderId: string) =>
  `/api/businesses/${businessId}/orders/${orderId}/dispatch`;

/** La asignacion de inventario y el despacho de un pedido; recomienda si hace falta. */
export function getOrderDispatch(businessId: string, orderId: string) {
  return request<DespachoDelPedidoApi>(despachoDe(businessId, orderId));
}

export function recalculateOrderDispatch(businessId: string, orderId: string) {
  return request<DespachoDelPedidoApi>(`${despachoDe(businessId, orderId)}/recalculate`, { method: "POST" });
}

export function acceptOrderDispatch(businessId: string, orderId: string, version: number) {
  return request<DespachoDelPedidoApi>(`${despachoDe(businessId, orderId)}/accept`, {
    method: "POST",
    body: JSON.stringify({ version }),
  });
}

export function decideOrderDispatch(
  businessId: string,
  orderId: string,
  body: import("@/lib/admin/despacho-del-pedido").DecisionDeDespacho,
) {
  return request<DespachoDelPedidoApi>(despachoDe(businessId, orderId), { method: "PUT", body: JSON.stringify(body) });
}

export function setOrderPaymentTiming(
  businessId: string,
  orderId: string,
  paymentTiming: import("@/lib/admin/despacho-del-pedido").ModalidadDePago,
) {
  return request<DespachoDelPedidoApi>(`${despachoDe(businessId, orderId)}/payment-timing`, {
    method: "PUT",
    body: JSON.stringify({ paymentTiming }),
  });
}

export function startOrderPreparation(businessId: string, orderId: string, version: number) {
  return request<DespachoDelPedidoApi>(`${despachoDe(businessId, orderId)}/preparation`, {
    method: "POST",
    body: JSON.stringify({ version }),
  });
}

export function confirmOrderShipment(businessId: string, orderId: string, version: number) {
  return request<DespachoDelPedidoApi>(`${despachoDe(businessId, orderId)}/shipment`, {
    method: "POST",
    body: JSON.stringify({ version }),
  });
}

export function registerOrderReturn(businessId: string, orderId: string) {
  return request<DespachoDelPedidoApi>(`${despachoDe(businessId, orderId)}/return`, { method: "POST" });
}

export function retryOrderDispatchLucia(businessId: string, orderId: string) {
  return request<DespachoDelPedidoApi>(`${despachoDe(businessId, orderId)}/lucia`, { method: "POST" });
}

export function registerOrderDelivery(businessId: string, orderId: string, version: number) {
  return request<DespachoDelPedidoApi>(`${despachoDe(businessId, orderId)}/delivery`, {
    method: "POST",
    body: JSON.stringify({ version }),
  });
}

/** Resolucion administrativa en Lucia: se reviso alla si el pedido entro (o se registro a mano). */
export function resolveOrderLucia(
  businessId: string,
  orderId: string,
  body: { registered: boolean; consecutive: number | null; note: string },
) {
  return request<DespachoDelPedidoApi>(`/api/businesses/${businessId}/orders/${orderId}/lucia/resolution`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

/** Cada ubicacion con su sucursal de Lucia (subsidiary_id). */
export function getLuciaLocationLinks(businessId: string) {
  return request<import("@/lib/admin/despacho-del-pedido").VinculosConLucia>(`${inventario(businessId)}/lucia-links`);
}

/** Reemplaza los vinculos de las ubicaciones nombradas; null quita el vinculo. */
export function saveLuciaLocationLinks(businessId: string, subsidiaries: Record<string, number | null>) {
  return request<import("@/lib/admin/despacho-del-pedido").VinculosConLucia>(`${inventario(businessId)}/lucia-links`, {
    method: "PUT",
    body: JSON.stringify({ subsidiaries }),
  });
}

/** Superadmin: si la asignacion por destino esta autorizada para el negocio. */
export function getDispatchRouting(businessId: string) {
  return request<import("@/lib/admin/reglas-de-despacho").DispatchStatus>(
    `/api/platform/businesses/${businessId}/dispatch-routing`,
  );
}

/** Superadmin: autoriza o revoca. No enciende el comportamiento real ni borra reglas. */
export function setDispatchRouting(businessId: string, enabled: boolean) {
  return request<import("@/lib/admin/reglas-de-despacho").DispatchStatus>(
    `/api/platform/businesses/${businessId}/dispatch-routing`,
    { method: "PUT", body: JSON.stringify({ enabled }) },
  );
}

// ---------- Enlace para conectar WhatsApp sin entrar al panel ----------

export function crearEnlaceDeConexion(businessId: string) {
  return request<{ token: string; expiresAt: string }>(`/api/businesses/${businessId}/channels/meta/link`, {
    method: "POST",
  });
}

export function verEnlaceDeConexion(token: string) {
  return request<MetaSetup & { negocio: string }>(`/api/conexion/${encodeURIComponent(token)}`, { auth: false });
}

export function conectarConEnlace(
  token: string,
  datos: {
    code: string;
    wabaId: string | null;
    phoneNumberId: string | null;
    coexistence: boolean;
    redirectUri?: string;
  },
) {
  return request<{ displayNumber: string | null }>(`/api/conexion/${encodeURIComponent(token)}`, {
    auth: false,
    method: "POST",
    body: JSON.stringify(datos),
  });
}

// ---------------------------------------------------------------- flota

const flota = (businessId: string) => `/api/businesses/${businessId}/flota`;
const RUTA_DE_FLOTA = { VEHICULO: "vehiculos", CONDUCTOR: "conductores" } as const;

export function getVencimientosDeFlota(businessId: string) {
  return request<import("@/types").AvisoDeFlota[]>(`${flota(businessId)}/vencimientos`);
}

export function getVehiculos(businessId: string) {
  return request<import("@/types").Vehiculo[]>(`${flota(businessId)}/vehiculos`);
}

export function getConductores(businessId: string) {
  return request<import("@/types").Conductor[]>(`${flota(businessId)}/conductores`);
}

export function getVehiculo(businessId: string, id: string) {
  return request<import("@/types").Vehiculo>(`${flota(businessId)}/vehiculos/${encodeURIComponent(id)}`);
}

export function getConductor(businessId: string, id: string) {
  return request<import("@/types").Conductor>(`${flota(businessId)}/conductores/${encodeURIComponent(id)}`);
}

/** Los de todos los vehiculos o los de todos los conductores: la lista muestra cuando vence lo principal de cada uno. */
export function getTodosLosDocumentosDeFlota(businessId: string, dueno: import("@/types").DuenoDeDocumento) {
  return request<import("@/types").DocumentoDeFlota[]>(`${flota(businessId)}/${RUTA_DE_FLOTA[dueno]}/documentos`);
}

export function getAsignacionesDeFlota(businessId: string) {
  return request<import("@/types").AsignacionDeFlota[]>(`${flota(businessId)}/asignaciones`);
}

/** Sin `desde` empieza hoy. */
export function asignarConductor(
  businessId: string,
  datos: { vehiculoId: string; conductorId: string; desde: string | null; notas: string | null },
) {
  return request<import("@/types").AsignacionDeFlota>(`${flota(businessId)}/asignaciones`, {
    method: "POST",
    body: JSON.stringify(datos),
  });
}

export function terminarAsignacionDeFlota(businessId: string, id: string) {
  return request<void>(`${flota(businessId)}/asignaciones/${id}/terminar`, { method: "POST" });
}

/** El GPS y el combustible de un vehiculo. Lo que no se ha llenado no viene. */
export function getEquipos(businessId: string, vehiculoId: string) {
  return request<import("@/types").EquipoDeFlota[]>(`${flota(businessId)}/vehiculos/${encodeURIComponent(vehiculoId)}/equipos`);
}

export function saveEquipo(
  businessId: string,
  vehiculoId: string,
  clase: import("@/types").ClaseDeEquipo,
  datos: import("@/types").EquipoInput,
) {
  return request<import("@/types").EquipoDeFlota>(`${flota(businessId)}/vehiculos/${vehiculoId}/equipos/${clase}`, {
    method: "PUT",
    body: JSON.stringify(datos),
  });
}

/** Tipos de GPS, medios de combustible y cursos. La primera vez el backend los llena. */
export function getCatalogoDeFlota(businessId: string) {
  return request<import("@/types").ElementoDeCatalogo[]>(`${flota(businessId)}/catalogo`);
}

/** Agrega (sin id) o cambia un elemento. */
export function saveElementoDeFlota(
  businessId: string,
  id: string | null,
  datos: Omit<import("@/types").ElementoDeCatalogo, "id">,
) {
  return request<import("@/types").ElementoDeCatalogo>(`${flota(businessId)}/catalogo${id ? `/${id}` : ""}`, {
    method: id ? "PUT" : "POST",
    body: JSON.stringify(datos),
  });
}

export function getMantenimientos(businessId: string) {
  return request<import("@/types").Mantenimiento[]>(`${flota(businessId)}/mantenimientos`);
}

export function getAvisosDeMantenimiento(businessId: string) {
  return request<import("@/types").AvisoDeMantenimiento[]>(`${flota(businessId)}/mantenimientos/avisos`);
}

/** Registra (sin id) o corrige un mantenimiento. */
export function saveMantenimiento(businessId: string, id: string | null, datos: import("@/types").MantenimientoInput) {
  return request<import("@/types").Mantenimiento>(`${flota(businessId)}/mantenimientos${id ? `/${id}` : ""}`, {
    method: id ? "PUT" : "POST",
    body: JSON.stringify(datos),
  });
}

export function deleteMantenimiento(businessId: string, id: string) {
  return request<void>(`${flota(businessId)}/mantenimientos/${id}`, { method: "DELETE" });
}

const contratos = (businessId: string) => `${flota(businessId)}/contratos`;

export function getClientesDeTransporte(businessId: string) {
  return request<import("@/types").ClienteDeTransporte[]>(`${flota(businessId)}/clientes`);
}

export function getContratos(businessId: string) {
  return request<import("@/types").Contrato[]>(contratos(businessId));
}

export function getRequisitosDeServicio(businessId: string) {
  return request<import("@/types").RequisitoDeServicio[]>(`${flota(businessId)}/requisitos`);
}

/** Que le falta a cada vehiculo del contrato para cumplir lo que se le exige. */
export function getFaltasDeContrato(businessId: string, id: string) {
  return request<import("@/types").FaltaDeContrato[]>(`${contratos(businessId)}/${id}/faltas`);
}

/** Crea (sin id) o cambia uno de los tres. */
export function saveComercialDeFlota(
  businessId: string,
  que: "clientes" | "contratos" | "requisitos",
  id: string | null,
  datos: import("@/types").ClienteDeTransporteInput | import("@/types").ContratoInput | import("@/types").RequisitoInput,
) {
  return request<{ id: string }>(`${flota(businessId)}/${que}${id ? `/${id}` : ""}`, {
    method: id ? "PUT" : "POST",
    body: JSON.stringify(datos),
  });
}

export function cambiarVehiculoDeContrato(businessId: string, id: string, vehiculoId: string, poner: boolean) {
  return request<void>(`${contratos(businessId)}/${id}/vehiculos/${vehiculoId}`, { method: poner ? "PUT" : "DELETE" });
}

export function deleteRequisitoDeServicio(businessId: string, id: string) {
  return request<void>(`${flota(businessId)}/requisitos/${id}`, { method: "DELETE" });
}

/** Crea (sin id) o cambia la ficha. */
export function saveFichaDeFlota(
  businessId: string,
  dueno: import("@/types").DuenoDeDocumento,
  id: string | null,
  ficha: import("@/types").VehiculoInput | import("@/types").ConductorInput,
) {
  return request<{ id: string }>(`${flota(businessId)}/${RUTA_DE_FLOTA[dueno]}${id ? `/${id}` : ""}`, {
    method: id ? "PUT" : "POST",
    body: JSON.stringify(ficha),
  });
}

export function getDocumentosDeFlota(businessId: string, dueno: import("@/types").DuenoDeDocumento, id: string) {
  return request<import("@/types").DocumentoDeFlota[]>(
    `${flota(businessId)}/${RUTA_DE_FLOTA[dueno]}/${encodeURIComponent(id)}/documentos`,
  );
}

export function addDocumentoDeFlota(
  businessId: string,
  dueno: import("@/types").DuenoDeDocumento,
  id: string,
  datos: FormData,
) {
  return enviarFormulario<import("@/types").DocumentoDeFlota>(
    `${flota(businessId)}/${RUTA_DE_FLOTA[dueno]}/${id}/documentos`, datos, "No se pudo guardar el documento",
  );
}

export function updateDocumentoDeFlota(
  businessId: string,
  dueno: import("@/types").DuenoDeDocumento,
  documentoId: string,
  datos: import("@/types").DocumentoDeFlotaInput,
) {
  return request<import("@/types").DocumentoDeFlota>(
    `${flota(businessId)}/${RUTA_DE_FLOTA[dueno]}/documentos/${documentoId}`,
    { method: "PUT", body: JSON.stringify(datos) },
  );
}

export function getArchivoDeFlota(businessId: string, dueno: import("@/types").DuenoDeDocumento, documentoId: string) {
  return request<{ url: string }>(
    `${flota(businessId)}/${RUTA_DE_FLOTA[dueno]}/documentos/${documentoId}/archivo`,
  );
}

export function deleteDocumentoDeFlota(
  businessId: string,
  dueno: import("@/types").DuenoDeDocumento,
  documentoId: string,
) {
  return request<void>(`${flota(businessId)}/${RUTA_DE_FLOTA[dueno]}/documentos/${documentoId}`, { method: "DELETE" });
}

// ---------------------------------------------------------------- servicios del transporte

const servicios = (businessId: string) => `${flota(businessId)}/servicios`;
const mensuales = (businessId: string) => `${flota(businessId)}/mensuales`;

/** Hasta tres meses por consulta. */
export function getServicios(businessId: string, desde: string, hasta: string) {
  return request<import("@/types").Servicio[]>(`${servicios(businessId)}?${new URLSearchParams({ desde, hasta })}`);
}

export function getServicio(businessId: string, id: string) {
  return request<import("@/types").Servicio>(`${servicios(businessId)}/${encodeURIComponent(id)}`);
}

export function getOpcionesDeServicio(businessId: string) {
  return request<import("@/types").OpcionesDeServicio>(`${servicios(businessId)}/opciones`);
}

export function getMisServicios(businessId: string) {
  return request<import("@/types").AgendaDeConductor>(`${servicios(businessId)}/mios`);
}

export function saveServicio(businessId: string, id: string | null, datos: import("@/types").ServicioInput) {
  return request<import("@/types").Servicio>(`${servicios(businessId)}${id ? `/${encodeURIComponent(id)}` : ""}`, {
    method: id ? "PUT" : "POST",
    body: JSON.stringify(datos),
  });
}

/** Que no se cumple, antes de guardar. */
export function revisarServicio(
  businessId: string,
  id: string | null,
  datos: Pick<import("@/types").ServicioInput, "contratoId" | "fecha" | "horaSalida" | "horaFin" | "vehiculoId" | "conductorId">,
) {
  return request<import("@/types").PuntoDeRevision[]>(`${servicios(businessId)}/revision`, {
    method: "POST",
    body: JSON.stringify({ ...datos, id }),
  });
}

export function cancelarServicio(businessId: string, id: string) {
  return request<void>(`${servicios(businessId)}/${encodeURIComponent(id)}/cancelar`, { method: "POST" });
}

export function iniciarServicio(
  businessId: string,
  id: string,
  datos: { kilometraje: number; combustible: import("@/types").CombustibleDeServicio; notas: string | null },
) {
  return request<import("@/types").Servicio>(`${servicios(businessId)}/${encodeURIComponent(id)}/iniciar`, {
    method: "POST",
    body: JSON.stringify(datos),
  });
}

export function hacerPreoperacionalDeServicio(businessId: string, id: string, datos: FormData) {
  return enviarFormulario<import("@/types").Servicio>(
    `${servicios(businessId)}/${encodeURIComponent(id)}/preoperacional`, datos, "No se pudo guardar el preoperacional",
  );
}

export function finalizarServicio(businessId: string, id: string, datos: FormData) {
  return enviarFormulario<import("@/types").Servicio>(
    `${servicios(businessId)}/${encodeURIComponent(id)}/finalizar`, datos, "No se pudo finalizar el servicio",
  );
}

export function getMensuales(businessId: string) {
  return request<import("@/types").AsignacionMensual[]>(mensuales(businessId));
}

/** Las tres dicen cuantos servicios crearon o quitaron. */
export function saveMensual(businessId: string, id: string | null, datos: import("@/types").AsignacionMensualInput) {
  return request<{ servicios: number }>(`${mensuales(businessId)}${id ? `/${encodeURIComponent(id)}` : ""}`, {
    method: id ? "PUT" : "POST",
    body: JSON.stringify(datos),
  });
}

export function regenerarMensual(businessId: string, id: string) {
  return request<{ servicios: number }>(`${mensuales(businessId)}/${encodeURIComponent(id)}/regenerar`, { method: "POST" });
}

export function deleteMensual(businessId: string, id: string) {
  return request<{ servicios: number }>(`${mensuales(businessId)}/${encodeURIComponent(id)}`, { method: "DELETE" });
}

export function revisarMensual(businessId: string, id: string | null, datos: import("@/types").AsignacionMensualInput) {
  return request<import("@/types").PuntoDeRevision[]>(
    `${mensuales(businessId)}/revision${id ? `?id=${encodeURIComponent(id)}` : ""}`,
    { method: "POST", body: JSON.stringify(datos) },
  );
}

// ---------------------------------------------------------------- preoperacionales

const preoperacionales = (businessId: string) => `${flota(businessId)}/preoperacionales`;

export function getFormatoPreoperacional(businessId: string) {
  return request<import("@/types").FormatoPreoperacional>(`${preoperacionales(businessId)}/formato`);
}

/** Sin fechas, los de los ultimos 30 dias. */
export function getPreoperacionales(businessId: string, desde?: string, hasta?: string) {
  const q = new URLSearchParams();
  if (desde) q.set("desde", desde);
  if (hasta) q.set("hasta", hasta);
  return request<import("@/types").ResumenDePreoperacional[]>(`${preoperacionales(businessId)}${q.size ? `?${q}` : ""}`);
}

export function getPreoperacional(businessId: string, id: string) {
  return request<import("@/types").Preoperacional>(`${preoperacionales(businessId)}/${encodeURIComponent(id)}`);
}

export function hacerPreoperacional(businessId: string, datos: FormData) {
  return enviarFormulario<{ id: string }>(preoperacionales(businessId), datos, "No se pudo guardar el preoperacional");
}

export function getEnlacesDePreoperacional(businessId: string) {
  return request<import("@/types").EnlaceDePreoperacional[]>(`${preoperacionales(businessId)}/enlaces`);
}

export function crearEnlaceDePreoperacional(businessId: string, datos: import("@/types").EnlaceDePreoperacionalInput) {
  return request<import("@/types").EnlaceDePreoperacional>(`${preoperacionales(businessId)}/enlaces`, {
    method: "POST",
    body: JSON.stringify(datos),
  });
}

export function deleteEnlaceDePreoperacional(businessId: string, id: string) {
  return request<void>(`${preoperacionales(businessId)}/enlaces/${encodeURIComponent(id)}`, { method: "DELETE" });
}

/** Sin sesion: lo que autoriza es la llave del enlace. */
export function verEnlaceDePreoperacional(token: string) {
  return request<import("@/types").PaginaDePreoperacional>(`/api/preoperacional/${encodeURIComponent(token)}`, { auth: false });
}

export function hacerPreoperacionalPorEnlace(token: string, datos: FormData) {
  return enviarFormulario<void>(
    `/api/preoperacional/${encodeURIComponent(token)}`, datos, "No se pudo enviar la inspección", {}, false,
  );
}
