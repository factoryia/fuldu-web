/** Tipos del dominio, en paralelo a los DTOs del backend Java. */

export type Role = "SUPER_ADMIN" | "BUSINESS_OWNER" | "AGENT";

export type BusinessStatus = "PENDING" | "ACTIVE" | "SUSPENDED";

/**
 * Quien aloja la bandeja de un negocio. La diferencia no es solo de proveedor,
 * es de modelo de propiedad:
 *  - YCLOUD:   del cliente, que aporta su propia API key.
 *  - EMAIL:    del cliente tambien, hablando IMAP y SMTP con su correo.
 *
 * EMAIL no se llama "Gmail" a proposito: el mismo adaptador sirve para Outlook
 * o para un correo propio. Es el mismo enum que InboxProviderType en el backend.
 */
/** Debe seguir al enum InboxProviderType del backend. */
export type InboxProvider = "YCLOUD" | "META" | "INSTAGRAM" | "FACEBOOK" | "EMAIL" | "PRUEBA" | "WEB";

/** Pantallas opcionales. El nucleo (chats, agentes, plantillas) no esta aqui. */
export type ProductModule =
  | "PQRS"
  | "VACANCIES"
  | "AGENDA"
  | "CATALOG"
  | "RESERVATIONS"
  | "EVENTS"
  | "CAMPAIGNS"
  | "BRANCHES"
  | "SITES"
  | "SUPPLY"
  | "PROFESIOGRAMAS"
  | "AI_CUSTOMER_TYPES"
  | "DISPATCH"
  /** Venta de kits y combos (V307): solo la enciende la plataforma. */
  | "KITS"
  | "PERSONAL_ASSISTANTS"
  /** La pantalla de Analitica (V338): solo la enciende la plataforma. */
  | "ANALYTICS"
  /** Vehiculos, conductores y sus vencimientos (V346): solo la enciende la plataforma. */
  | "FLEET";

/** Un evento que organiza el negocio. La foto llega como URL firmada, ya lista. */
export type EventAttendanceCondition =
  | "RESERVATION_ONLY"
  | "WALK_IN"
  | "RESERVATION_AND_WALK_IN"
  | "DECORATION_ONLY"
  | "NO_RESERVATIONS"
  | "SPECIAL";

export const EVENT_ATTENDANCE_LABEL: Record<EventAttendanceCondition, string> = {
  RESERVATION_ONLY: "Solo con reserva",
  WALK_IN: "Por orden de llegada",
  RESERVATION_AND_WALK_IN: "Reserva y orden de llegada",
  DECORATION_ONLY: "Solo con decoracion",
  NO_RESERVATIONS: "Sin reservas",
  SPECIAL: "Condicion especial",
};

export interface Evento {
  id: string;
  name: string;
  details: string;
  place: string;
  /** ISO. La fecha escrita para la gente viene en `cuando`. */
  startsAt: string;
  /** Fin opcional. Sin el, el evento es de un solo dia. */
  endsAt: string | null;
  imageKey: string | null;
  imageUrl: string | null;
  priceNote: string;
  attendanceCondition: EventAttendanceCondition | null;
  agentInstruction: string;
  coverRequired: boolean;
  coverNote: string;
  allowsReservations: boolean;
  /** Si vende palcos, ademas (o en vez) del cover. */
  boxesAvailable: boolean;
  /** Precio y capacidad del palco, como lo dice el negocio. */
  boxesNote: string;
  /** Todas sus fotos, el afiche primero (hasta 4). */
  photos?: { key: string; url: string | null }[];
  published: boolean;
  /** "sabado 14 de marzo a las 7:00 p. m.", en la zona del negocio. */
  cuando: string;
  createdAt: string;
}

export interface EventoInput {
  name: string;
  details: string;
  place: string;
  startsAt: string;
  endsAt?: string | null;
  imageKey: string | null;
  priceNote: string;
  attendanceCondition?: EventAttendanceCondition | null;
  agentInstruction?: string;
  coverRequired?: boolean;
  coverNote?: string;
  allowsReservations?: boolean;
  boxesAvailable?: boolean;
  boxesNote?: string;
}

/**
 * Una campaña: si el anuncio dice tal palabra, lo atiende tal agente con tal enfoque.
 */
export interface ReglaCampana {
  id: string;
  name: string;
  /** La palabra que tiene que aparecer en el texto del anuncio. */
  keyword: string;
  /** Null deja elegir al enrutador: solo aplica el enfoque. */
  agentId: string | null;
  agentName: string | null;
  /** Lo que el agente hace con quien llega por este anuncio. */
  focus: string;
  active: boolean;
  createdAt: string;
}

export interface ReglaCampanaInput {
  name: string;
  keyword: string;
  agentId: string | null;
  focus: string;
}

/** Un anuncio que ya trajo clientes, tal como lo mando Meta. */
export interface AnuncioVisto {
  sourceId: string | null;
  headline: string | null;
  body: string | null;
  chats: number;
  lastAt: string;
  /** El nombre de la campaña que ya lo cubre, o null. */
  rule: string | null;
}

export interface Session {
  userId: string;
  email: string;
  name: string;
  role: Role;
  businessId: string | null;
}

export interface LoginResponse extends Session {
  /** La sesion. Null cuando falta el segundo paso: entonces viene `challengeId`. */
  token: string | null;
  tokenType: string | null;
  /** El reto para el codigo del telefono. Null cuando ya hay sesion. */
  challengeId: string | null;
}

/** Como esta la verificacion en dos pasos de la propia cuenta. */
export interface SecondFactorEstado {
  /** Entrar exige el codigo. */
  activo: boolean;
  /** Se pulso Activar y todavia no se confirmo con un codigo: no se exige. */
  pendiente: boolean;
  /** Codigos de respaldo sin usar. */
  codigosDeRespaldo: number;
  desde: string | null;
}

/** Lo que hace falta para escanear: el enlace del QR y el secreto por si la camara no lee. */
export interface SecondFactorInicio {
  secreto: string;
  enlace: string;
}

export interface Business {
  id: string;
  name: string;
  slug: string;
  status: BusinessStatus;
  provider: InboxProvider;
  /** true si la plataforma crea la cuenta; false si la trae el cliente. */
  managed: boolean;
  /** Chatwoot: id de la cuenta. YCloud: numero remitente. */
  accountRef: string | null;
  senderRef: string | null;
  connected: boolean;
  /** Modulos opcionales encendidos (PQRS, vacantes, agenda). */
  modules?: ProductModule[];
  /** Enlace temporal del logo, listo para un <img>. */
  logoUrl?: string | null;
  /** Hex del acento. Null = el morado de la plataforma. */
  accentColor?: string | null;
  /** Nombre junto al logo. Null = el nombre legal. */
  displayName?: string | null;
}

/** Forma de error que devuelve el ApiExceptionHandler del backend. */
export interface ApiError {
  error: string;
  message: string;
}

// ---------- Configuracion inicial ----------

/** Quien es el titular: decide si se pide cedula o NIT. */
export type LegalType = "NATURAL" | "COMPANY";

/** El rubro decide que modulos vera el negocio. */
export type BusinessCategory =
  | "RESTAURANT"
  | "RETAIL"
  | "HEALTH"
  | "SERVICES"
  | "EDUCATION"
  | "REAL_ESTATE"
  | "TRANSPORT"
  | "OTHER";

export type SubscriptionPlan = "FREE" | "PRO" | "BUSINESS";

/**
 * Como elige el negocio recibir WhatsApp.
 *
 * No es lo mismo que `InboxProvider`, y esa es justo la idea: de cara al
 * cliente existen formas de conectar WhatsApp, no los nombres de los servicios
 * que usamos por debajo. El backend traduce a proveedor y modo; aqui nunca
 * aparece cual es.
 */
export type ChannelChoice = "WHATSAPP_API" | "WHATSAPP_COEXISTENCE" | "OWN_PROVIDER";

/** El estado del asistente inicial. Lo devuelven todos sus pasos. */
export interface Setup {
  name: string;
  slug: string;
  legalType: LegalType | null;
  taxId: string | null;
  logoKey: string | null;
  /** Enlace temporal firmado, listo para un <img>. Caduca; no se guarda. */
  logoUrl: string | null;
  category: BusinessCategory | null;
  /** Los que debe ver el menu. Si el rubro es "otro" y no eligio, llega vacio. */
  modules: ProductModule[];
  plan: SubscriptionPlan;
  channel: ChannelChoice | null;
  connected: boolean;
  /** La bandeja existe pero aun no entra ningun mensaje: falta enlazar el numero en Meta. */
  channelPending: boolean;
  senderRef: string | null;
  completed: boolean;
  completedAt: string | null;
  webhookUrl: string;
  /**
   * URL de webhook del proveedor que trae el cliente. Llega siempre, aunque el
   * negocio aun no lo haya elegido: la tarjeta se marca en el navegador y solo
   * viaja al servidor al enviar, asi que sin este campo se mostraria la del
   * canal gestionado, que es la equivocada.
   */
  ownWebhookUrl: string;
  consoleUrl: string;
  /** Hex del acento. Null = el morado de la plataforma. */
  accentColor: string | null;
  /** Nombre junto al logo. Null = el nombre legal. */
  displayName: string | null;
}

export const CATEGORY_LABEL: Record<BusinessCategory, string> = {
  RESTAURANT: "Restaurante",
  RETAIL: "Tienda o comercio",
  HEALTH: "Salud y bienestar",
  SERVICES: "Servicios",
  EDUCATION: "Educacion",
  REAL_ESTATE: "Inmobiliaria",
  TRANSPORT: "Transporte",
  OTHER: "Otro",
};

export const PLAN_LABEL: Record<SubscriptionPlan, string> = {
  FREE: "Inicial",
  PRO: "Profesional",
  BUSINESS: "Empresa",
};

// ---------- Catalogo de planes ----------

/** Cada cuanto se renueva un plan. */
export type PlanPeriod = "MONTHLY" | "BIMONTHLY" | "SEMIANNUAL" | "ANNUAL";

export const PLAN_PERIOD_LABEL: Record<PlanPeriod, string> = {
  MONTHLY: "Mensual",
  BIMONTHLY: "Bimestral",
  SEMIANNUAL: "Semestral",
  ANNUAL: "Anual",
};

/** El orden en que se ofrecen en el formulario: del mas corto al mas largo. */
export const PLAN_PERIODS: readonly PlanPeriod[] = [
  "MONTHLY",
  "BIMONTHLY",
  "SEMIANNUAL",
  "ANNUAL",
];

/**
 * Un plan comercial de la plataforma.
 *
 * <b>No hay cobro detras.</b> No existe pasarela conectada: el precio se guarda
 * para estimar y para decirle al cliente cuanto vale lo que tiene, y ningun
 * endpoint mueve dinero. Ni estado de suscripcion, ni fecha de renovacion, ni
 * importe facturado, y no es que falten.
 */
export interface Plan {
  id: string;
  title: string;
  description: string | null;
  /** En centavos, como el catalogo. Ver `formatCop`. */
  priceCents: number;
  currency: string;
  period: PlanPeriod;
  /** Cuantos meses cubre el periodo. Lo calcula el backend. */
  periodMonths: number;
  /** A cuanto sale el mes. Estimacion, no cobro. */
  monthlyPriceCents: number;
  modules: ProductModule[];
  /** Null = sin tope de usuarios. No es lo mismo que cero. */
  maxAgents: number | null;
  /** Cuantos negocios lo tienen asignado. */
  businesses: number;
  /** Si hoy se puede elegir para una asignacion nueva. */
  active: boolean;
  /** Cuando se retiro del catalogo, o null si sigue en el. */
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/**
 * Un negocio que tiene asignado un plan.
 *
 * No lleva el plan dentro: todas las filas de la lista son del mismo, asi que
 * repetirlo en cada una no informaria de nada. El plan viaja una vez, en
 * `PlanBusinesses.plan`.
 */
export interface PlanBusiness {
  id: string;
  name: string;
  slug: string;
  status: BusinessStatus;
  /** Desde cuando tiene el plan. Null es "sin fecha", no "hoy". */
  assignedAt: string | null;
  /** Personas activas en su equipo. Las desactivadas no ocupan puesto. */
  agents: number;
}

/**
 * Una pagina de negocios de un plan.
 *
 * `plan.businesses` y `total` NO son lo mismo: con una busqueda escrita, el
 * total baja a los que coinciden y el conteo del plan se queda igual.
 */
export interface PlanBusinesses {
  plan: Plan;
  items: PlanBusiness[];
  /** Cuantos coinciden con la consulta, no cuantos trae esta pagina. */
  total: number;
  page: number;
  size: number;
}

/**
 * Un plan visto por el dueno de un negocio.
 *
 * Es mas pequeno que `Plan` a proposito: no lleva cuantos negocios lo tienen
 * -eso es informacion sobre otros clientes- ni las fechas del catalogo, que son
 * de quien lo administra.
 *
 * <b>Nada de esto se cobra.</b> No hay pasarela conectada: el precio dice
 * cuanto vale el plan, no cuanto se le cargo a nadie.
 */
export interface PlanOffer {
  id: string;
  title: string;
  description: string | null;
  priceCents: number;
  currency: string;
  period: PlanPeriod;
  periodMonths: number;
  /** A cuanto sale el mes. Estimacion, no cobro. */
  monthlyPriceCents: number;
  modules: ProductModule[];
  /** Null = sin tope de usuarios. No es lo mismo que cero. */
  maxAgents: number | null;
  active: boolean;
}

/** El plan del negocio y los que puede elegir, desde sus Ajustes. */
export interface BusinessPlan {
  /** Null si no le han asignado ninguno. Puede venir retirado: lo conserva. */
  current: PlanOffer | null;
  assignedAt: string | null;
  /** Solo activos: es la misma regla que aplica el backend al guardar. */
  available: PlanOffer[];
}

/** Suscripcion de plan cobrada con Wompi (fuente de pago + renovacion). */
export interface PlanSubscriptionView {
  wompiReady: boolean;
  publicKey: string | null;
  subscription: PlanSubscription | null;
}

export interface PlanSubscription {
  id: string;
  planId: string;
  status: "PENDING" | "ACTIVE" | "PAST_DUE" | "CANCELLED";
  customerEmail: string;
  cardBrand: string | null;
  cardLastFour: string | null;
  nextChargeAt: string | null;
  lastChargedAt: string | null;
  lastChargeError: string | null;
  cancelledAt: string | null;
  /** Plan que se cobra desde la siguiente renovacion (cambio programado). */
  pendingPlanId: string | null;
  pendingPlanTitle: string | null;
  /** Cobros seguidos que fallaron en el periodo que se debe. */
  failedAttempts: number;
  /** Desde cuando se debe (en mora). */
  pastDueSince: string | null;
  /** Siguiente reintento automatico; null si ya no quedan. */
  nextRetryAt: string | null;
  /** Mezzi suspendio el negocio por no pagar. */
  suspendedAt: string | null;
  /** Si sigue sin pagar, desde cuando se suspende. */
  suspendsAt: string | null;
  /** Hay un cobro esperando respuesta de Wompi. */
  chargeInProgress: boolean;
}

export type PlanChargeStatus = "PENDING" | "APPROVED" | "DECLINED" | "VOIDED" | "ERROR";

/** Un cobro de la mensualidad (historial de pagos). */
export interface PlanCharge {
  createdAt: string;
  planTitle: string | null;
  amountCents: number;
  currency: string;
  status: PlanChargeStatus;
  errorMessage: string | null;
  periodStart: string | null;
  periodEnd: string | null;
  reference: string;
}

/** Una suscripcion vista por el superadmin. */
export interface PlatformSubscriptionRow {
  id: string;
  businessId: string;
  businessName: string;
  status: PlanSubscription["status"];
  planTitle: string | null;
  priceCents: number;
  currency: string;
  periodMonths: number;
  pendingPlanTitle: string | null;
  customerEmail: string;
  cardBrand: string | null;
  cardLastFour: string | null;
  nextChargeAt: string | null;
  nextRetryAt: string | null;
  lastChargedAt: string | null;
  lastChargeError: string | null;
  failedAttempts: number;
  pastDueSince: string | null;
  suspendedAt: string | null;
  suspendsAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
}

export interface PlatformSubscriptions {
  wompiReady: boolean;
  /** Ingreso mensual por moneda, en centavos (activas y en mora sin suspender). */
  mrrCents: Record<string, number>;
  active: number;
  pastDue: number;
  suspended: number;
  rows: PlatformSubscriptionRow[];
}

/** Lo que se puede escribir de un plan. */
export interface PlanInput {
  title: string;
  description: string | null;
  priceCents: number;
  period: PlanPeriod;
  modules: ProductModule[];
  maxAgents: number | null;
}

/** Saldo para cubrir conversaciones y plantillas de WhatsApp. */
export interface Wallet {
  cents: number;
  currency: string;
}

export const CHANNEL_LABEL: Record<ChannelChoice, string> = {
  WHATSAPP_API: "WhatsApp (número nuevo)",
  WHATSAPP_COEXISTENCE: "WhatsApp (el del celular)",
  OWN_PROVIDER: "YCloud",
};

/**
 * Como se llama cada estado de cara a quien administra.
 *
 * Vive aqui, al lado del enum, y no dentro de la insignia: los filtros del
 * listado necesitan los mismos nombres, y dos tablas de etiquetas para el mismo
 * enum acaban diciendo cosas distintas en dos sitios de la misma pantalla.
 */
export const BUSINESS_STATUS_LABEL: Record<BusinessStatus, string> = {
  ACTIVE: "Activo",
  PENDING: "Pendiente",
  SUSPENDED: "Suspendido",
};

/** Los tres estados, en el orden en que se leen: primero el que importa. */
export const BUSINESS_STATUSES: BusinessStatus[] = ["ACTIVE", "PENDING", "SUSPENDED"];

/** Los proveedores, para poder recorrerlos sin escribirlos otra vez. */
export const PROVIDERS: InboxProvider[] = ["YCLOUD", "META", "INSTAGRAM", "FACEBOOK", "EMAIL"];

/** Como se llama cada proveedor de cara al cliente. */
export const PROVIDER_LABEL: Record<InboxProvider, string> = {
  YCLOUD: "YCloud",
  // La cuenta es del negocio y sigue siendolo: mezzi solo la usa. Por eso se
  // lee como suya y no como una marca nuestra.
  META: "WhatsApp propio",
  INSTAGRAM: "Instagram",
  FACEBOOK: "Messenger",
  EMAIL: "Correo",
  PRUEBA: "Chat de prueba",
  WEB: "Chat web",
};

/**
 * Un canal conectado al lado del canal principal del negocio.
 *
 * Es lo que permite tener WhatsApp y correo a la vez: Business guarda EL canal
 * del negocio, y esta tabla los que se anaden. Las credenciales nunca vienen
 * en la respuesta -se guardan, no se devuelven-, por eso no estan aqui.
 */
/** Que botones de "conectar con..." se pueden ofrecer para el correo. */
export interface EmailOauthSetup {
  google: boolean;
  microsoft: boolean;
}

/**
 * Lo que devuelve el boton de responder pendientes.
 *
 * @param apagada true si la respuesta automatica esta apagada: entonces no se
 *                mira ni un comentario, y hay que decirlo en vez de "0".
 */
export interface RespuestaEnBloque {
  apagada: boolean;
  mirados: number;
  contestados: number;
  omitidos: number;
  /** Meta rechazo todo: seguro que no salio nada. */
  fallidos: number;
  /** Algo no se sabe si salio: no se reintenta, hay que mirarlo en Instagram. */
  inciertos?: number;
}

/** Lo que devuelve el boton de sincronizar conversaciones de Instagram y Messenger. */
export interface ImportacionDeConversaciones {
  hilos: number;
  mensajes: number;
  errores: string[];
}

/**
 * Una respuesta guardada del equipo.
 *
 * No es una plantilla de WhatsApp: esas las aprueba Meta y sirven para escribir
 * primero. Esta es texto propio que se pega en la caja y lo manda una persona.
 */
export interface QuickReply {
  id: string;
  scope: "INBOX" | "COMMENT";
  title: string;
  body: string;
  updatedAt: string;
}

export interface InboxChannel {
  id: string;
  provider: InboxProvider;
  /** La cuenta en el proveedor. En correo, la direccion. */
  accountRef: string | null;
  senderRef: string | null;
  connectedAt: string;
  /**
   * En un canal de correo conectado con OAuth, con cual de los dos dialogos
   * se entro. Null en los demas canales y en los buzones con clave de
   * aplicacion. Es el TIPO de credencial, nunca la credencial.
   */
  emailProvider?: "GOOGLE" | "MICROSOFT" | null;
  /**
   * Cuando deja de valer el permiso del canal. Null = no vence, o el proveedor
   * todavia no lo ha dicho; en los dos casos no hay nada que avisar.
   */
  tokenExpiresAt?: string | null;
  tokenVencido?: boolean;
  diasParaVencer?: number | null;
  /** Si el agente contesta por este canal. Los mensajes entran igual. */
  agentEnabled?: boolean;
}

// ---------- Bandeja ----------

/**
 * OPEN sale en la bandeja, RESOLVED en Archivados y DEACTIVATED en ninguna de
 * las dos.
 *
 * DEACTIVATED es un hilo abandonado -el cliente escribio una sola vez y no
 * volvio en meses- que el servidor escondio. No es un borrado: la
 * conversacion y sus mensajes siguen en la base, y vuelven a OPEN en cuanto
 * ese cliente escriba. Aqui llega por completitud del tipo; la bandeja no
 * deberia recibir ninguno, porque las consultas del servidor ya los excluyen.
 */
export type ConversationStatus = "OPEN" | "RESOLVED" | "DEACTIVATED";
export type MessageDirection = "INBOUND" | "OUTBOUND";
/** Quien escribio: el cliente, un asesor humano o la IA. */
/**
 * Quien escribio un mensaje.
 *
 * BUSINESS_APP es el negocio contestando desde SU aplicacion -WhatsApp
 * Business, Instagram, Messenger-, no desde mezzi. Va aparte de HUMAN porque
 * en la bandeja se veian igual y no son lo mismo: en uno hay un asesor de
 * mezzi y en el otro alguien contesto por fuera, que es ademas por lo que el
 * agente se callo.
 */
export type AuthorType = "CONTACT" | "HUMAN" | "AI" | "BUSINESS_APP";

/** Canal por el que entro el hilo. */
export type MessageChannel =
  | "whatsapp"
  | "instagram"
  | "gmail"
  | "telegram"
  | "facebook"
  | "messenger"
  /** El chat de prueba del agente (Agentes): no es un cliente. */
  | "prueba";

export interface Conversation {
  id: string;
  /** Identifica al contacto en el proveedor: telefono en YCloud, id en Chatwoot. */
  contactRef: string;
  contactName: string | null;
  /** Nombre si se conoce; si no, la referencia. */
  displayName: string;
  status: ConversationStatus;
  assignedTo: string | null;
  lastMessageAt: string;
  createdAt: string;
  /** Primera linea del ultimo mensaje. null si el hilo aun no tiene ninguno. */
  lastMessagePreview: string | null;
  /** De quien fue ese ultimo mensaje: decide si la fila se marca con "Tu:". */
  lastMessageDirection: MessageDirection | null;
  /** Quien escribio el ultimo mensaje: distingue lo que lleva el agente de lo que atendio una persona. */
  lastMessageAuthor: AuthorType | null;
  /**
   * Estado de entrega del ultimo mensaje, solo si fue saliente. Null en
   * entrantes y en canales que no confirman. Es lo que pinta las palomitas
   * junto a "Tu:" en la lista.
   */
  lastMessageStatus?: "SENT" | "DELIVERED" | "READ" | "FAILED" | null;
  /** Queda algo del cliente por ver. Lo decide el servidor, no el navegador. */
  unread: boolean;
  /** Cuando hay que volver a este hilo, si alguien lo apunto. */
  followUpAt: string | null;
  followUpNote: string | null;
  /** Alta, media o baja. Null si nadie la marco. */
  priority?: "ALTA" | "MEDIA" | "BAJA" | null;
  tags: Tag[];
  /**
   * Por que canal entro el hilo. Si el backend aun no lo manda, la UI asume
   * WhatsApp: hoy es el unico canal conectado.
   */
  channel?: MessageChannel | null;
  /**
   * Cual de los canales de ese tipo, cuando el negocio tiene varios.
   *
   * Un negocio puede tener dos numeros de WhatsApp conectados a la vez -el
   * de siempre y el que acaba de dar de alta-, y entonces saber que el hilo
   * es "de WhatsApp" no distingue nada: lo que hace falta es a CUAL le
   * escribieron. Null en hilos anteriores al multicanal.
   */
  channelId?: string | null;
  /** Ese canal como lo lee una persona: el numero, o la cuenta. */
  channelLabel?: string | null;
  /**
   * La foto de perfil de quien escribe, si el proveedor la da.
   *
   * Caduca -es una direccion firmada del CDN de Meta-, asi que la pantalla
   * vuelve a las iniciales cuando ya no carga.
   */
  contactPhotoUrl?: string | null;
  /**
   * El usuario de quien escribe -el @ de Instagram-, sin la arroba.
   *
   * Null si el proveedor no lo dio: entonces no se pinta nada, ni se arma uno
   * con el nombre. En un hilo sin telefono es lo que dice a quien buscar.
   */
  contactUsername?: string | null;
  /**
   * Cuantos mensajes del cliente quedan sin leer en este hilo.
   *
   * El punto solo dice "hay algo"; el numero dice cuanto se acumulo, que es lo
   * que decide por donde empieza quien atiende.
   */
  unreadCount?: number;
  /**
   * Cuando escribio el cliente por ultima vez.
   *
   * En WhatsApp la ventana gratis de 24 horas se cuenta desde aqui. Null si
   * el hilo nunca recibio un mensaje del cliente.
   */
  lastInboundAt?: string | null;
}

/** Si el agente contesta en un chat y, si no, por que. */
export interface AgentState {
  on: boolean;
  /**
   * CHANNEL: el canal del chat esta en "Persona". OFF: apagado en este chat.
   * PERSON: lo atiende alguien. PHONE: contestaron desde el celular.
   */
  reason: "CHANNEL" | "OFF" | "PERSON" | "PHONE" | null;
  /**
   * Hasta cuando dura la pausa del celular, o el apagado del chat si el
   * negocio tiene la retoma del agente encendida.
   */
  until: string | null;
}

/** Lo que Meta dice de nuestros webhooks. Diagnostico de plataforma. */
export interface MetaWebhooks {
  app: {
    producto: string;
    callbackUrl: string | null;
    activa: boolean;
    campos: string[];
  }[];
  canales: {
    negocio: string;
    provider: string;
    accountRef: string;
    campos: string[];
    error: string | null;
  }[];
}

/**
 * Un aviso que Meta mando de verdad.
 *
 * La otra mitad del diagnostico: arriba se ve lo que Meta dice que va a mandar
 * y aqui lo que llego. Cuando las dos cosas no cuadran, la averia esta en medio.
 */
export interface WebhookEvento {
  recibido: string;
  producto: string;
  cuenta: string | null;
  campos: string[];
  mensajes: number;
  /** Rechazado por firma: desde fuera se ve igual que "no llego nada". */
  rechazado: boolean;
}

/**
 * Los conteos de la bandeja, tal como los cuenta el servidor.
 *
 * Tres, y no los cinco de antes: `espera` y `asignadas` solo alimentaban los
 * filtros "Sin asignar" y "Asignadas", que se fueron cuando la bandeja paso a
 * filtrar por etiquetas. `todas` es la insignia de "Todos", `sinLeer` la de
 * Chats en el menu y `archivadas` la de su fila.
 *
 * Los filtros por etiqueta no traen conteo: seria una agregacion por etiqueta
 * en cada apertura de la bandeja, y la barra se lee igual sin el.
 */
export interface InboxCounts {
  todas: number;
  sinLeer: number;
  archivadas: number;
}

export interface InboxPage {
  items: Conversation[];
  hasMore: boolean;
  counts: InboxCounts | null;
}

/**
 * Una pagina del hilo. {@code hasMore} mira hacia atras: si al subir quedan
 * mensajes mas viejos que el primero de {@code items}.
 */
export interface MessagePage {
  items: Message[];
  hasMore: boolean;
}

/**
 * Quien puso una etiqueta en una conversacion.
 *
 * Ausente no es "USER": es que se puso antes de que el servidor guardara el
 * origen. La pantalla no le inventa autor a esas.
 */
export type TagSource = "AI" | "USER" | "SYSTEM";

/** Etiqueta del negocio para clasificar conversaciones. */
export interface Tag {
  id: string;
  name: string;
  /** Hex de seis digitos, validado en el servidor: acaba dentro de un `style`. */
  color: string;
  /** Si el agente puede ponerla solo. Ausente en respuestas viejas del API. */
  aiEnabled?: boolean;
  /**
   * Si se ofrece como filtro en la bandeja. Ausente en respuestas viejas del
   * API, y entonces se asume que no: la barra de filtros de un servidor que no
   * conoce el dato es la que habia antes, con "Todos" y nada mas.
   */
  inboxFilter?: boolean;
  /**
   * Si impide que sus chats se archiven solos ("No archivar"): ni el cierre
   * por inactividad ni el agente los mandan a Archivados, y archivarlos a mano
   * pide confirmar que se les quite. Ausente en respuestas viejas del API, y
   * entonces se asume que no: es como archivaba todo antes de que existiera.
   */
  noArchive?: boolean;
  /**
   * Quien puso ESTA marca. Solo viene cuando la etiqueta llega dentro de una
   * conversacion; en el catalogo no hay marca que atribuir.
   */
  source?: TagSource | null;
  /**
   * Cuando debe ponerla la IA, en palabras del dueno (V271). Solo viene en el
   * catalogo (Seguimiento); dentro de cada conversacion y en los filtros de la
   * bandeja no se manda. Ausente o null = sin criterio: la IA la elige por el
   * nombre, como antes.
   */
  aiCriteria?: string | null;
}

export type MediaType = "IMAGE" | "AUDIO" | "VIDEO" | "DOCUMENT" | "STICKER";

/**
 * El archivo que acompana a un mensaje.
 *
 * `url` viene firmada y caduca a los minutos: se usa al pintar y no se guarda
 * en ningun sitio. Si al recargar sale caducada, el servidor firma otra.
 */
export interface Attachment {
  type: MediaType;
  url: string | null;
  name: string | null;
  mime: string | null;
}

export interface Message {
  id: string;
  direction: MessageDirection;
  authorType: AuthorType;
  authorId: string | null;
  /** Puede venir vacio si el mensaje es solo un archivo. */
  content: string | null;
  /** El asunto, solo en correo. Null en WhatsApp, que no tiene. */
  subject: string | null;
  /** HTML original del correo. Null si no vino o no es correo. */
  htmlBody?: string | null;
  /** Lo que dice la nota de voz. Null si no es audio o no se pudo transcribir. */
  transcript: string | null;
  attachment: Attachment | null;
  /** Nota del equipo: se ve en el hilo pero nunca se envio al cliente. */
  internal: boolean;
  createdAt: string;
  /**
   * Solo en pantalla: se pulso enviar y el servidor aun no ha contestado. No
   * viene del backend nunca; lo pone la bandeja para poder pintar el mensaje
   * antes de que exista.
   */
  pendiente?: boolean;
  /**
   * Solo en salientes de WhatsApp: lo que confirmo Meta. Null en mensajes
   * entrantes, notas internas y otros canales, que no tienen nada de esto
   * que confirmar.
   */
  status?: "SENT" | "DELIVERED" | "READ" | "FAILED" | null;
}

/**
 * La integracion vista por el propio negocio. Incluye lo que hace falta para
 * terminar de conectar WhatsApp: la URL del webhook y donde configurarlo.
 */
export interface Integration extends Business {
  /** URL que recibe los mensajes. En YCloud hay que pegarla si falla el registro automatico. */
  webhookUrl: string;
  /** Donde el dueno configura el canal de WhatsApp. */
  consoleUrl: string;
  /** true si la cuenta existe pero aun no hay canal de WhatsApp conectado. */
  channelPending: boolean;
  /**
   * Como eligio conectar WhatsApp. Distingue API de coexistence cuando el
   * proveedor es el gestionado. Si el backend aun no lo manda, se deriva.
   */
  channel?: ChannelChoice | null;
}

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: Role;
  /** De que se ocupa: contadora, ventas. Vacio = asesor generico. */
  jobTitle: string;
  enabled: boolean;
  createdAt: string;
  /** Pack de permisos. Null en el dueno: ya puede todo. */
  packId: string | null;
  packName: string | null;
}

export interface PermissionPack {
  id: string;
  name: string;
  builtin: boolean;
  permissions: string[];
}

/**
 * Lo que un paquete puede dar en un negocio, segun sus modulos encendidos.
 * Lo arma el backend: es lo mismo contra lo que valida al guardar.
 */
/**
 * Lo que un paquete puede dar en este negocio, como lo arma el backend
 * (`GET /packs/permissions`): cada area del menu con sus secciones, y cada
 * seccion con sus permisos. Solo las secciones de modulos encendidos.
 */
export interface PackPermissions {
  areas: {
    area: string;
    sections: {
      section: string;
      /** De los que depende; vacia si es del nucleo. */
      modules: string[];
      permissions: { name: string; operation: "GET" | "POST" | "PUT" | "DELETE" | "ESPECIAL" }[];
    }[];
  }[];
}

export interface MeAccess {
  userId: string;
  email: string;
  role: Role;
  businessId: string | null;
  permissions: string[];
  packId: string | null;
  packName: string | null;
}

// ---------- Plantillas de WhatsApp ----------

export type TemplateStatus =
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "PAUSED"
  | "DISABLED"
  | "UNKNOWN";

export type TemplateCategory = "MARKETING" | "UTILITY" | "AUTHENTICATION";

/** La cuenta de WhatsApp Business del negocio en Meta. Nunca trae el token. */
export interface MetaAccount {
  wabaId: string;
  phoneNumberId: string | null;
}

export interface MessageTemplate {
  id: string | null;
  name: string;
  category: TemplateCategory;
  status: TemplateStatus;
  /** Si ya se puede escribir primero con ella. Lo calcula el backend. */
  usable: boolean;
  language: string;
  body: string;
  examples: string[];
  /** El cuerpo con los ejemplos sustituidos. */
  preview: string;
  parameters: number;
}

// ---------- Automatizacion de plantillas (Crea Patrimonio) ----------

export type AutomationBodyParam = "NONE" | "CONTACT_NAME";

export interface TemplateAutomationConfig {
  id: string;
  enabled: boolean;
  templateWabaId: string;
  templateName: string;
  templateLanguage: string;
  templateFingerprint: string | null;
  templateConfirmedFingerprint: string | null;
  templateConfirmedAt: string | null;
  templateConfirmed: boolean;
  bodyParam: AutomationBodyParam;
  nameFallback: string | null;
  optOutButtonIndex: number | null;
  /** HH:mm en hora de Bogota. */
  firstSendAt: string;
  followUpAt: string;
  reservedTag: string | null;
  requiredTags: string[];
  agentId: string | null;
  permissionQuestionVersionId: string | null;
  lastCheckAt: string | null;
  lastCheckNote: string | null;
  updatedAt: string;
}

export interface PermissionQuestionVersion {
  id: string;
  questionText: string;
  yesLabel: string;
  noLabel: string;
  ackYes: string;
  ackNo: string;
  optOutAck: string;
  validityDays: number;
  askExpiryDays: number;
  contentSha256: string;
  approvedBy: string;
  approvedAt: string;
  legalReference: string | null;
}

export interface TemplateAutomationState {
  /** Si el negocio tiene el cotizador de Crea Patrimonio: sin el no aplica. */
  available: boolean;
  automation: TemplateAutomationConfig | null;
  permissionVersion: PermissionQuestionVersion | null;
  /** Todo lo que impide encenderla, en palabras de la pantalla. */
  blockers: string[];
  platformSendsEnabled: boolean;
  /** Lo que esta implementado pero depende de una decision externa. */
  pendingDecisions: string[];
}

// ---------- Segmentacion de chats (/plantillas?vista=segmentacion) ----------

/** Un numero de WhatsApp del negocio, con el telefono que se ve. */
export interface SegmentChannel {
  id: string;
  number: string;
}

/** Con que se puede buscar en este negocio. */
export interface SegmentationOptions {
  /** En que zona se leen las fechas ("America/Bogota"). */
  timeZone: string;
  /** Cuantas conversaciones como mucho devuelve una busqueda. */
  maxResults: number;
  pageSize: number;
  /** Los numeros de WhatsApp por Meta conectados. Vacio = no hay donde buscar. */
  channels: SegmentChannel[];
}

/** "any": basta una de las etiquetas. "all": hacen falta todas. */
export type SegmentTagMatch = "any" | "all";

/**
 * Una conversacion del segmento, con lo justo para reconocerla. Sin el numero
 * completo: `phone` viene enmascarado y `name` nunca es el telefono.
 */
export interface SegmentConversation {
  id: string;
  name: string;
  phone: string | null;
  status: ConversationStatus;
  /** El ultimo mensaje del CLIENTE: es lo que filtra el rango. */
  lastInboundAt: string | null;
  channel: SegmentChannel | null;
  tags: Pick<Tag, "id" | "name" | "color">[];
}

export interface SegmentSearchResult {
  /** Cuantas cumplen, sin tope. */
  total: number;
  /** Si son mas que `maxResults`: entonces `ids` e `items` vienen vacios. */
  exceedsLimit: boolean;
  /** Todos los ids del resultado, en orden. Es el conjunto fijo de la busqueda. */
  ids: string[];
  /** La primera pagina ya resuelta. */
  items: SegmentConversation[];
  /** Primer instante del rango, incluido. */
  from: string;
  /** Primer instante despues del rango, excluido. */
  to: string;
}

/**
 * Chats buscados por nombre o telefono para agregarlos a mano a un envio,
 * aunque no cumplan las fechas ni las etiquetas.
 */
export interface SegmentContactSearch {
  /** Como mucho 20, del que tuvo movimiento mas reciente al mas viejo. */
  items: SegmentConversation[];
  /** Si habia mas: hay que afinar la busqueda. */
  hasMore: boolean;
}

// ---------- Campanas de plantillas (envios segmentados, fase 2) ----------
//
// Una campana manda una plantilla de Meta a los chats elegidos en la
// segmentacion, dentro de un horario y a un ritmo. Todo lo que se envia lo
// decide el servidor; la pantalla propone y muestra.

export type CampaignStatus = "SCHEDULED" | "RUNNING" | "PAUSED" | "COMPLETED" | "CANCELLED";

export type CampaignRecipientStatus =
  | "PENDING"
  | "CLAIMED"
  | "SENDING"
  | "ACCEPTED"
  | "REJECTED"
  | "AMBIGUOUS"
  | "SKIPPED";

/** Como va, en una palabra; lo decide el servidor con el horario y el reloj de Bogota. */
export type CampaignSituation =
  | "PROGRAMADA"
  | "ESPERANDO_HORARIO"
  | "ENVIANDO"
  | "FRENADA_POR_META"
  | "ENVIOS_APAGADOS"
  | "PAUSADA"
  | "TERMINADA"
  | "CANCELADA";

export type Weekday = "MONDAY" | "TUESDAY" | "WEDNESDAY" | "THURSDAY" | "FRIDAY" | "SATURDAY" | "SUNDAY";

/** Una franja: desde incluido, hasta excluido, en HH:MM. */
export interface CampaignDay {
  day: Weekday;
  from: string;
  to: string;
}

export interface CampaignSchedule {
  /** Solo los dias que envian. */
  days: CampaignDay[];
  skipHolidays: boolean;
  timeZone: string;
}

export interface CampaignSettings {
  schedule: CampaignSchedule;
  messagesPerMinute: number;
  contactGapDays: number;
  /** Si el negocio guardo los suyos; si no, son los de por defecto. */
  saved: boolean;
  updatedAt: string | null;
  /** El horario que la plataforma no deja pasar. */
  platformSchedule: CampaignSchedule;
  limits: {
    minMessagesPerMinute: number;
    maxMessagesPerMinute: number;
    minContactGapDays: number;
    maxContactGapDays: number;
  };
  /** Si este negocio puede confirmar campanas (lo decide la plataforma). */
  enabled: boolean;
}

/**
 * La configuracion de las campanas de plantillas de TODA la plataforma, como la
 * administra un superadministrador en /superadmin/campanas. Vive en la base
 * (V196): no hay variables de entorno detras.
 */
export type PlatformCampaignScope = "ALL" | "SELECTED";

/** Un negocio en ese panel, con sus campanas sin terminar. */
export interface PlatformCampaignBusiness {
  id: string;
  name: string;
  status: BusinessStatus;
  campaigns: { scheduled: number; running: number; paused: number };
}

export type PlatformCampaignAction =
  | "TEMPLATE_CAMPAIGNS_SENDING_ENABLED"
  | "TEMPLATE_CAMPAIGNS_SENDING_DISABLED"
  | "TEMPLATE_CAMPAIGNS_BUSINESSES_CHANGED"
  | "TEMPLATE_CAMPAIGNS_LIMIT_CHANGED";

export interface PlatformCampaignHistoryItem {
  occurredAt: string;
  action: PlatformCampaignAction;
  actorName: string | null;
  actorEmail: string | null;
  summary: string | null;
}

export interface PlatformCampaignSettings {
  /** La que hay que devolver al guardar: si otro guardo antes, 409. */
  version: number;
  sendingEnabled: boolean;
  scope: PlatformCampaignScope;
  /** Los habilitados uno a uno (vacio con ALL). */
  businesses: PlatformCampaignBusiness[];
  /** Los que tienen campanas sin terminar y no estan en la lista. */
  withCampaignsElsewhere: PlatformCampaignBusiness[];
  /** Siempre sin festivos y escrito en America/Bogota. */
  limit: CampaignSchedule;
  /** El techo legal (Ley 2300): el limite no puede pasar de aqui. */
  ceiling: CampaignSchedule;
  maxBusinesses: number;
  updatedAt: string | null;
  updatedBy: { id: string; name: string | null; email: string | null } | null;
  history: PlatformCampaignHistoryItem[];
}

export interface PlatformCampaignSettingsInput {
  version: number;
  sendingEnabled: boolean;
  scope: PlatformCampaignScope;
  businessIds: string[];
  limit: { days: CampaignDay[] };
}

export interface CampaignTemplateOption {
  name: string;
  language: string;
  category: string;
  body: string;
  variables: number;
}

export type CampaignVariableSource = "FIXED" | "CONTACT_NAME";

/** `value` es el texto fijo, o el respaldo cuando el contacto no tiene nombre. */
export interface CampaignVariable {
  position: number;
  source: CampaignVariableSource;
  value: string;
}

export interface CampaignRequest {
  /** Los filtros de la busqueda de `conversationIds`; null si solo hay agregados a mano. */
  segment: {
    from: string;
    to: string;
    tagIds: string[];
    match: SegmentTagMatch;
    channelId: string | null;
    /** Como en la busqueda: tambien los que no han escrito. */
    withoutInbound?: boolean;
  } | null;
  /** Los elegidos de esa busqueda: el servidor se queda con los que siguen en el segmento. */
  conversationIds: string[];
  /** Los agregados a mano: no tienen que cumplir el segmento, pero si todo lo demas. */
  addedConversationIds: string[];
  templateName: string;
  language: string;
  variables: CampaignVariable[];
  /** No antes de este instante (ISO); null = en cuanto el horario lo permita. */
  startAt: string | null;
  idempotencyKey?: string;
}

export interface CampaignTemplateDetail {
  name: string;
  language: string;
  category: string;
  header: { format: string; text: string | null } | null;
  body: string;
  footer: string | null;
  buttons: { type: string; text: string | null; url: string | null; phoneNumber: string | null }[];
  variables: number;
  compatible: boolean;
  blockers: string[];
}

export interface CampaignPreview {
  ready: boolean;
  problems: string[];
  warnings: string[];
  enabled: boolean;
  template: CampaignTemplateDetail | null;
  /** El texto que llegaria, armado por el servidor para el primer destinatario. */
  preview: string | null;
  channel: SegmentChannel | null;
  selected: number;
  outsideSegment: number;
  /** Agregados a mano que entran sin cumplir el segmento (puedan recibirlo o no). */
  added: number;
  /** Agregados a mano que ya no son chats del negocio. */
  addedUnavailable: number;
  eligible: number;
  skippedByReason: Record<string, number>;
  /** `reason` null = se le enviara. `added`: entra por haberlo agregado a mano. */
  recipients: { conversationId: string; name: string; phone: string | null; reason: string | null; added: boolean }[];
  settings: { schedule: CampaignSchedule; messagesPerMinute: number; contactGapDays: number };
  startsAt: string | null;
  endsAt: string | null;
}

export interface Campaign {
  id: string;
  status: CampaignStatus;
  situation: CampaignSituation;
  /** Cuando abre el horario (programada, esperando) o hasta cuando esta frenada. */
  nextAt: string | null;
  number: string | null;
  templateName: string;
  language: string;
  category: string;
  body: string;
  variables: CampaignVariable[];
  segment: {
    from: string | null;
    to: string | null;
    tags: { id: string | null; name: string | null }[];
    match: SegmentTagMatch;
    number: string | null;
    /** Cuantos se agregaron a mano sin cumplir estos filtros. Sin filtros (from null): solo agregados. */
    added?: number;
  } | null;
  settings: { schedule: CampaignSchedule; messagesPerMinute: number; contactGapDays: number };
  notBefore: string;
  recipientsTotal: number;
  createdByName: string | null;
  createdAt: string;
  startedAt: string | null;
  finishedAt: string | null;
  pauseReason: string | null;
  pauseDetail: string | null;
  pausedAt: string | null;
  throttledUntil: string | null;
  counts: {
    byStatus: Partial<Record<CampaignRecipientStatus, number>>;
    skippedByReason: Record<string, number>;
    byProviderStatus: Record<string, number>;
  };
}

/** Sin el telefono completo: viene enmascarado. */
export interface CampaignRecipient {
  id: string;
  conversationId: string;
  name: string;
  phone: string | null;
  position: number;
  status: CampaignRecipientStatus;
  reason: string | null;
  providerStatus: string | null;
  errorCode: string | null;
  error: string | null;
  sentAt: string | null;
  finishedAt: string | null;
  nextAttemptAt: string | null;
}

export interface AutomationTemplateCheck {
  fingerprint: string | null;
  preview: string | null;
  blockers: string[];
  confirmed: boolean;
}

export interface AutomationSendRow {
  id: string;
  conversationId: string;
  contactRef: string;
  stage: number;
  status: string;
  windowDate: string;
  scheduledFor: string;
  templateName: string | null;
  preview: string | null;
  sendingStartedAt: string | null;
  finishedAt: string | null;
  providerResult: string | null;
  providerHttp: number | null;
  providerStatus: string | null;
  providerStatusAt: string | null;
  providerErrorCode: string | null;
  providerError: string | null;
  messageSaved: boolean | null;
  reason: string | null;
  detail: string | null;
  exclusionId: string | null;
  appointmentCategory: string | null;
  appointmentStartsAt: string | null;
  appointmentStatus: string | null;
  repliedAt: string | null;
  reviewedAt: string | null;
  reviewNote: string | null;
  updatedAt: string;
}

export interface ContactPermissionRow {
  id: string;
  contactRef: string;
  scope: string;
  status: string;
  questionVersionId: string;
  askedAt: string;
  askExpiresAt: string;
  providerResult: string | null;
  providerStatus: string | null;
  answeredAt: string | null;
  /** La hora del boton segun Meta; aparte de la hora local de recepcion. */
  answeredProviderTs: string | null;
  validUntil: string | null;
  revokedAt: string | null;
  revokedSource: string | null;
  cancelledAt: string | null;
  cancelSource: string | null;
  reason: string | null;
  updatedAt: string;
}

export type ExclusionScope = "AUTOMATION" | "AUTOMATED" | "MARKETING" | "ALL_WHATSAPP";

export interface ContactExclusionRow {
  id: string;
  contactRef: string;
  scope: ExclusionScope;
  status: "SUSPECTED" | "CONFIRMED" | "DISMISSED" | "REVOKED";
  source: "CONTACT_TEXT" | "CONTACT_BUTTON" | "TEAM";
  conversationId: string | null;
  evidence: string;
  createdAt: string;
  resolvedAt: string | null;
  resolutionNote: string | null;
  revokedAt: string | null;
  revokeReason: string | null;
  ackStatus: string;
  ackSentAt: string | null;
}

// ---------- Base de conocimiento y agentes de IA ----------

export type KnowledgeSource = "DOCUMENT" | "CONVERSATION" | "NOTE";

export type DocumentStatus = "PENDING" | "INDEXING" | "INDEXED" | "FAILED";

export interface KnowledgeDocument {
  /** Si el agente puede mandarselo a un cliente. */
  sendable: boolean;
  /** Como se lo describe al modelo. */
  sendDescription: string | null;
  /** Sin archivo no se puede enviar: es una nota escrita a mano. */
  hasFile: boolean;
  /**
   * Si el agente se apoya en el para responder.
   *
   * Es otra decision que `sendable`: un clausulado de seguro se quiere poder
   * mandar y a la vez no se quiere que el agente conteste desde el.
   */
  quotable: boolean;
  /**
   * El unico agente que lo usa, para responder y para enviarlo. Null: todos.
   *
   * Para lo que es de un flujo y no de otro: las condiciones mayoristas son
   * del agente mayorista, y el que vende al detal no debe contestar con ellas.
   */
  agentId: string | null;
  id: string;
  title: string;
  source: KnowledgeSource;
  status: DocumentStatus;
  /** Si el agente ya puede responder con el. Lo calcula el backend. */
  usable: boolean;
  chunkCount: number;
  failureReason: string | null;
  createdAt: string;
  indexedAt: string | null;
  /**
   * Si sirve para pagar (un QR, una cuenta, un enlace o instrucciones de pago). Uno de cobro solo
   * sale cuando el cliente quiere pagar y hay algo que cobrar; renombrarlo no lo cambia.
   */
  paymentInstrument: PaymentInstrument;
  /** Si por su titulo o descripcion parece servir para pagar (para avisar si no esta clasificado). */
  looksLikePayment: boolean;
}

/** Si un documento del conocimiento sirve para pagar. */
export type PaymentInstrument = "SIN_CLASIFICAR" | "GENERAL" | "COBRO";

/** Tono con el que escribe el agente. Cada valor lleva su instruccion en el backend. */
export type AgentTone = "CERCANO" | "PROFESIONAL" | "BREVE" | "DETALLADO";

export interface AiAgent {
  id: string;
  name: string;
  /** Para que sirve, en una linea. */
  role: string;
  /** Lo que debe hacer y que no: el campo que mas cambia su conducta. */
  instructions: string;
  tone: AgentTone;
  /** Temas que atiende. Es lo que decide a quien va cada mensaje cuando hay varios. */
  topics: string;
  /** Si contesta solo o solo sugiere al asesor. */
  autoReply: boolean;
  enabled: boolean;
  /**
   * Si es el que recibe cuando el mensaje no encaja en ningun agente.
   * Un saludo no encaja en ninguno, y es el primer mensaje de casi todos.
   */
  reception: boolean;
  createdAt: string;
  /**
   * Para que canal es. Null = todos, como los agentes de siempre.
   *
   * Un agente de Instagram o Facebook atiende sus mensajes directos Y sus
   * comentarios con las mismas instrucciones. META es WhatsApp, venga por Meta
   * o por YCloud.
   */
  channel: AgentChannel | null;
}

/**
 * Que hace un agente con un mensaje del cierre automatico.
 * INHERIT = lo del negocio; ON = se manda; OFF = no se manda, ni el general.
 */
export type AgentFollowUpMode = "INHERIT" | "ON" | "OFF";

/** Los mensajes del cierre automatico de un agente. Los tiempos son los del negocio. */
export interface AgentFollowUps {
  agentId: string;
  followUp: AgentFollowUpMode;
  /** Null = sin texto propio: se usa el del negocio o el de la casa. */
  followUpMessage: string | null;
  farewell: AgentFollowUpMode;
  farewellMessage: string | null;
  updatedAt: string | null;
  /** Cuantos bytes caben por los canales del agente (Instagram: 1000). Null = sin limite. */
  maxBytes: number | null;
  /** Lo que cuenta {nombre} en ese calculo. */
  nameBytes: number;
  /**
   * El seguimiento cuando el agente ya tiene validos todos sus datos
   * obligatorios. Null = sin texto propio: sale el seguimiento de siempre.
   */
  completeMessage: string | null;
}

/**
 * Un dato que recopila un agente. El nombre y las instrucciones son del
 * negocio: si otro agente usa la misma clave, cambiarlos le cambia a el.
 */
export interface AgentDataField {
  fieldId: string;
  key: string;
  label: string;
  instructions: string | null;
  required: boolean;
  position: number;
  enabled: boolean;
  /** Los otros agentes del negocio que recopilan la misma clave. */
  sharedWith: string[];
  /** En cuantas conversaciones hay algo anotado con esa clave. */
  conversationsWithValues: number;
  /** La herramienta que lo valida, en palabras; null si vale con anotarlo. */
  validatedBy: string | null;
  /** El seguimiento cuando este dato es el primero obligatorio que falta. Null = el general. */
  followUpMessage: string | null;
  /** El seguimiento cuando el cliente ya lo dio y no quedo valido. Null = el general. */
  clarificationMessage: string | null;
}

export interface AgentDataFields {
  agentId: string;
  fields: AgentDataField[];
}

/** Una clave que ya existe en el negocio. */
export interface DataFieldCatalogEntry {
  fieldId: string;
  key: string;
  label: string;
  instructions: string | null;
}

/** Un dato que declara una herramienta del negocio, listo para agregar. */
export interface DataFieldSuggestion {
  key: string;
  label: string;
  instructions: string | null;
  required: boolean;
  tool: string;
}

export interface DataFieldsOverview {
  agents: AgentDataFields[];
  catalog: DataFieldCatalogEntry[];
  suggestions: DataFieldSuggestion[];
}

/** Los canales que puede tener un agente. META = WhatsApp. */
export type AgentChannel = "META" | "INSTAGRAM" | "FACEBOOK";

export const AGENT_CHANNELS: { id: AgentChannel | ""; label: string; hint: string }[] = [
  { id: "", label: "Todos los canales", hint: "Atiende lo que entre por donde entre. Es como funcionaban los agentes hasta ahora." },
  { id: "META", label: "WhatsApp", hint: "Solo los mensajes de WhatsApp." },
  { id: "INSTAGRAM", label: "Instagram", hint: "Sus mensajes directos y tambien sus comentarios: contesta el comentario y le escribe al interno con estas mismas instrucciones." },
  { id: "FACEBOOK", label: "Facebook", hint: "Sus mensajes de Messenger y tambien los comentarios de la pagina." },
];

/** Si un agente de ese canal atiende lo que entra por este proveedor. */
export function agenteAtiende(canalDelAgente: AgentChannel | null, provider: string): boolean {
  if (!canalDelAgente) return true;
  if (canalDelAgente === "META") return provider === "META" || provider === "YCLOUD";
  return canalDelAgente === provider;
}

export interface KnowledgeSearchResult {
  text: string;
  documentTitle: string | null;
  source: KnowledgeSource;
  score: number;
  relevant: boolean;
}

export interface AgentPreview {
  reply: string;
  /** Con que informacion construyo la respuesta. */
  context: KnowledgeSearchResult[];
}

/**
 * Borrador del formulario de un agente.
 *
 * Lo escribe la IA a partir de lo que cuenta el dueno. No esta guardado:
 * precarga el formulario para que lo revise.
 */
export interface AgentDraft {
  name: string;
  role: string;
  topics: string;
  tone: AgentTone;
  instructions: string;
}

/**
 * Una accion que el agente de atencion puede ejecutar en este negocio.
 *
 * El `id` es el nombre que ve el modelo. En pantalla se traduce a titulo y
 * para que sirve: el dueno no tiene por que leer `etiquetar_conversacion`.
 */
export interface AgentAction {
  id: string;
  /** Una linea para personas (la del catalogo), no la descripcion que lee el modelo. */
  summary: string;
  /** Como se llama para una persona. */
  label: string;
  /** La tiene todo agente (pasar a una persona). */
  mandatory: boolean;
  /** Sale de la configuracion del agente (datos que recopila, documentos). */
  derived: boolean;
}

/** Un dia de la grafica de volumen: un dia calendario de Colombia ("2026-10-29"). */
export interface DayPoint {
  day: string;
  conversations: number;
}

export interface AgentLoad {
  /** Dos personas del equipo pueden llamarse igual: el id es la llave. */
  id: string;
  name: string;
  messages: number;
}

/**
 * Resumen de la bandeja en un periodo de dias de Colombia, hoy incluido.
 *
 * `medianFirstReplySeconds` es null cuando todavia no se ha contestado ninguna
 * conversacion: hay que distinguir "sin datos" de "cero segundos".
 *
 * Las respuestas no cuentan notas internas ni envios de campanas o
 * automatizaciones. `aiReplies` es lo que escribio la IA: el agente y tambien
 * mensajes automaticos (el "sigues ahi" y la despedida del cierre automatico)
 * que hoy no se pueden separar. No es "lo que resolvio la IA".
 */
export interface InboxMetrics {
  /** Primer dia del periodo ("2026-10-23"). */
  fromDay: string;
  /** Ultimo dia del periodo: hoy en Colombia. */
  toDay: string;
  newConversations: number;
  /** Nuevas en los dias justo anteriores, de la misma longitud: con lo que se compara. */
  previousNewConversations: number;
  open: number;
  resolved: number;
  medianFirstReplySeconds: number | null;
  aiReplies: number;
  humanReplies: number;
  aiShare: number;
  /** Un punto por cada dia del periodo, tambien los dias en cero. */
  byDay: DayPoint[];
  byAgent: AgentLoad[];
}

/**
 * La bandeja ahora mismo, contada en el servidor sobre todas las
 * conversaciones del negocio (no sobre una pagina). Sin hilos del equipo con
 * su asistente ni lo desactivado por abandono.
 */
export interface InboxNow {
  /** Abiertas en las que el cliente escribio de ultimo: nadie le ha contestado. */
  waitingReply: number;
  /** De las anteriores, las que esperan hace mas de 15 minutos. */
  waitingOver15Min: number;
  /** El agente las paso a una persona y nadie del equipo ha intervenido desde entonces. */
  handedOffUnattended: number;
  /** Clientes que escribieron hoy (Colombia) y ya tuvieron respuesta despues. */
  repliedToday: number;
  /** Con un seguimiento apuntado. */
  withFollowUp: number;
  /** Abiertas con una etiqueta cuyo nombre habla de venta (prospecto, cotizacion, venta...). */
  withSalesTag: number;
  /** Abiertas con una etiqueta que dice "cotiz". */
  withQuoteTag: number;
  /** Distintas con seguimiento o con etiqueta de venta. */
  opportunities: number;
  /** Abiertas por tipo de canal: META, YCLOUD, INSTAGRAM, FACEBOOK, EMAIL. */
  openByProvider: Partial<Record<InboxProvider, number>>;
}

// ---------- Plataforma ----------

/**
 * El estado de la plataforma entera. Solo lo sirve el backend a un SUPER_ADMIN.
 *
 * No trae ingresos ni consumo del agente: el plan no guarda precio y el saldo
 * no se debita todavia, asi que no hay de donde sacarlos. Se anaden aqui el dia
 * que existan, no antes.
 */
export interface PlatformOverview {
  /** Mes que describe `currentMonth`, en ISO AAAA-MM. */
  month: string;
  businesses: PlatformBusinesses;
  connectivity: PlatformConnectivity;
  currentMonth: PlatformActivity;
  previousMonth: PlatformActivity;
  /** Variacion porcentual. Null cuando el mes anterior fue cero: no hay con que comparar. */
  conversationsChange: number | null;
  messagesChange: number | null;
  balance: Wallet;
  plans: PlatformPlans;
  recentSignups: PlatformSignup[];
}

/**
 * Los planes de la plataforma: quien los tiene y cuanto valdrian.
 *
 * <b>Todo importe de aqui es una ESTIMACION.</b> No hay pasarela conectada y no
 * existe ningun apunte de pago: es lo que valdrian los planes asignados segun
 * el precio del catalogo. Los nombres lo dicen para que ninguna pantalla lo
 * pinte como facturacion sin darse cuenta.
 */
export interface PlatformPlans {
  /** Planes del catalogo sin retirar, incluidos los que no tiene nadie. */
  activePlans: number;
  /** Negocios con algun plan, en cualquier estado. */
  businessesWithPlan: number;
  /** Los que ademas estan activos: los unicos que suman al ingreso estimado. */
  operativeWithPlan: number;
  businessesWithoutPlan: number;
  estimatedMonthlyCents: number;
  /** El mensual por doce. No proyecta altas, bajas ni cambios de plan. */
  estimatedYearlyCents: number;
  currency: string;
  /** Null si ningun negocio tiene plan: "el mas usado" de nada no es respuesta. */
  mostUsed: PlatformPlanShare | null;
  /** Del plan con mas negocios al que menos. */
  distribution: PlatformPlanShare[];
}

export interface PlatformPlanShare {
  id: string;
  title: string;
  period: PlanPeriod;
  priceCents: number;
  currency: string;
  /** Un plan retirado sale igual si tiene negocios: los conservan. */
  active: boolean;
  businesses: number;
  operative: number;
  /** Lo que valdria al mes este grupo, ya convertido desde su periodo. */
  estimatedMonthlyCents: number;
}

export interface PlatformBusinesses {
  total: number;
  active: number;
  pending: number;
  suspended: number;
  /** Nunca terminaron el asistente inicial. */
  withoutSetup: number;
}

export interface PlatformConnectivity {
  connected: number;
  /** Creados y sin canal jamas: la activacion que se quedo a medias. */
  neverConnected: number;
  /** Tuvieron canal y hoy no lo tienen activo. */
  disconnected: number;
  activeChannelsByProvider: Partial<Record<InboxProvider, number>>;
}

export interface PlatformActivity {
  conversations: number;
  messages: number;
  aiReplies: number;
  humanReplies: number;
  aiShare: number;
  /** Negocios con al menos un mensaje en el mes. */
  activeBusinesses: number;
}

export interface PlatformSignup {
  id: string;
  name: string;
  slug: string;
  status: BusinessStatus;
  connected: boolean;
  createdAt: string;
}

/**
 * El censo de negocios del panel de plataforma, una pagina cada vez.
 *
 * `total` y `summary` NO son lo mismo, y la diferencia importa: `total` son los
 * que coinciden con los filtros -es lo que permite decir "1-25 de 120"- y
 * `summary` es la cartera entera, sin filtrar. Confundirlos haria que la
 * tarjeta de cabecera dijera "3 negocios" solo porque tres coincidian con lo
 * que alguien tecleo en el buscador.
 *
 * Es la misma distincion que hay en `PlanBusinesses` entre `plan.businesses` y
 * `total`. Ver `PlatformDtos.BusinessDirectoryResponse` en el backend.
 */
export interface BusinessDirectory {
  items: BusinessRow[];
  /** Cuantos coinciden con la consulta, no cuantos trae esta pagina. */
  total: number;
  page: number;
  size: number;
  /** La cartera entera. No responde a los filtros, a proposito. */
  summary: PlatformBusinesses;
}

/**
 * Un negocio en el listado.
 *
 * Es mas pequeno que `Business` a proposito: no lleva logo, ni color, ni
 * modulos, que son de la pantalla del propio negocio. Lo que si lleva y aquel
 * no es el plan, que es la columna por la que existe esta pantalla.
 */
export interface BusinessRow {
  id: string;
  name: string;
  slug: string;
  status: BusinessStatus;
  provider: InboxProvider;
  /** El numero o la direccion con la que se reconoce la bandeja. Nunca la credencial. */
  accountRef: string | null;
  senderRef: string | null;
  connected: boolean;
  /** Null si no se le ha asignado ninguno. Puede venir retirado: lo conserva. */
  plan: PlanRef | null;
}

/** El plan de una fila: lo justo para pintarlo. Sin precio ni modulos. */
export interface PlanRef {
  id: string;
  title: string;
  /** Si sigue en el catalogo. Un plan retirado se marca, no se esconde. */
  active: boolean;
}

/**
 * Como esta un canal, en una palabra.
 *
 * Tres valores y no dos: un canal con la credencial rechazada figura como
 * conectado -nadie lo apago- y sin embargo no entra nada por el. Es justo el
 * caso que trae al cliente a soporte.
 */
export type ChannelHealth = "CONECTADO" | "CREDENCIAL_RECHAZADA" | "DESCONECTADO";

/**
 * La ficha de un negocio en el panel de plataforma.
 *
 * Lo que NO esta aqui, y no es un olvido: el equipo y la bitacora, que tienen
 * sus propios endpoints y paginan; y cualquier dato de cobro, porque el plan no
 * lleva precio y no hay pasarela conectada. Ver `PlatformDtos` en el backend.
 */
export interface BusinessProfile {
  id: string;
  name: string;
  slug: string;
  status: BusinessStatus;
  provider: InboxProvider;
  /** El rubro elegido en el asistente. Null si nunca lo eligio. */
  category: BusinessCategory | null;
  /**
   * El plan contratado, o null si no se le ha asignado ninguno.
   *
   * Puede venir retirado (`active: false`): un plan archivado no se puede
   * elegir de nuevo, pero el negocio que ya lo tenia lo conserva. Esconderlo
   * diria que el cliente no tiene plan cuando si lo tiene.
   */
  plan: Plan | null;
  /** Desde cuando tiene ese plan. Null si no tiene ninguno. */
  planAssignedAt: string | null;
  connected: boolean;
  /** Si termino el asistente inicial. */
  setupCompleted: boolean;
  createdAt: string;
  modules: ProductModule[];
  /** Null si el negocio se quedo sin dueno. Es un hallazgo, no un hueco. */
  owner: BusinessOwner | null;
  activity: BusinessLastActivity;
  channels: ProfileChannel[];
}

export interface BusinessOwner {
  id: string;
  name: string;
  email: string;
  enabled: boolean;
  createdAt: string;
}

/**
 * Cuando se movio algo de verdad en el negocio.
 *
 * Null es "nunca", nunca "cero". Ninguno de los tres es la fecha de
 * modificacion del registro: esa la cambia un cambio de logo igual que un mes
 * entero de conversaciones.
 */
export interface BusinessLastActivity {
  /** El mensaje mas reciente de cualquiera de sus conversaciones. */
  lastMessage: string | null;
  /** La ultima entrada al panel de alguien de su equipo. */
  lastLogin: string | null;
  /** El mas reciente de los dos, ya resuelto por el backend. */
  lastActivity: string | null;
}

/**
 * Un canal con su diagnostico.
 *
 * Incluye los desconectados a proposito: "el WhatsApp se cayo el martes" es
 * media respuesta de soporte, y un listado que solo ensena los activos la
 * esconde. Las credenciales no vienen: se guardan, no se devuelven.
 */
export interface ProfileChannel {
  id: string;
  provider: InboxProvider;
  /** La cuenta en el proveedor. En correo, la direccion. */
  accountRef: string | null;
  senderRef: string | null;
  connectedAt: string | null;
  disconnectedAt: string | null;
  /** El mensaje mas reciente que entro o salio por ESTE canal. */
  lastMessage: string | null;
  /** Cuando el proveedor rechazo la credencial, si sigue vigente. */
  credentialRejectedAt: string | null;
  health: ChannelHealth;
}

// ---------- Agenda ----------

/** En que ha quedado una cita. */
export type AppointmentStatus = "SCHEDULED" | "CANCELLED" | "NO_SHOW";

export interface Appointment {
  id: string;
  /** Hilo del que nacio la cita, si nacio de uno. */
  conversationId: string | null;
  contactRef: string;
  contactName: string | null;
  /** Nombre si se conoce; si no, el telefono. */
  displayName: string;
  title: string;
  /** ISO-8601 en UTC, tal como lo serializa Instant. */
  startsAt: string;
  endsAt: string;
  durationMin: number;
  status: AppointmentStatus;
  /** Si sigue ocupando su hueco. Lo calcula el backend. */
  active: boolean;
  notes: string | null;
  createdAt: string;
  /** Clave de la paleta fija, o null. */
  color: string | null;
  /** Correo invitado a la reunion, si hay. */
  inviteeEmail: string | null;
  /** Enlace de Meet/Teams, si el calendario creo uno. */
  meetUrl: string | null;
  /** Si quedo copiada en el calendario conectado (Google u Outlook). */
  inCalendar?: boolean;
}

export const APPOINTMENT_STATUS_LABEL: Record<AppointmentStatus, string> = {
  SCHEDULED: "En pie",
  CANCELLED: "Cancelada",
  NO_SHOW: "No vino",
};

// ---------- Reservas (mesa / experiencia) ----------

/** En que ha quedado una reserva. Distinto de AppointmentStatus: nace CONFIRMED. */
export type ReservationStatus = "CONFIRMED" | "CANCELLED" | "NO_SHOW" | "ARRIVED";

/**
 * Como nacio la reserva. No es el canal de mensajeria: es la puerta
 * (agente, panel, telefono, presencial, cortesia).
 */
export type ReservationSource =
  | "AGENT"
  | "MANUAL"
  | "CALL"
  | "WALK_IN"
  | "COURTESY"
  /** Llego por el formulario de Google del negocio. */
  | "FORM";

export interface Reservation {
  id: string;
  conversationId: string | null;
  contactRef: string;
  guestName: string;
  displayName: string;
  /** ISO-8601 en UTC. */
  startsAt: string;
  partySize: number;
  decoration: boolean;
  notes: string | null;
  status: ReservationStatus;
  /** Si sigue contando para aforo. Lo calcula el backend. */
  active: boolean;
  source: ReservationSource;
  channelId: string | null;
  eventId: string | null;
  createdByUserId: string | null;
  exceptionAuthorized: boolean;
  exceptionReason: string | null;
  exceptionAuthorizedBy: string | null;
  createdAt: string;
  updatedAt: string;
  /** "Cumpleanos", "aniversario": el "Tipo de evento" del resumen. */
  occasion?: string | null;
  /** El paquete de decoracion elegido, copiado al elegirlo. */
  decorationPackageId?: string | null;
  decorationName?: string | null;
  decorationPriceCents?: number | null;
  decorationDepositCents?: number | null;
  /** Mesa o zona que asigna el equipo ("Mesa 16", "Party 1"). Null = por asignar. */
  table?: string | null;
}

/** Un paquete de decoracion que se ofrece con la reserva. */
export interface DecorationPackage {
  id: string;
  name: string;
  items: string[];
  priceCents: number;
  /** Porcentaje que se abona para separarla. */
  depositPercent: number;
  /** El abono ya calculado por el backend. */
  depositCents: number;
  active: boolean;
  /** Sus fotos, la principal primero (hasta 4). */
  photos?: { key: string; url: string | null }[];
}

/** Lo que va en el resumen de cada reserva y es del negocio. */
export interface ReservationConfirmation {
  durationMinutes: number | null;
  paymentInstructions: string | null;
  policies: string | null;
}

export const RESERVATION_STATUS_LABEL: Record<ReservationStatus, string> = {
  CONFIRMED: "En pie",
  CANCELLED: "Cancelada",
  NO_SHOW: "No vino",
  ARRIVED: "Llegaron",
};

export const RESERVATION_SOURCE_LABEL: Record<ReservationSource, string> = {
  AGENT: "Agente",
  MANUAL: "Manual",
  CALL: "Llamada",
  WALK_IN: "Presencial",
  COURTESY: "Cortesia",
  FORM: "Formulario",
};

/**
 * Una nota interna con la conversacion a la que pertenece.
 *
 * Los campos de la ficha comercial son opcionales y lo seguiran siendo: una
 * nota que escribio una persona no tiene ninguno, y las de antes de que la
 * ficha existiera tampoco. La pantalla pinta lo de siempre cuando faltan.
 */
export interface NoteEntry {
  id: string;
  conversationId: string;
  conversationName: string;
  content: string;
  /** Quien la escribio. Ausente en respuestas viejas del API. */
  authorType?: AuthorType;
  authorId?: string | null;
  createdAt: string;
  /** Las etiquetas del hilo HOY, con su origen. Vacio si el API no las manda. */
  tags?: Tag[];
  /** Por que esta conversacion merece una llamada. Solo con ficha. */
  reason?: string | null;
  /** El dinero del cliente, ya redactado por el servidor ("No lo dijo"). */
  amount?: string | null;
  /** Lo que se podria hacer. Recomendaciones, no cosas hechas. */
  actions?: string[];
}

/**
 * Una pagina de notas, con cuantas hay en total.
 *
 * `total` es del filtro y no del negocio: si se eligio una etiqueta, cuenta
 * las de esa etiqueta. Es sobre eso sobre lo que pagina la pantalla.
 */
export interface NotePage {
  items: NoteEntry[];
  total: number;
  page: number;
  size: number;
}

// ---------- Notas internas ----------

/** Una nota del equipo dentro de una conversacion. El cliente nunca la ve. */
export interface InternalNote {
  id: string;
  conversationId: string;
  /** Con quien es la conversacion donde se escribio. */
  conversationName: string;
  content: string;
  createdAt: string;
}

/**
 * Que hace el bot cuando el cliente deja de responder.
 *
 * Los `default*` vienen del backend para que la pantalla los pinte como
 * marcador cuando el negocio no puso los suyos, sin duplicar los textos aqui.
 */
/**
 * Cuando se esconden solas las conversaciones abandonadas.
 *
 * Los limites los manda el servidor en vez de estar duplicados aqui: si
 * manana cambian alli, esta pantalla se entera sola.
 */
export interface DeactivationSettings {
  enabled: boolean;
  /** Dias de silencio del cliente tras los cuales se esconde el hilo. */
  days: number;
  minDays: number;
  maxDays: number;
  defaultDays: number;
}

/**
 * La retoma del agente en un canal de atencion. El canal y su nombre los da
 * el backend: la pantalla no tiene su propia lista de canales.
 */
export interface AgentResumeChannel {
  /** El tipo de canal tal como lo nombra el backend (WHATSAPP, INSTAGRAM...). */
  channel: string;
  /** Como se le nombra en pantalla. */
  label: string;
  /** Si el negocio tiene ahora algun canal de ese tipo conectado. */
  connected: boolean;
  enabled: boolean;
  /** Horas que dura el apagado de un chat de este canal antes de vencer solo. */
  hours: number;
}

/** La retoma del agente: cuanto dura el apagado manual de un chat, canal por canal. */
export interface AgentResumeSettings {
  /** @deprecated Contrato anterior (la de WhatsApp). Leer `channels`. */
  enabled: boolean;
  /** @deprecated Contrato anterior (la de WhatsApp). Leer `channels`. */
  hours: number;
  minHours: number;
  maxHours: number;
  suggestedHours: number;
  /** Los cuatro canales, conectados o no, en el orden del backend. */
  channels: AgentResumeChannel[];
}

/**
 * El reinicio del contexto comercial por inactividad en un canal de atencion
 * (V264). El canal y su nombre los da el backend.
 */
export interface ContextResetChannel {
  /** El tipo de canal tal como lo nombra el backend (WHATSAPP, INSTAGRAM...). */
  channel: string;
  /** Como se le nombra en pantalla. */
  label: string;
  /** Si el negocio tiene ahora algun canal de ese tipo conectado. */
  connected: boolean;
  enabled: boolean;
  /** Horas sin mensajes del cliente tras las que su siguiente mensaje empieza una atencion nueva. */
  hours: number;
  /** Desde cuando esta encendido (ISO); null si esta apagado. */
  enabledSince: string | null;
}

/** El reinicio del contexto por inactividad, canal por canal. Apagado por defecto. */
export interface ContextResetSettings {
  minHours: number;
  maxHours: number;
  suggestedHours: number;
  /** Los cuatro canales, conectados o no, en el orden del backend. */
  channels: ContextResetChannel[];
}

export interface AutoCloseSettings {
  /** Minutos que el agente calla si alguien contesta desde el WhatsApp del negocio. */
  botPauseMinutes: number;
  enabled: boolean;
  /**
   * Si el cierre archiva el chat. Apagado, solo se pregunta «¿sigues ahi?» y
   * a Archivados llega unicamente lo que archive una persona.
   */
  archiveAutomatically: boolean;
  followUpMinutes: number;
  closeMinutes: number;
  /** Null = se usa el de por defecto. */
  followUpMessage: string | null;
  farewellMessage: string | null;
  defaultFollowUpMessage: string;
  defaultFarewellMessage: string;
}

/**
 * El aprendizaje automatico de la voz: si el agente aprende solo de los chats
 * del dueno y a que hora lo hace cada dia.
 */
export interface VoiceLearningSettings {
  enabled: boolean;
  /** "HH:mm", hora de reloj en la zona de `timeZone`. */
  runAt: string;
  /** La que tiene un negocio que nunca la cambio: "02:00". */
  defaultRunAt: string;
  /** La zona en la que se lee la hora, p. ej. "America/Bogota". */
  timeZone: string;
  /** Cuando corre el proximo repaso. Null si esta apagado. */
  nextRunAt: string | null;
  /** El de hoy ya toca y no ha corrido: sale en los proximos minutos. */
  runPending: boolean;
  lastRunStartedAt: string | null;
  lastRunFinishedAt: string | null;
  /** Chats aprendidos o actualizados en el ultimo repaso. */
  lastRunLearned: number;
  lastRunFailed: number;
  /** El ultimo repaso empezo y no anoto como termino: sigue en marcha o lo corto un reinicio. */
  lastRunUnfinished: boolean;
}

// ---------- PQRS ----------

/** Las cinco letras de PQRSF. Fijas: son la clasificacion, no las areas del negocio. */
export type PqrsType =
  | "PETICION"
  | "QUEJA"
  | "RECLAMO"
  | "SUGERENCIA"
  | "FELICITACION";

export type PqrsStatus = "ABIERTA" | "EN_PROCESO" | "RESUELTA" | "CERRADA";

export type PqrsReporter = "CLIENTE" | "COLABORADOR" | "PROVEEDOR";

export type PqrsSource = "WHATSAPP" | "WEB" | "PRESENCIAL" | "CORREO";

export interface PqrsCase {
  id: string;
  /** Hilo del que salio el caso, si salio de uno. */
  conversationId: string | null;
  ticketNumber: string;
  type: PqrsType;
  typeLabel: string;
  reporter: PqrsReporter;
  /** Clave del area. Null si el negocio no clasifica, o si el modelo no acerto. */
  moduleKey: string | null;
  /** Nombre del area resuelto contra el catalogo actual; cae a la clave si se borro. */
  moduleLabel: string | null;
  customerName: string;
  /** El cliente pidio no dar su nombre, que no es lo mismo que no habersele preguntado. */
  anonymous: boolean;
  customerEmail: string | null;
  customerPhone: string;
  customerCity: string | null;
  subject: string;
  description: string;
  status: PqrsStatus;
  /** Si cuenta como pendiente. Lo calcula el backend. */
  open: boolean;
  source: PqrsSource;
  createdAt: string;
  updatedAt: string;
  resolvedAt: string | null;
}

/**
 * Un area de PQRS del negocio.
 *
 * `key` es estable y `label` no: renombrar el area cambia como se lee el
 * historial, no a que area pertenece cada caso.
 */
export interface PqrsModule {
  id: string;
  key: string;
  label: string;
  /** Un caso de esta area no se registra sin el correo del cliente. */
  requiresEmail: boolean;
  sortOrder: number;
}

/**
 * Una vacante de empleo del negocio ("Trabaja con nosotros").
 *
 * `vacancyCount` son los puestos abiertos ahora mismo: llega a cero y la
 * vacante deja de ofrecerse, pero no se borra sola, porque volver a abrirla
 * es subir un numero y no reescribir la ficha.
 */
export interface Vacancy {
  id: string;
  city: string;
  branch: string;
  vacancyName: string;
  vacancyCount: number;
  createdAt: string;
}

/**
 * Una sede del negocio (modulo Sedes).
 *
 * La ciudad y el nombre son la llave: el backend no deja repetir el nombre en
 * la misma ciudad, sin distinguir tildes ni mayusculas, y la importacion usa
 * esa misma pareja para actualizar en vez de duplicar.
 */
export interface Branch {
  id: string;
  city: string;
  name: string;
  address: string | null;
  /** Barrios o zonas que atiende. Puede ser ["Todos"]. */
  neighborhoods: string[];
  /** La sede principal de su ciudad: se lista primero. */
  main: boolean;
  phone: string | null;
  mapUrl: string | null;
  delivers: boolean;
  /** Link propio de domicilio (Rappi, pagina, WhatsApp). Sin el, no se inventa uno. */
  deliveryUrl: string | null;
  /** Lo que el agente debe saber de esta sede y no cabe en los otros campos. */
  notes: string | null;
}

/** Lo que se manda al crear, editar o importar: la sede sin id. */
export type BranchInput = Omit<Branch, "id">;

// ---------- Sitios (docs/specs/sitios.md) ----------

/** Un modelo de IA para escribir el sitio. `available` = el servidor tiene su llave. */
export interface SiteModel {
  key: string;
  label: string;
  description: string;
  available: boolean;
}

/** Los creditos del mes: cada pedido (crear o pedir un cambio) gasta uno. */
/** Fase C: el sitio compilado que se sirve en <slug>.mezzi.app (docs/specs/publicar-sitios.md). */
export type SitePublicationStatus = "PENDING" | "BUILDING" | "LIVE" | "FAILED" | "REPLACED";

export interface SitePublication {
  id: string;
  projectId: string;
  status: SitePublicationStatus;
  /** Por que fallo, con la frase para pedirle a la IA si es un caso conocido. */
  error: string | null;
  files: number;
  createdAt: string;
  finishedAt: string | null;
}

export interface SiteDomain {
  id: string;
  /** www.sutienda.com */
  domain: string;
  verified: boolean;
  verifiedAt: string | null;
  /** Por que no se pudo verificar la ultima vez. */
  checkError: string | null;
  url: string;
}

export interface SitePublishState {
  /** Lo que se sirve hoy, si hay. */
  live: SitePublication | null;
  /** El ultimo intento: puede estar en curso o haber fallado. */
  latest: SitePublication | null;
  /** https://<slug>.mezzi.app */
  url: string;
  domains: SiteDomain[];
  /** A donde debe apuntar el DNS de un dominio propio (sitios.mezzi.app). */
  dnsTarget: string;
}

export interface SiteUsage {
  used: number;
  limit: number;
  remaining: number;
  /** ISO: cuando vuelven a estar todos. */
  resetsAt: string;
}

export interface SiteProject {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  /** Hay una version generandose (trabajo QUEUED o RUNNING). Solo lo trae el detalle. */
  working?: boolean;
}

export type SiteMessageRole = "USER" | "ASSISTANT";
export type SiteMessageType = "RESULT" | "ERROR";

/** La version que dejo un mensaje: lo justo para pintarla, sin los archivos. */
export interface SiteFragmentRef {
  id: string;
  title: string;
  sandboxUrl: string | null;
  /** La version de la que partio esta. Null en la primera y en las hechas antes de registrarlo (V257). */
  parentId?: string | null;
}

export interface SiteMessage {
  id: string;
  role: SiteMessageRole;
  type: SiteMessageType;
  content: string;
  model: string | null;
  createdAt: string;
  fragment: SiteFragmentRef | null;
}

/** La version completa: archivos como ruta -> contenido. */
export interface SiteFragment extends SiteFragmentRef {
  files: Record<string, string>;
}

/** Respuesta de revivir el sandbox: la URL buena y si hubo que recrearlo. */
export interface SiteSandbox {
  sandboxUrl: string;
  restored: boolean;
}

export const PQRS_TYPE_LABEL: Record<PqrsType, string> = {
  PETICION: "Peticion",
  QUEJA: "Queja",
  RECLAMO: "Reclamo",
  SUGERENCIA: "Sugerencia",
  FELICITACION: "Felicitacion",
};

export const PQRS_STATUS_LABEL: Record<PqrsStatus, string> = {
  ABIERTA: "Abierta",
  EN_PROCESO: "En proceso",
  RESUELTA: "Resuelta",
  CERRADA: "Cerrada",
};

export const PQRS_REPORTER_LABEL: Record<PqrsReporter, string> = {
  CLIENTE: "Cliente",
  COLABORADOR: "Colaborador",
  PROVEEDOR: "Proveedor",
};

export const PQRS_SOURCE_LABEL: Record<PqrsSource, string> = {
  WHATSAPP: "WhatsApp",
  WEB: "Web",
  PRESENCIAL: "Presencial",
  CORREO: "Correo",
};

/**
 * A que correos avisa el negocio sus casos de PQRS.
 *
 * Las reglas van en orden y gana la primera que casa: es lo que permite que
 * "trabaja con nosotros + Medellin" vaya a un correo y el resto del pais a
 * otro. La pantalla las manda como se ven, y como se ven es como se evaluan.
 */
/** El reparto de los avisos de PQRS. */
export interface PqrsEmailConfig {
  enabled: boolean;
  /** A donde va un caso cuyo modulo no tiene regla. Vacio = no se envia y queda en el log. */
  fallbackTo: string | null;
  rules: PqrsEmailRule[];
}

export interface PqrsEmailRule {
  moduleKey: string;
  /** Contiene, sin tildes: "medellin" casa con "Medellín". Null = cualquier ciudad. */
  cityMatch: string | null;
  toEmails: string;
  ccEmails: string | null;
}

/** Un correo que la plataforma envio -o intento enviar- en nombre del negocio. */
export interface EmailLogEntry {
  id: string;
  /** PQRS (avisos de casos), CUENTA (recuperacion, invitaciones) o BANDEJA
   *  (el asistente devolvio una conversacion y hace falta una persona). */
  kind: "PQRS" | "CUENTA" | "BANDEJA" | "SOPORTE" | "FACTURACION";
  senderEmail: string;
  toEmails: string;
  ccEmails: string | null;
  subject: string;
  status: "SENT" | "FAILED";
  /** Solo en los fallidos: el motivo. */
  error: string | null;
  createdAt: string;
}

/**
 * Si el negocio pide autorizacion de tratamiento de datos antes de atender.
 *
 * Los textos nulos significan "usa el de por defecto", que viaja aparte en
 * `default*`. El `preview` es la pregunta ya montada con el enlace dentro,
 * tal y como la lee el cliente: la compone el backend para que la pantalla no
 * tenga que repetir esas reglas y acabar diciendo algo distinto.
 */
export interface DataConsentSettings {
  enabled: boolean;
  requestMessage: string | null;
  acceptedMessage: string | null;
  declinedMessage: string | null;
  policyUrl: string | null;
  preview: string;
  defaultRequestMessage: string;
  defaultAcceptedMessage: string;
  defaultDeclinedMessage: string;
}

/**
 * Un producto del catalogo.
 *
 * Los precios van en CENTAVOS, como en el backend. Es un `long` alla y un
 * number aca; el nombre lleva la unidad para que nadie divida dos veces ni se
 * olvide de dividir. No confundir con el umbral de avisos, que va en pesos.
 */
export interface Product {
  id: string;
  sku: string;
  title: string;
  description: string | null;
  priceCents: number;
  salePriceCents: number | null;
  currency: string;
  available: boolean;
  published: boolean;
  category: string | null;
  /** Enlace firmado y temporal, no una URL permanente. Puede venir null. */
  imageUrl: string | null;
  /** Null = sin control de inventario; 0 = agotado. Aparte de `available`. */
  stockQuantity: number | null;
  updatedAt: string;
  /** La ficha: varia de un producto a otro y sirve para filtrar. */
  brand: string | null;
  /** En que se vende y se cuenta: UNIDAD, KG, G, LB, L, ML, M, PAR, CAJA, PAQUETE. */
  unit: ProductUnit;
  /** Abreviatura: "kg", "und"... */
  unitShort: string;
  attributes: ProductAttribute[];
  /** Todas las fotos, la principal primero. key sirve para ordenar o quitar. */
  images?: { key: string; url: string | null }[];
  /** El grupo de variantes (tamanos, tonos) al que pertenece; null si va solo. */
  itemGroupId?: string | null;
  /**
   * Lo que cuesta UNA unidad hoy, calculado por el servidor: la oferta fija,
   * la promocion vigente sin cantidad minima o la lista.
   */
  effectivePriceCents?: number;
  /** La promocion guardada de ESTE producto (no de su grupo), en el estado que este. */
  promotion?: ProductPromotion | null;
  /**
   * Lo que pesa una unidad, en gramos, para el envio por peso. Null = no se
   * sabe. Lo trae la lectura de un producto, no el listado del panel.
   */
  weightGrams?: number | null;
  /** Como se usa, con las palabras del negocio; el agente lo dice solo si lo preguntan. */
  usageInstructions?: string | null;
  /** Sus caracteristicas (medidas, potencia...); el agente las usa si preguntan. La tienda no la muestra. */
  technicalSheet?: string | null;
  /** El archivo original de la ficha tecnica; el agente lo manda si la piden. `url` es temporal. */
  technicalSheetFile?: { name: string; contentType: string; size: number; url: string | null } | null;
  /**
   * Lo que le cuesta una unidad al negocio, en centavos de su moneda. Null = no
   * se sabe. Solo llega a quien administra el catalogo; nunca a la tienda.
   */
  unitCostCents?: number | null;
  /**
   * Desde cuantas unidades tiene "pocas" (V281): el suyo o el del negocio. Lo
   * trae el listado del panel; null/ausente = el de siempre (5).
   */
  lowStockThreshold?: number | null;
  /**
   * KIT o COMBO si lo es (V307): sus unidades (stockQuantity) se calculan con
   * las de sus componentes, no son existencias propias. Null/ausente = normal.
   */
  kitKind?: "KIT" | "COMBO" | null;
}

/** Que hacer con la promocion al guardar el producto. Sin mandarlo, KEEP: no se toca. */
export type AccionDePromocion = "KEEP" | "SET" | "REMOVE";

export type TipoDePromocion = "PORCENTAJE" | "IMPORTE_POR_UNIDAD";

export type EstadoDePromocion =
  | "INACTIVA"
  | "PROGRAMADA"
  | "VENCIDA"
  | "SUSPENDIDA"
  | "INVALIDA"
  | "VIGENTE";

/**
 * La promocion de un producto como la devuelve el panel (spec de promociones).
 * Los precios los calcula el servidor; la pantalla no los recalcula.
 */
export interface ProductPromotion {
  id: string;
  name: string;
  description: string | null;
  /** Las condiciones en una frase, armada solo con las reglas. */
  conditionsSummary: string;
  type: TipoDePromocion;
  percent: number | null;
  amountCents: number | null;
  minQuantity: number | null;
  /** "yyyy-MM-dd", dias inclusive en Bogota. */
  startsOn: string | null;
  endsOn: string | null;
  active: boolean;
  status: EstadoDePromocion;
  suspendedReason: string | null;
  invalidReason: string | null;
  /** Una unidad con el descuento sobre la lista actual, o null si no deja un precio valido. */
  unitPriceCents: number | null;
  /** Sin cantidad minima: vigente, es el precio de consulta. */
  general: boolean;
  /** La version de nombre, descripcion y reglas: va de vuelta al aceptarlas. */
  conditionsVersion: string;
  accepted: boolean;
  warnings: { code: string; severity: "BLOQUEA" | "AVISA"; phrase: string; message: string }[];
}

/** La promocion que se manda con SET. Las reglas las valida el backend. */
export interface PromotionInput {
  name: string;
  description: string | null;
  type: TipoDePromocion;
  percent: number | null;
  amountCents: number | null;
  minQuantity: number | null;
  startsOn: string | null;
  endsOn: string | null;
  active: boolean;
  /** version: la conditionsVersion que se leyo al aceptar; null = lo que trae esta peticion. */
  acceptance: { accepted: boolean; version: string | null } | null;
}

/**
 * Si el negocio puede activar promociones (GET .../products/promotions/availability).
 * Sin el modulo Tienda no se pueden crear ni editar; con una tienda externa o
 * un sitio con IA se pueden guardar inactivas.
 */
export interface DisponibilidadDePromociones {
  enabled: boolean;
  blockers: { code: "SIN_MODULO_TIENDA" | "TIENDA_EXTERNA" | "SITIO_CON_IA"; message: string }[];
}

/**
 * Una pagina de la tabla de Productos, filtrada y ordenada en el backend.
 *
 * `total` es del filtro y no del negocio. `page` empieza en cero.
 */
export interface ProductPage {
  items: Product[];
  total: number;
  page: number;
  size: number;
}

/** Lo que pinta el Inicio de la Tienda: conteos y los pocos productos que ensena. */
export interface ProductSummary {
  total: number;
  published: number;
  /** Los ultimos modificados. */
  recent: Product[];
  /** Publicados y disponibles, en el orden del catalogo. */
  inStore: Product[];
}

/** Categorias, marcas y atributos que ya usa el catalogo: filtros y sugerencias. */
export interface ProductFacets {
  categories: string[];
  brands: string[];
  /** `uses`: en cuantas fichas aparece ese nombre; el formulario sugiere primero los mas usados. */
  attributes: { name: string; values: string[]; uses: number }[];
}

export type ProductUnit = "UNIDAD" | "KG" | "G" | "LB" | "L" | "ML" | "M" | "PAR" | "CAJA" | "PAQUETE";

/** Un dato libre del producto: Peso "500 g", Talla "M", Color "Negro". */
export interface ProductAttribute {
  name: string;
  value: string;
}

export const PRODUCT_UNIT_LABEL: Record<ProductUnit, string> = {
  UNIDAD: "Por unidad",
  KG: "Por kilo (kg)",
  G: "Por gramo (g)",
  LB: "Por libra (lb)",
  L: "Por litro (L)",
  ML: "Por mililitro (ml)",
  M: "Por metro (m)",
  PAR: "Por par",
  CAJA: "Por caja",
  PAQUETE: "Por paquete",
};

export interface ProductInput {
  sku: string | null;
  title: string;
  description: string | null;
  priceCents: number;
  salePriceCents: number | null;
  category: string | null;
  available: boolean;
  /** Null = sin control de inventario; 0 = agotado. */
  stockQuantity: number | null;
  brand: string | null;
  unit: ProductUnit;
  attributes: ProductAttribute[];
  /** Gramos de una unidad para el envio por peso; null = no se sabe (borra el guardado). */
  weightGrams: number | null;
  /** Como se usa (para el agente). Vacio lo quita. */
  usageInstructions?: string;
  /** La ficha tecnica (para el agente). Vacio la quita. */
  technicalSheet?: string;
  /** Solo si se decide algo sobre la promocion; sin el, KEEP. */
  promotionAction?: AccionDePromocion;
  /** Solo con SET. */
  promotion?: PromotionInput | null;
  /** El costo de una unidad, en centavos; null = no se sabe. Solo cuenta con unitCostProvided. */
  unitCostCents?: number | null;
  /** Si el formulario dice el costo. Sin esto el backend no lo toca. */
  unitCostProvided?: boolean;
  /**
   * El stock que tenia el formulario al abrirse. Si no cambio, el backend no
   * escribe el stock y no pisa una venta que entro mientras tanto.
   */
  previousStockQuantity?: number | null;
  /**
   * Si el formulario manda el stock con que se abrio, aunque sea null (sin
   * control). Sin esto el backend mide el cambio contra el stock guardado.
   */
  previousStockProvided?: boolean;
}

/** Importacion CSV con revision (F6): que hace cada fila. */
export type ClaseDeFila = "LISTA" | "DECISION" | "RECHAZADA";

export type EstadoDeFila =
  | "CREADA"
  | "ACTUALIZADA"
  | "RECHAZADA_POR_USUARIO"
  | "REQUIERE_DECISION"
  | "REVISAR"
  | "CONFLICTO"
  | "ERROR";

/**
 * Una fila del CSV revisada (lo que haria) o confirmada (lo que hizo).
 * `current` y `proposed` van solo en las que piden decision: el producto
 * guardado y como queda con la fila, con los precios que calcula el servidor.
 */
export interface FilaDeImportacion {
  /** El numero de la fila en el archivo: la 2 es la primera de datos. */
  row: number;
  sku: string | null;
  kind: ClaseDeFila;
  status: EstadoDeFila;
  operation: "CREAR" | "ACTUALIZAR" | null;
  reason: "PROMOCION_VIGENTE" | "PROMOCION_INVALIDADA" | null;
  message: string | null;
  /** En CONFLICTO: el motivo del rechazo de la promocion. */
  code: string | null;
  /** Lo que se reviso del producto y su promocion: va de vuelta con la decision. */
  fingerprint: string | null;
  productId: string | null;
  title: string | null;
  itemGroupId: string | null;
  attributes: ProductAttribute[];
  priceCents: number | null;
  current: Product | null;
  proposed: Product | null;
}

export interface RevisionDeImportacion {
  /** El archivo revisado: confirmar exige el mismo. */
  revision: string;
  ready: number;
  pending: number;
  rejected: number;
  rows: FilaDeImportacion[];
}

export interface ConfirmacionDeImportacion {
  created: number;
  updated: number;
  rejectedByUser: number;
  needsDecision: number;
  needsReview: number;
  conflicts: number;
  errors: number;
  rows: FilaDeImportacion[];
  photoErrors: string[];
  /** Filas con fotos sin terminar de guardar o asociar por un error temporal (F9). */
  photosPending: number;
  /**
   * false si quedaron filas sin aplicar por un error temporal (code
   * ERROR_TEMPORAL) o fotos pendientes: confirmar otra vez con la misma llave
   * hace solo eso.
   */
  finished: boolean;
}

/** Lo que se decidio para una fila que pedia decision. */
export interface DecisionDeImportacion {
  row: number;
  productId: string;
  fingerprint: string;
  /** false: se rechaza el precio nuevo y la fila no escribe nada. */
  apply: boolean;
  promotionAction: AccionDePromocion;
  promotion?: PromotionInput | null;
}

/** El parte de una carga masiva: que entro, que se corrigio y que fallo. */
export interface ProductImport {
  creados: number;
  actualizados: number;
  errores: string[];
}

export interface BusinessIntegration {
  type: "GOOGLE_CALENDAR" | "MICROSOFT_CALENDAR" | "GOOGLE_DRIVE" | "GOOGLE_MEET";
  accountEmail: string | null;
  target: string | null;
  targetName: string | null;
  ready: boolean;
  connectedAt: string;
}

/** La tienda publica, tal como la ve alguien sin cuenta. */
export interface Storefront {
  slug: string;
  name: string;
  accentColor: string | null;
  logoUrl: string | null;
  /** Solo digitos, listo para wa.me. Null si el negocio no tiene WhatsApp. */
  whatsapp: string | null;
  theme: StorefrontTheme;
  products: StorefrontProduct[];
  /** Categorias distintas del catalogo, para filtrar. */
  categories?: string[];
  /** Solo si el negocio tiene el modulo de Sedes. */
  branches?: StorefrontBranch[];
  /** Solo si el negocio tiene horario. */
  hours?: StorefrontHours[];
  /** Pasarelas conectadas: vacio o ausente = solo se pide por WhatsApp. */
  payments?: StorefrontPayment[];
  /**
   * Sitio hecho con IA (sandbox e2b). Mientras no se publique en /t/<slug>,
   * es la URL a la que debe ir un cliente al "volver a la tienda".
   */
  siteUrl?: string | null;
  /**
   * La modalidad de la compra la decide el valor del carrito (programa
   * mayorista abierto): el carrito se cotiza cada vez que cambia.
   */
  wholesaleByAmount?: boolean;
}

export interface StorefrontProduct {
  /** Identifica la variante exacta: cada tamano o tono es un producto con su id. */
  id?: string;
  title: string;
  description: string | null;
  priceCents: number;
  salePriceCents: number | null;
  /**
   * Lo que cobra el pedido por una unidad, calculado por el servidor. Falta en
   * respuestas anteriores: entonces vale la oferta o la lista (precioDeLaTienda).
   */
  effectivePriceCents?: number;
  /** El grupo de variantes (tamanos, tonos); null si va solo. */
  itemGroupId?: string | null;
  currency: string;
  category: string | null;
  imageUrl: string | null;
  /**
   * False cuando no se puede comprar por existencias: stock 0, o sin existencias registradas en un negocio que lleva
   * inventario (Fase 3). Se sigue viendo, pero como agotado y sin poder agregarlo.
   */
  inStock?: boolean;
  /** KIT o COMBO si lo es (V307); null/ausente si es un producto normal. */
  kind?: "KIT" | "COMBO" | null;
  /** Lo que incluye una unidad del kit, en su orden: nombre y cantidad. */
  includes?: { title: string; quantity: number }[];
}

export interface StorefrontBranch {
  city: string | null;
  name: string;
  address: string | null;
  phone: string | null;
  mapUrl: string | null;
  delivers: boolean;
  deliveryUrl: string | null;
  main: boolean;
}

export interface StorefrontHours {
  /** 1 a 7, con 1 = lunes. */
  day: number;
  /** "HH:mm". */
  opens: string;
  /** "HH:mm". */
  closes: string;
}

export type StorefrontTemplate = "CATALOGO" | "VITRINA" | "LISTA";
export type StorefrontBackground = "CLARO" | "OSCURO";
export type StorefrontFont = "SISTEMA" | "SERIF" | "REDONDEADA";

/** Tema editable de la tienda publica. */
export interface StorefrontTheme {
  template: StorefrontTemplate;
  accentColor: string | null;
  background: StorefrontBackground;
  font: StorefrontFont;
  heroTitle: string | null;
  heroSubtitle: string | null;
  heroImageUrl: string | null;
  /** JSON del layout Puck. Null = tienda clasica por plantilla. */
  layout: string | null;
}

export interface StorefrontThemeInput {
  template: StorefrontTemplate;
  accentColor: string | null;
  background: StorefrontBackground;
  font: StorefrontFont;
  heroTitle: string | null;
  heroSubtitle: string | null;
}

/**
 * Una publicacion de Facebook o Instagram.
 *
 * No es un post nuestro: es lo que Meta cuenta de un post que ya existe en
 * la cuenta conectada. Sale aunque nadie haya comentado.
 */
export interface SocialPost {
  postRef: string;
  postTitle: string | null;
  provider: "INSTAGRAM" | "FACEBOOK" | string;
  total: number;
  pending: number;
  lastCommentAt: string | null;
  createdAt: string | null;
  mediaUrl: string | null;
  permalink: string | null;
  /** Los que Meta cuenta, aunque el hilo aun no este en mezzi. */
  commentsOnMeta?: number;
  /** Los que tienen algo que no se sabe si salio y nadie reviso todavia. */
  needsReview?: number;
  /**
   * false si alguien apago el agente en esta publicacion. true no promete que
   * conteste: eso tambien lo deciden los ajustes, el agente del canal y los
   * hashtags de exclusion.
   */
  agentEnabled?: boolean;
  /** Por que el agente no actuaria hoy en esta publicacion, o null si nada lo impide. */
  agentBlockCause?: PostAgentBlockCause | null;
  /** El hashtag que la excluye (con su #), si es esa la causa. */
  excludedHashtag?: string | null;
}

/**
 * Por que el agente no actua en una publicacion, de la que mas manda a la que
 * menos. Las cuatro primeras cierran comentarios para siempre; las de
 * verificacion solo hacen esperar.
 *
 * RED_DESACTIVADA: las respuestas automaticas de toda la red (Instagram o
 * Facebook) estan desactivadas en el negocio. ANTERIOR_A_LA_REACTIVACION solo
 * sale en un comentario concreto: se hizo antes de reactivarlas.
 */
export type PostAgentBlockCause =
  | "RED_DESACTIVADA"
  | "ANTERIOR_A_LA_REACTIVACION"
  | "AGENTE_DESACTIVADO"
  | "HASHTAG_EXCLUIDO"
  | "VERIFICACION_PENDIENTE"
  | "VERIFICACION_FALLIDA";

/**
 * Las respuestas automaticas a los comentarios en una red del negocio.
 *
 * Solo apagan: activas, los comentarios siguen sujetos a la respuesta
 * automatica configurada, al agente de la red y a cada publicacion.
 */
export interface RespuestasDeLaRed {
  provider: "INSTAGRAM" | "FACEBOOK";
  /** El interruptor de la red. */
  enabled: boolean;
  /** La ultima vez que se cambio; null si nunca. Activas, desde cuando contestan. */
  changedAt: string | null;
  /**
   * Si hoy algo contesta solo en esa red: activas y con la respuesta
   * automatica lista o un agente de esa red. Activas sin esto, los
   * comentarios quedan igual para una persona.
   */
  respondeSola: boolean;
  /** Al desactivarlas en esta peticion, cuantos comentarios pendientes quedaron cerrados. */
  cerrados: number;
  /**
   * El mensaje privado (DM) automatico que sale de un comentario en esta red
   * (V287), tal como esta guardado. Se conserva aunque la red este apagada.
   * Independiente del agente de mensajes privados.
   */
  dmEnabled: boolean;
  /** Si hoy sale ese DM al comentar: algo contesta solo en la red y el DM esta encendido. */
  enviaDm: boolean;
}

/** Un hashtag de exclusion del negocio. */
export interface ExcludedHashtag {
  /** Con su #, como lo escribio el negocio. */
  hashtag: string;
  /** Con lo que se compara: sin #, en minusculas y sin tildes. */
  key: string;
  createdAt: string | null;
}

export interface ExcludedHashtags {
  hashtags: ExcludedHashtag[];
  /** Cuantos se permiten por negocio. */
  max: number;
  /** Comentarios con algo pendiente que se cerraron por los nuevos. */
  closed: number;
}

/**
 * El agente en una publicacion: el interruptor y lo que de verdad pasa.
 *
 * Sin nada guardado viene activo. La red sale de la publicacion (sus
 * comentarios, lo guardado o Meta), no del primer comentario: se puede apagar
 * antes de que nadie comente.
 */
export interface PostAgent {
  postRef: string;
  provider: "INSTAGRAM" | "FACEBOOK" | string;
  channelId: string | null;
  /** Lo que dice el interruptor. */
  enabled: boolean;
  /** Por que el agente no actua en esta publicacion, o null si la publicacion lo deja. */
  reason: string | null;
  changedAt: string | null;
  /** La causa de reason, o null si nada lo impide. */
  blockCause?: PostAgentBlockCause | null;
  /** El hashtag que la excluye (con su #), si es esa la causa. */
  excludedHashtag?: string | null;
  /** La ultima vez que se leyeron bien sus hashtags en Meta. */
  verifiedAt?: string | null;
}

/**
 * Que le deja hacer Meta a un canal, hoy.
 *
 * Sirve para responder la unica pregunta que no se puede contestar desde
 * dentro: si una publicacion llega sin foto y sin texto, ¿es que no los tiene,
 * o es que Meta no nos los da? La API contesta 200 y omite lo que no puede dar.
 */
export interface SocialDiagnostico {
  canal: string;
  cuenta: string | null;
  permisos: string[];
  prueba: string;
}

/** El parte de traer lo que ya existia en Meta. */
export interface SocialImport {
  publicaciones: number;
  comentarios: number;
  errores: string[];
}

/**
 * El servidor de modelos propio de un negocio.
 *
 * La llave NUNCA viaja entera hasta aqui: solo sus ultimos caracteres, para
 * reconocerla. Quien la ve en pantalla la copia, y una llave copiada acaba en
 * un chat.
 */
export interface ModeloDeIa {
  baseUrl: string;
  modelo: string;
  activo: boolean;
  pistaDeLaLlave: string;
}

/**
 * El cupo de IA de un negocio este mes. Montos en dolares.
 *
 * `conTope` en false es "no hay barra": el plan no tiene cupo, o el negocio usa
 * su propia llave y la factura le llega a el.
 */
export interface CupoIa {
  conTope: boolean;
  llavePropia: boolean;
  /** Lo que trae el plan al mes; null si no tiene tope. */
  cupoMensualUsd: number | null;
  gastadoUsd: number;
  /** Lo que queda de recargas. Negativo: se gasto de mas y la proxima recarga lo cubre. */
  saldoRecargasUsd: number;
  /** Todo lo que habia para este mes: el cupo y las recargas. */
  disponibleUsd: number;
  restanteUsd: number | null;
  porcentaje: number;
  cerca: boolean;
  agotado: boolean;
}

/** Lo gastado en IA este mes y como va el cupo. */
export interface ConsumoIa {
  /** "2026-09" */
  mes: string;
  /** Lo hecho con la llave de la plataforma. */
  usd: number;
  /** Lo hecho con la llave del negocio: se muestra, no se descuenta. */
  usdLlavePropia: number;
  porTipo: Record<string, number>;
  llamadas: number;
  cupo: CupoIa;
}

export interface RecargaIa {
  id: string;
  usd: number;
  nota: string | null;
  creadoPor: string | null;
  creadoEn: string;
}

/** @param milisegundos cuanto tardo. Un modelo que tarda 30s "funciona" y no sirve. */
export interface PruebaDeModelo {
  funciona: boolean;
  respuesta: string | null;
  error: string | null;
  milisegundos: number;
}

/** Un dia de la semana con su horario. */
export interface DiaDeHorario {
  dia: "MONDAY" | "TUESDAY" | "WEDNESDAY" | "THURSDAY" | "FRIDAY" | "SATURDAY" | "SUNDAY";
  abre: string;
  cierra: string;
}

export interface BloqueoDeFecha {
  fecha: string;
  /** CLOSED: cerrado del todo. NO_BOOKINGS: abierto pero sin reservas. */
  tipo: "CLOSED" | "NO_BOOKINGS";
  motivo: string | null;
}

/**
 * @param sinConfigurar viene del backend y no se deduce de una lista vacia:
 *                      "sin configurar" y "cerrado toda la semana" se ven
 *                      igual y significan lo contrario.
 */
export interface HorarioDelNegocio {
  semana: DiaDeHorario[];
  bloqueos: BloqueoDeFecha[];
  sinConfigurar: boolean;
}

/** Limites propios de reserva. null = sin limite (rigen 6 meses y 100 personas). */
export interface ReglasDeReserva {
  /**
   * "HH:MM": hasta esa hora se PIDE una reserva para el mismo dia (a cualquier
   * hora del horario). Despues, esa noche es por orden de llegada. Vale para
   * los dias sin una propia.
   */
  lastBookingTime: string | null;
  maxDaysAhead: number | null;
  maxPartySize: number | null;
  /** La hora limite de cada dia que tenga la suya: { FRIDAY: "20:00" }. */
  sameDayLimits?: Partial<Record<DiaDeLaSemana, string>>;
}

export type DiaDeLaSemana =
  | "MONDAY" | "TUESDAY" | "WEDNESDAY" | "THURSDAY" | "FRIDAY" | "SATURDAY" | "SUNDAY";

export interface SocialComment {
  id: string;
  provider: string;
  authorName: string | null;
  text: string;
  fromBusiness: boolean;
  pending: boolean;
  reply: string | null;
  createdAt: string;
  answeredAt: string | null;
  /** Lo que se le escribio por privado, si se hizo. */
  privateReply: string | null;
  privateReplyAt: string | null;
  /** Meta solo acepta un mensaje privado por comentario, y nunca al propio. */
  canWritePrivately: boolean;
  /**
   * Lo que decidio la respuesta automatica: RESPONDIDO, OMITIDO, REVISION,
   * FALLIDO, EN_CURSO o INCIERTO (algo se mando y no se sabe si salio). Null si
   * no lo miro (apagada, o no era de Instagram).
   */
  autoStatus: string | null;
  autoIntent: string | null;
  autoReason: string | null;
  autoKeyword: string | null;
  autoError: string | null;
  /** Quien mando el DM anotado: la automatica o una persona. Null si no se sabe. */
  privateReplyBy?: "AUTO" | "MANUAL" | null;
  /** El DM de la automatica: RESERVADO, ENVIANDO, ENVIADO, RECHAZADO o INCIERTO. */
  dmStatus?: string | null;
  /** La respuesta publica de la automatica, aparte del DM. */
  publicStatus?: string | null;
  /** Lo que mando una persona: ENVIADO, o INCIERTO si Meta no lo confirmo. */
  manualDmStatus?: string | null;
  manualPublicStatus?: string | null;
  /** Hay algo que no se sabe si salio y nadie lo miro en Instagram todavia. */
  needsReview?: boolean;
  reviewedAt?: string | null;
  /** Escribir por privado desde aqui pide confirmar antes (hay un DM sin confirmar). */
  dmNeedsConfirmation?: boolean;
  /** Contestar en publico desde aqui pide confirmar antes. */
  replyNeedsConfirmation?: boolean;
}

/**
 * La respuesta automatica a los comentarios de Instagram.
 *
 * @param lista encendida Y con numero: solo entonces contesta.
 * @param enlaceDeEjemplo el enlace tal como saldria hoy con la clave por defecto.
 */
/**
 * @param dmText       lo que escribio el negocio. Null = el de siempre.
 * @param dmDeEjemplo  lo que le llegaria hoy a una persona, ya con los atajos
 *                     resueltos. Es lo que hay que ensenar, no la plantilla.
 */
export interface InstagramAutoReplySettings {
  enabled: boolean;
  whatsappNumber: string | null;
  lista: boolean;
  keywordPorDefecto: string;
  enlaceDeEjemplo: string | null;
  variantesPublicas: string[];
  dmText: string | null;
  publicReply: string | null;
  dmDeEjemplo: string | null;
  maxDm: number;
  maxPublica: number;
  /** Como tiene que contestar el bot. Null = modo plantilla. */
  tone: string | null;
  escribeConModelo: boolean;
  maxTono: number;
}

export interface InstagramAutoReplyInput {
  enabled: boolean;
  whatsappNumber: string | null;
  dmText: string | null;
  publicReply: string | null;
  tone: string | null;
}

/**
 * La tienda online del negocio, conectada a mezzi.
 *
 * Nunca trae las credenciales: solo si hay tienda, su dominio y si la ultima
 * llamada fue bien. Un secreto que viaja al navegador acaba en una captura de
 * pantalla o en la consola de alguien.
 */
export interface TiendaConectada {
  conectada: boolean;
  provider: string | null;
  dominio: string | null;
  connectedAt: string | null;
  checkedAt: string | null;
  /** Lo que dijo la tienda la ultima vez, si fue mal. */
  error: string | null;
  /** El Catalog ID de Meta Commerce Manager, si el dueno ya lo pego. Solo de referencia. */
  metaCatalogId: string | null;
}

/** Lo que trajo sincronizar el catalogo de la tienda externa al catalogo propio. */
export interface SincronizacionDeTienda {
  creados: number;
  actualizados: number;
  fotosNuevas: number;
  /** Por que fallo cada producto que no se pudo importar, con su SKU. */
  errores: string[];
}

/** Los atajos que se pueden escribir dentro de los textos. */
export const ATAJOS_DE_LA_RESPUESTA = ["{whatsapp}", "{palabra}", "{nombre}"] as const;

/** @param efectiva la que va en el enlace: la configurada, o INFO. */
export interface PostKeyword {
  keyword: string | null;
  efectiva: string;
  /** De que producto habla la publicacion, si alguien lo dijo a mano. */
  productId?: string | null;
}

/**
 * Cuando una conversacion tiene que verla una persona.
 *
 * El umbral va en PESOS, no centavos: es un numero que el dueno escribe a
 * mano y que solo se compara. Ojo al mezclarlo con los precios del catalogo,
 * que si son centavos porque ahi se cobra.
 */
export interface EscalationSettings {
  enabled: boolean;
  amountThreshold: number | null;
  keywords: string;
  palabras: string[];
}

export interface EscalationInput {
  enabled: boolean;
  amountThreshold: number | null;
  keywords: string;
}

/** El resultado de probar una frase contra las reglas, sin guardar nada. */
export interface EscalationTest {
  saltaria: boolean;
  montoDetectado: number | null;
  porMonto: boolean;
  palabra: string | null;
}

export interface DataConsentInput {
  enabled: boolean;
  requestMessage: string | null;
  acceptedMessage: string | null;
  declinedMessage: string | null;
  policyUrl: string | null;
}

/**
 * Lo que la pantalla necesita para abrir el dialogo de Meta.
 *
 * El id de la app y el de configuracion viajan al navegador porque es donde se
 * usan: el dialogo se abre desde ahi. No son secretos. El secreto de la app
 * nunca sale del servidor.
 */
/** Lo que queda tras conectar una cuenta con el Embedded Signup. */
/**
 * Un numero de WhatsApp autorizado a hablar con el asistente interno.
 *
 * El telefono vuelve del servidor ya legible ("+573001234567"); en la base se
 * guarda solo con digitos para que la comparacion con lo que entrega Meta sea
 * exacta.
 */
export interface AssistantChannel {
  id: string;
  revision?: number;
  phone: string;
  label: string | null;
  /** Si el asistente le contesta hoy. Apagado no es quitado: el numero sigue. */
  enabled: boolean;
}

/**
 * El resumen diario del asistente por WhatsApp, como lo ensena
 * /ajustes/asistente: si esta encendido, a que hora y a que numeros.
 *
 * Los numeros que se pueden elegir vienen aqui mismo y no de la lista de
 * numeros autorizados: esa pide otro permiso, y quien configura esto tiene que
 * poder verlos.
 */
export interface DailySummarySettings {
  enabled: boolean;
  /** "HH:mm", hora de reloj en la zona de `timeZone`. */
  sendAt: string;
  /** La que tiene un negocio que nunca la cambio: "18:00". */
  defaultSendAt: string;
  /** La zona en la que se lee la hora, p. ej. "America/Bogota". */
  timeZone: string;
  /** Los elegidos, siempre de entre `eligibleChannels`. */
  selectedAssistantChannelIds: string[];
  /**
   * Los elegidos a los que se les pregunta con la plantilla del negocio fuera
   * de la ventana de 24 horas, en el mismo orden.
   */
  templateAssistantChannelIds: string[];
  /** Los numeros del asistente de este negocio que hoy se pueden elegir: autorizados y activos. */
  eligibleChannels: DailySummaryChannel[];
  /** Elegidos cuyo numero esta suspendido: no salen en la lista y se conservan, con su casilla. */
  suspendedRecipients: number;
  /** La plantilla del negocio para preguntar fuera de la ventana, o null si no eligio ninguna. */
  outOfWindowTemplate: DailySummaryOutOfWindowTemplate | null;
  /** La cuenta de WhatsApp Business que el negocio tiene conectada en Meta, o null. */
  whatsappBusinessAccountId: string | null;
}

/** Un numero que se puede elegir como destinatario del resumen diario. */
export interface DailySummaryChannel {
  id: string;
  phone: string;
  label: string | null;
}

/**
 * La plantilla que eligio el negocio, de SU cuenta de WhatsApp Business. Si
 * sigue aprobada y lo que dice salen de Meta, en la lista de plantillas.
 */
export interface DailySummaryOutOfWindowTemplate {
  name: string;
  language: string;
  /** La cuenta de WhatsApp Business donde se eligio. */
  wabaId: string;
  /** Si es la cuenta que el negocio tiene conectada ahora. Si no, no se manda. */
  fromConnectedAccount: boolean;
}

/**
 * Que informacion puede usar el resumen diario, como lo ensena
 * /ajustes/asistente.
 *
 * El catalogo lo manda el backend entero, diciendo cual puede usar este
 * negocio segun sus modulos: la pantalla no decide que fuentes existen ni
 * cuales aplican, solo pinta las disponibles.
 */
export interface DailySummarySources {
  /** El catalogo entero, en su orden, tambien las que este negocio no tiene. */
  sources: DailySummarySourceOption[];
  /** Las elegidas que hoy puede usar, por clave. Nunca una no disponible. */
  selectedSources: string[];
}

/** Una fuente de informacion del resumen diario. */
export interface DailySummarySourceOption {
  /** La clave estable ("AGENDA"): es lo que viaja al guardar. */
  key: string;
  name: string;
  description: string;
  /** Si este negocio la puede usar hoy. No quiere decir que este elegida. */
  available: boolean;
  /** El modulo del que depende ("PQRS"), o null si es del nucleo. */
  requiredModule: string | null;
}

/**
 * En que orden usa el resumen diario sus fuentes, como lo ensena
 * /ajustes/asistente.
 *
 * El orden del catalogo no es la prioridad de nadie: este lo pone cada
 * negocio sobre sus fuentes elegidas. Solo trae las elegidas que el negocio
 * puede usar hoy, ya en orden.
 */
export interface DailySummarySourceOrder {
  orderedSources: DailySummaryOrderedSource[];
}

/**
 * Que paso con un resumen diario, como lo ensena /ajustes/asistente.
 *
 * Lo manda el backend tal cual lo anoto el envio: la pantalla no decide si
 * fallo ni por que, solo lo cuenta.
 */
export interface DailySummaryExecution {
  /** El dia del resumen, "yyyy-MM-dd", en la zona del negocio. */
  executionDate: string;
  /**
   * WAITING_CONFIRMATION: a quien llevaba mas de 24 horas sin escribirle al
   * asistente se le pregunto por WhatsApp si lo quiere, y falta su respuesta.
   */
  status: "PENDING" | "GENERATED" | "SENT" | "FAILED" | "SKIPPED" | "WAITING_CONFIRMATION";
  attempts: number;
  /** Cuantos intentos tiene un dia; si fallo con intentos de sobra, se reintenta solo ese dia. */
  maxAttempts: number;
  recipientsTotal: number;
  recipientsSent: number;
  /** El ultimo error, o el motivo de no enviarlo. Legible. */
  lastError: string | null;
  generatedAt: string | null;
  /** Cuando lo recibieron todos; null si todavia no. */
  sentAt: string | null;
  updatedAt: string;
  /**
   * A cuantos WhatsApp les acepto la pregunta y despues Meta no se la entrego:
   * nunca la vieron. No es "no contesto". Mientras dura el dia se les vuelve a
   * preguntar si escriben. Opcional: un backend anterior no lo manda.
   */
  questionsUndelivered?: number;
}

/** La ultima ejecucion del resumen diario del negocio, o null si nunca hubo. */
export interface DailySummaryLastExecution {
  lastExecution: DailySummaryExecution | null;
}

/** Una fuente del resumen diario en su lugar. */
export interface DailySummaryOrderedSource {
  /** La clave estable ("PQRS"): es lo que viaja al guardar. */
  key: string;
  name: string;
  /** Su lugar, desde 1: la 1 es la de mayor prioridad. */
  priority: number;
}

/**
 * Una herramienta del asistente interno, como la ensena /ajustes/asistente.
 *
 * La lista la manda el backend y no se escribe aqui: quien decide que
 * herramientas existen es quien las ejecuta. Lo que llega es solo lo que este
 * negocio puede tener -un negocio sin tienda no recibe la de la tienda-, asi
 * que la pantalla pinta lo que venga sin filtrar nada por su cuenta.
 */
export interface AssistantTool {
  /** El nombre tecnico. Es lo que viaja al cambiarla; la pantalla no inventa claves. */
  key: string;
  label: string;
  /** Una linea para el dueno. Vacia si esa herramienta todavia no tiene copia. */
  description: string;
  enabled: boolean;
  /** Si es de las que abren algo del negocio: el correo, los chats, las notas. */
  soloDelEquipo: boolean;
}

/**
 * Una herramienta como la ve la ficha del negocio en el panel de plataforma.
 *
 * Es la mitad de arriba de la jerarquia: aqui se decide que herramientas PUEDE
 * llegar a tener el asistente de ese negocio, y el dueno elige despues cuales
 * quiere de entre esas desde /ajustes/asistente. Una que no este permitida no
 * le sale al dueno ni le llega al asistente, aunque el la tuviera encendida.
 *
 * Lleva las DOS decisiones y no solo la de la plataforma: retirar una que el
 * dueno tenia apagada no le cambia nada hoy, y retirar una que tenia encendida
 * se la quita. Sin `enabled` esa diferencia no se ve, y es la que decide si
 * hay que avisar al cliente antes de guardar.
 */
export interface PlatformAssistantTool extends AssistantTool {
  /** Si la plataforma se la vende a este negocio. */
  allowed: boolean;
}


// ---------------------------------------------------------------------------
// Catalogo de herramientas de los agentes de CLIENTES (/superadmin/herramientas)
//
// Distinto de las de arriba, que son del asistente del EQUIPO: aqui la
// plataforma decide que herramientas existen para los agentes que atienden
// clientes y como se clasifican. En esta fase no cambia lo que recibe ningun
// agente. Lo que hay lo dice el backend (el registro de herramientas y la
// V248/V249); el frontend no tiene una lista propia.
// ---------------------------------------------------------------------------

/** Una herramienta nueva sin decidir esta SIN_PUBLICAR; lo publicado no vuelve ahi, se retira. */
export type AgentToolStatus = "SIN_PUBLICAR" | "PUBLICADA" | "RETIRADA";

/** Como le llega a cada agente: a mano, o sola por la configuracion del agente (anotar_dato, enviar_documento). */
export type AgentToolAssignmentMode = "MANUAL" | "POR_CONFIGURACION_DEL_AGENTE";

/** Lo que la pantalla avisa de una herramienta. No impide nada. */
export type AgentToolWarning =
  | "SIN_DECIDIR"
  | "HUERFANA"
  | "DEL_EQUIPO_EN_EL_CATALOGO"
  | "SIN_CATEGORIA"
  | "FUERA_DE_LA_CATEGORIA_DE_SU_MODULO";

/** Una categoria del catalogo: clasificacion visual, no requisito tecnico. */
export interface AgentToolCategory {
  key: string;
  label: string;
  position: number;
  /** El modulo con el que se corresponde, si lo hay. Solo es una pista. */
  productModule: ProductModule | null;
  /** OTROS: la del sistema, donde se ensena lo que no tiene categoria. */
  system: boolean;
}

/** Una herramienta como la ve el catalogo: lo que dice el codigo y lo que decidio la plataforma. */
export interface AgentToolCatalogItem {
  /** El nombre tecnico: su identidad, unica aunque este en varias categorias. */
  key: string;
  label: string;
  /** Una linea para personas (no la descripcion que lee el modelo). */
  description: string;
  /** null en las del equipo: no forman parte del catalogo de clientes. */
  status: AgentToolStatus | null;
  categories: string[];
  requiredModules: ProductModule[];
  /** null en una huerfana: su clase ya no esta para declararlo. */
  assignmentMode: AgentToolAssignmentMode | null;
  teamOnly: boolean;
  inCode: boolean;
  registered: boolean;
  /** Si se le puede cambiar el estado y las categorias: existe y no es del equipo. */
  publishable: boolean;
  /**
   * Obligatoria para los agentes de clientes (pasar_a_una_persona): no se puede
   * retirar del catalogo ni deshabilitar en un negocio. Lo hace cumplir el backend.
   */
  mandatory: boolean;
  warnings: AgentToolWarning[];
}

export interface AgentToolHistoryEntry {
  occurredAt: string;
  action: string;
  actorName: string | null;
  actorEmail: string | null;
  summary: string | null;
}

/** Una herramienta con sus ultimos cambios en el catalogo, del mas nuevo al mas viejo. */
export interface AgentToolDetail {
  tool: AgentToolCatalogItem;
  history: AgentToolHistoryEntry[];
}

/** Lo que se guarda: el estado y las categorias enteras (vacia es "ninguna"). */
export interface AgentToolCatalogInput {
  status: AgentToolStatus;
  categories: string[];
}

// ---------------------------------------------------------------------------
// Herramientas de los agentes por negocio (gobierno de herramientas, fase 3)
//
// Que herramientas del catalogo tiene disponibles cada negocio, decidido solo
// por la plataforma desde la ficha del negocio. En esta fase NO cambia lo que
// recibe ningun agente: los agentes siguen con su reparto de siempre hasta que
// se active el gobierno nuevo.
// ---------------------------------------------------------------------------

/** LEGADO: como hoy (sin fila). GOBERNADO: los negocios nuevos. SOMBRA todavia no se usa. */
export type AgentGovernanceMode = "LEGADO" | "SOMBRA" | "GOBERNADO";

/** HEREDADA: la trajo la herencia historica. PLATAFORMA: la decidio un superadministrador. */
export type AgentToolOrigin = "HEREDADA" | "PLATAFORMA";

/** NO_APLICA en los negocios nuevos (GOBERNADO): no heredan. */
export type AgentToolInheritanceStatus = "NO_APLICA" | "PENDIENTE" | "PARCIAL" | "COMPLETA";

/** Lo que la ficha avisa de una herramienta en este negocio. No impide nada. */
export type BusinessAgentToolWarning =
  | "HEREDADA_SIN_MODULO"
  | "HABILITADA_SIN_MODULO"
  | "RETIRADA_DEL_CATALOGO"
  | "SIN_CLASE";

/** Por que la herencia deja fuera una de las historicas. */
export type AgentToolOmissionReason = "NO_ESTA_EN_EL_CODIGO" | "DEL_EQUIPO" | "RETIRADA" | "SIN_PUBLICAR";

/** Una herramienta del catalogo y su estado en este negocio. */
export interface BusinessAgentTool {
  key: string;
  label: string;
  description: string;
  categories: string[];
  requiredModules: ProductModule[];
  /** Los requeridos que el negocio no tiene activos (vacia si tiene alguno de ellos). */
  missingModules: ProductModule[];
  assignmentMode: AgentToolAssignmentMode | null;
  mandatory: boolean;
  catalogStatus: AgentToolStatus | null;
  inCode: boolean;
  /** Si tiene fila en el negocio. Sin fila no esta habilitada (salvo una obligatoria). */
  configured: boolean;
  enabled: boolean;
  /** null sin fila. */
  origin: AgentToolOrigin | null;
  /** Si hoy se cumplen sus condiciones en el negocio; null si dependen del agente o no se pudo saber. */
  conditionsToday: boolean | null;
  /** Si el superadministrador puede cambiarla aqui: publicada y no obligatoria. */
  editable: boolean;
  warnings: BusinessAgentToolWarning[];
  /** Lo que la pantalla dice de ella: habilitada, deshabilitada por el superadmin, pendiente... */
  status: BusinessAgentToolState;
}

export interface AgentToolInheritanceState {
  status: AgentToolInheritanceStatus;
  /** La version de la foto historica (H1-2026-11-09). */
  version: string;
  /** Las claves que la herencia todavia incorporaria. */
  pending: string[];
}

export interface BusinessAgentToolsSummary {
  enabled: number;
  disabled: number;
  notConfigured: number;
  inherited: number;
  inheritedToReview: number;
  mandatory: number;
}

export interface BusinessAgentTools {
  businessId: string;
  businessName: string;
  activeModules: ProductModule[];
  mode: AgentGovernanceMode;
  /** false: no tiene fila y el modo es el de por defecto (LEGADO). */
  modeExplicit: boolean;
  inheritance: AgentToolInheritanceState;
  /** Si se puede guardar: un negocio de antes necesita su herencia primero. */
  editable: boolean;
  /** Hay que devolverla al guardar: si cambio despues, 409 y no se guarda nada. */
  version: string;
  tools: BusinessAgentTool[];
  summary: BusinessAgentToolsSummary;
  /** Las que no se ensenan: el negocio no tiene ninguno de sus modulos. */
  hiddenForInactiveModules: number;
  /** De esas, las habilitadas: al guardar se devuelven tal cual (el PUT es la lista entera). */
  hiddenEnabled: string[];
}

/** Las claves que quedan habilitadas, todas (la obligatoria incluida). */
export interface BusinessAgentToolsInput {
  version: string;
  tools: string[];
}

export interface AgentToolOmission {
  key: string;
  reason: AgentToolOmissionReason;
}

/** Lo que haria la herencia ahora mismo, sin escribir nada. */
export interface AgentToolInheritancePlan {
  version: string;
  applicable: boolean;
  toAdd: string[];
  alreadyPresent: string[];
  omitted: AgentToolOmission[];
}

export interface AgentToolInheritanceResult {
  version: string;
  added: string[];
  alreadyPresent: string[];
  omitted: AgentToolOmission[];
  status: AgentToolInheritanceState;
}

// ---------------------------------------------------------------------------
// Herramientas de cada agente (gobierno de herramientas, fase 4)
//
// Que herramientas manuales tiene asignadas cada agente de clientes. Las ve y
// cambia el negocio en /agentes (con sus permisos) y la plataforma en la ficha
// del negocio. En esta fase NO cambia lo que recibe ningun agente.
// ---------------------------------------------------------------------------

/** HEREDADA: la tenia antes del gobierno. ASIGNADA: la eligio alguien. */
export type AgentToolAssignmentOrigin = "HEREDADA" | "ASIGNADA";

/** En que punto esta un agente respecto de su herencia. PENDIENTE e INCOMPLETA no se editan. */
export type AgentInheritanceStatus = "PENDIENTE" | "INCOMPLETA" | "COMPLETA" | "NUEVO" | "NO_APLICA";

/** Por que una herramienta no se puede agregar ahora a un agente. */
export type AgentToolRestriction =
  | "OBLIGATORIA"
  | "DERIVADA"
  | "SIN_CLASE"
  | "NO_PUBLICADA"
  | "SIN_DISPONIBILIDAD_EN_EL_NEGOCIO"
  | "DESHABILITADA_EN_EL_NEGOCIO"
  | "SIN_MODULO"
  | "HERENCIA_DEL_AGENTE_PENDIENTE"
  | "DISPONIBILIDAD_PENDIENTE_DE_HERENCIA";

/** El estado de una herramienta en un agente: uno solo, lo decide el backend. */
export type AgentToolState =
  | "OBLIGATORIA"
  | "DERIVADA"
  | "ASIGNADA"
  | "HEREDADA"
  | "EXCEPCION_DE_MODULO"
  | "DISPONIBLE"
  | "DESHABILITADA_POR_EL_SUPERADMIN"
  | "NO_HABILITADA_EN_EL_NEGOCIO"
  | "PENDIENTE_DE_HERENCIA"
  | "RETIRADA_DEL_CATALOGO";

/** El estado de una herramienta en el negocio: uno solo, lo decide el backend. */
export type BusinessAgentToolState =
  | "OBLIGATORIA"
  | "HABILITADA"
  | "DESHABILITADA_POR_EL_SUPERADMIN"
  | "NO_HABILITADA"
  | "PENDIENTE_DE_HERENCIA"
  | "RETIRADA_DEL_CATALOGO";

export interface AgentToolItem {
  key: string;
  label: string;
  description: string;
  categories: string[];
  requiredModules: ProductModule[];
  missingModules: ProductModule[];
  assignmentMode: AgentToolAssignmentMode | null;
  mandatory: boolean;
  /** Sale de la configuracion del agente: se ensena, no se elige. */
  derived: boolean;
  catalogStatus: AgentToolStatus | null;
  inCode: boolean;
  business: { configured: boolean; enabled: boolean; origin: AgentToolOrigin | null };
  assigned: boolean;
  origin: AgentToolAssignmentOrigin | null;
  reviewedAt: string | null;
  selectable: boolean;
  removable: boolean;
  reviewable: boolean;
  restrictions: AgentToolRestriction[];
  /** En una derivada, si la configuracion del agente la activa hoy. */
  activeByConfiguration: boolean | null;
  /** Lo que la pantalla dice de ella (pendiente, disponible, asignada, deshabilitada...). */
  status: AgentToolState;
  conditionsToday: boolean | null;
}

export interface AgentToolCategoryRef {
  key: string;
  label: string;
  position: number;
  system: boolean;
}

export interface AgentTools {
  businessId: string;
  /** null en la vista de un agente nuevo. */
  agentId: string | null;
  agentName: string | null;
  inheritance: AgentInheritanceStatus;
  inheritanceVersion: string | null;
  businessInheritance: AgentToolInheritanceState;
  editable: boolean;
  /** Hay que devolverla al cambiar. */
  version: string;
  tools: AgentToolItem[];
  summary: {
    assigned: number;
    inherited: number;
    inheritedToReview: number;
    assignedManually: number;
    mandatory: number;
    derived: number;
  };
  categories: AgentToolCategoryRef[];
  /** El modo del negocio (fase 5): solo en GOBERNADO estas asignaciones deciden lo que recibe el agente. */
  governanceMode: AgentGovernanceMode;
  /** Las que no se ensenan: el negocio no tiene ninguno de sus modulos. */
  hiddenForInactiveModules: number;
}

/** Solo las diferencias: lo que no se nombra queda como estaba. */
export interface AgentToolsChange {
  version: string;
  agregar: string[];
  quitar: string[];
  marcarRevisadas: string[];
}

export type AgentInheritanceBlockReason =
  | "NO_ESTA_EN_EL_CODIGO"
  | "DEL_EQUIPO"
  | "NO_ES_MANUAL"
  | "OBLIGATORIA"
  | "RETIRADA"
  | "SIN_PUBLICAR"
  | "SIN_FILA_EN_EL_NEGOCIO";

export interface AgentsInheritancePreview {
  businessId: string;
  version: string;
  /** Las 18 de la version. */
  tools: string[];
  businessInheritance: AgentToolInheritanceState;
  applicable: boolean;
  /** Si se puede ejecutar ahora. */
  ready: boolean;
  blocks: { key: string; reason: AgentInheritanceBlockReason }[];
  agents: { agentId: string; name: string; status: AgentInheritanceStatus; toAdd: string[]; alreadyHas: string[] }[];
  counts: {
    total: number;
    complete: number;
    pending: number;
    incomplete: number;
    newAgents: number;
    notApplicable: number;
    blocked: number;
  };
}

export type AgentInheritanceResultKind = "COMPLETADA" | "YA_ESTABA" | "NUEVO" | "NO_APLICA" | "NO_EXISTE" | "FALLO";

export interface AgentsInheritanceResult {
  businessId: string;
  version: string;
  agents: { agentId: string; name: string; result: AgentInheritanceResultKind; added: string[]; error: string | null }[];
  after: AgentsInheritancePreview;
}

/** Un agente visto por la plataforma: sin el manual, solo su largo. */
export interface PlatformAgentSummary {
  id: string;
  name: string;
  role: string | null;
  topics: string | null;
  channel: AgentChannel | null;
  enabled: boolean;
  autoReply: boolean;
  reception: boolean;
  tone: AgentTone | null;
  addressForm: string | null;
  salesMode: string | null;
  productPresentation: string | null;
  instructionsLength: number;
  createdAt: string | null;
  followUp: { reminder: string; farewell: string; customTexts: boolean } | null;
  dataFields: { key: string; label: string; required: boolean; enabled: boolean }[];
  documents: { used: number; exclusive: number; sendable: number };
  tools: {
    inheritance: AgentInheritanceStatus;
    assigned: number;
    inherited: number;
    inheritedToReview: number;
    assignedManually: number;
  };
}

export interface PlatformAgentDetail {
  agent: PlatformAgentSummary;
  tools: AgentTools;
}

// ---------------------------------------------------------------- gobierno de herramientas, fase 5

export type GovernanceRequirement =
  | "HERENCIA_DEL_NEGOCIO"
  | "HERENCIA_DE_LOS_AGENTES"
  | "AGENTES_SIN_MARCA"
  | "CONSISTENCIA"
  | "DIAS_EN_SOMBRA"
  | "MUESTRA_SUFICIENTE"
  | "SIN_DIFERENCIAS_TECNICAS"
  | "SIN_DIFERENCIAS_ADMINISTRATIVAS_PENDIENTES"
  | "TELEMETRIA_CONSISTENTE"
  | "OBLIGATORIA_PROTEGIDA";

/** Por que el gobierno no entrega una herramienta, por nivel. */
export type AgentToolExclusion =
  | "SIN_CLASE"
  | "NO_PUBLICADA"
  | "RETIRADA"
  | "SIN_DISPONIBILIDAD_EN_EL_NEGOCIO"
  | "DESHABILITADA_EN_EL_NEGOCIO"
  | "NO_ASIGNADA"
  | "SIN_MODULO"
  | "CONDICIONES_NO_CUMPLIDAS"
  | "ERROR_AL_EVALUAR"
  | "HERENCIA_DEL_AGENTE_PENDIENTE"
  | "FALLO_DE_LECTURA";

export type AgentToolModuleState = "NO_PIDE" | "ACTIVO" | "FALTA" | "HEREDADA_SIN_MODULO" | "EXCEPCION_APROBADA";
export type ShadowDifferenceKind = "FALTARIA_EN_GOBERNADO" | "SOBRARIA_EN_GOBERNADO";
export type ShadowDifferenceStatus = "PENDIENTE" | "ESPERADA" | "CORREGIDA";
export type GovernanceStep = "HERENCIA_DEL_NEGOCIO" | "HERENCIA_DE_LOS_AGENTES" | "PASAR_A_SOMBRA";
export type GovernanceBatchResultKind = "HECHO" | "YA_ESTABA" | "OMITIDO" | "FALLO";

export interface GovernanceAgentsCount {
  total: number;
  completos: number;
  nuevos: number;
  pendientes: number;
  incompletos: number;
  sinMarca: number;
}

export interface GovernanceSample {
  evaluaciones: number;
  elegibles: number;
  noElegibles: number;
  fallos: number;
  conDiferencias: number;
  ultima: string | null;
}

/** El modo de un negocio y lo que hace falta para cambiarlo (los nombres son los del dominio). */
export interface GovernancePreparation {
  businessId: string;
  negocio: string;
  modo: AgentGovernanceMode;
  conFila: boolean;
  sombraDesde: string | null;
  diasEnSombra: number;
  herenciaDelNegocio: AgentToolInheritanceStatus;
  agentes: GovernanceAgentsCount;
  inconsistencias: { agentId: string; agente: string; clave: string; motivo: AgentToolExclusion }[];
  muestra: GovernanceSample;
  minimoDeDias: number;
  minimoDeMuestra: number;
  diferenciasTecnicasPendientes: number;
  diferenciasDeDecisionPendientes: number;
  excepcionesPendientes: number;
  requisitos: { requisito: GovernanceRequirement; cumple: boolean; detalle: string }[];
  advertencias: { clave: string; detalle: string }[];
  transiciones: AgentGovernanceMode[];
  listoParaGobernado: boolean;
  /** Desde cuando cuenta la medicion: la entrada, la ultima correccion tecnica o el ultimo hueco (fase 6). */
  medicionDesde: string | null;
  /** Lo que hizo volver a empezar la medicion. */
  huecos: GovernanceGaps;
}

/** Turnos que no se pudieron comparar o no cuentan: la medicion vuelve a empezar despues del ultimo. */
export interface GovernanceGaps {
  /** Atenciones que le preguntaron al modelo sin su turno anotado (un proceso que se cayo, la sombra apagada). */
  sinComparar: number;
  /** Turnos en que lo gobernado no se pudo calcular. */
  fallos: number;
  /** Turnos de agentes sin la herencia completa. */
  noElegibles: number;
  ultimo: string | null;
}

export interface ShadowDifference {
  agentId: string;
  agente: string;
  clave: string;
  etiqueta: string;
  tipo: ShadowDifferenceKind;
  motivo: AgentToolExclusion | null;
  tecnica: boolean;
  primeraVez: string;
  ultimaVez: string;
  veces: number;
  estado: ShadowDifferenceStatus;
  reconocidaEn: string | null;
  reconocidaPor: string | null;
  /** Si hoy (LEGADO) el agente la recibe. */
  entregaLegado: boolean;
  /** Si la recibiria en GOBERNADO. */
  entregariaGobernado: boolean;
  /** Solo las administrativas se aceptan como esperadas; las tecnicas se corrigen. */
  reconocible: boolean;
  /** La causa con la que se reconocio: si cambia, el reconocimiento se invalida. */
  motivoReconocido: AgentToolExclusion | null;
  /** La justificacion de quien la reconocio. */
  nota: string | null;
}

export interface ShadowDifferenceKey {
  agentId: string;
  tool: string;
  kind: ShadowDifferenceKind;
}

export interface ModuleException {
  agentId: string;
  agente: string;
  clave: string;
  etiqueta: string;
  modulos: ProductModule[];
  estado: AgentToolModuleState;
  aprobada: boolean;
  aprobadaEn: string | null;
  aprobadaPor: string | null;
}

export interface GovernanceBusinessRow {
  businessId: string;
  nombre: string;
  modo: AgentGovernanceMode | null;
  conFila: boolean;
  herenciaDelNegocio: AgentToolInheritanceStatus | null;
  agentes: GovernanceAgentsCount | null;
  bloqueos: number;
  inconsistencias: number;
  diferenciasTecnicas: number;
  excepcionesPendientes: number;
  listoParaGobernado: boolean;
  siguiente: GovernanceStep | null;
  error: string | null;
}

export interface GovernanceOverview {
  negocios: GovernanceBusinessRow[];
  totales: {
    negocios: number;
    legado: number;
    sombra: number;
    gobernado: number;
    herenciaDelNegocioCompleta: number;
    agentes: number;
    agentesCompletos: number;
    agentesNuevos: number;
    agentesPendientes: number;
    agentesSinMarca: number;
    conInconsistencias: number;
    conDiferenciasTecnicas: number;
    conExcepcionesPendientes: number;
    paraHerenciaDelNegocio: number;
    paraHerenciaDeLosAgentes: number;
    paraSombra: number;
    listosParaGobernado: number;
    conError: number;
  };
  herramientasQueFaltan: { clave: string; motivo: AgentInheritanceBlockReason; negocios: number }[];
  maximoPorLote: number;
}

export interface GovernanceBatchResult {
  paso: GovernanceStep;
  negocios: {
    businessId: string;
    nombre: string;
    resultado: GovernanceBatchResultKind;
    detalle: string;
    agentes: { agentId: string; nombre: string; resultado: AgentInheritanceResultKind; incorporadas: string[]; error: string | null }[];
  }[];
}

/** Como se resuelven las herramientas de un agente, herramienta por herramienta. */
export interface AgentToolResolution {
  businessId: string;
  agentId: string;
  mode: AgentGovernanceMode;
  inheritance: AgentInheritanceStatus | null;
  eligible: boolean;
  legacy: string[];
  governed: string[];
  effective: string[];
  effectiveSource: "LEGADO" | "GOBERNADO" | "CERRADO";
  decisions: {
    key: string;
    label: string;
    categories: string[];
    provenance: "OBLIGATORIA" | "DERIVADA" | "HEREDADA" | "ASIGNADA" | "SIN_ASIGNAR";
    origin: "HEREDADA" | "ASIGNADA" | null;
    delivered: boolean;
    exclusion: AgentToolExclusion | null;
    module: AgentToolModuleState | null;
    conditions: boolean | null;
    inLegacy: boolean;
  }[];
  differences: { tool: string; kind: ShadowDifferenceKind; reason: AgentToolExclusion | null; technical: boolean }[];
  outOfReach: string[];
  error: string | null;
  at: string;
}

export type LearningStatus = "PENDING" | "APPROVED" | "DISCARDED";

/**
 * Algo que el negocio quiere que su agente sepa, todavia sin aprobar.
 *
 * Mientras esta PENDING no lo ve ningun agente. Al aprobarlo se crea una nota
 * del conocimiento y `documentId` apunta a ella: es lo que ata lo aprendido
 * con lo que el agente acabo usando.
 */
export interface Learning {
  id: string;
  conversationId: string | null;
  text: string;
  status: LearningStatus;
  documentId: string | null;
  createdAt: string;
  reviewedAt: string | null;
}

/**
 * Una llave de acceso programatico, tal como se puede ensenar.
 *
 * Nunca trae el secreto: solo se guarda su hash. `prefix` son los primeros
 * caracteres, que es lo unico con lo que se puede reconocer una llave despues
 * de crearla.
 */
export interface ApiKey {
  id: string;
  name: string;
  prefix: string;
  createdAt: string;
  lastUsedAt: string | null;
  revokedAt: string | null;
  active: boolean;
}

/** @property secret en claro. Es la unica vez que el servidor lo manda. */
export interface CreatedApiKey {
  key: ApiKey;
  secret: string;
}

/** Lo que la pantalla necesita para abrir el dialogo de las paginas. */
export interface SocialSetup {
  ready: boolean;
  appId: string | null;
  configId: string | null;
  apiVersion: string;
}

/** Una bandeja de Instagram o Messenger recien conectada. */
export interface SocialChannel {
  channelId: string;
  provider: "INSTAGRAM" | "FACEBOOK";
  accountRef: string;
  /** El nombre de la pagina: lo unico legible que devuelve Meta. */
  name: string | null;
}

export interface MetaConnected {
  channelId: string;
  phoneNumberId: string;
  /** El numero legible. Puede faltar: leerlo no es imprescindible. */
  displayNumber: string | null;
}

/** Un numero de WhatsApp de Meta, con lo que Graph enseña en el perfil. */
export interface WhatsAppNumber {
  channelId: string;
  /** El id de Meta. No es el telefono. */
  phoneNumberId: string;
  /** El telefono formateado, si Graph lo dio. */
  displayNumber: string | null;
  /** El nombre verificado de la empresa en WhatsApp. */
  verifiedName: string | null;
  /** La foto del perfil de WhatsApp Business. Falta si no tiene o el servidor es anterior. */
  profilePictureUrl?: string | null;
}

/**
 * Un numero de la cuenta de WhatsApp Business vinculada, este conectado o no.
 *
 * Es lo que se ensena para elegir cual conectar cuando la cuenta tiene varios:
 * cada uno con su id de Meta, que es la identidad del canal.
 */
export interface MetaNumberCandidate {
  /** El id de Meta. No es el telefono. */
  phoneNumberId: string;
  displayNumber: string | null;
  verifiedName: string | null;
  /** El canal de este negocio que ya es ese numero, o null si no esta conectado. */
  channelId: string | null;
}

export interface MetaSetup {
  /** false cuando faltan credenciales en el servidor: la pantalla lo explica. */
  ready: boolean;
  appId: string | null;
  configId: string | null;
  apiVersion: string;
  /** Si se permite onboardear numeros que ya estan en la app de WhatsApp Business. */
  coexistence: boolean;
}

// ---------- Registro de actividad (auditoria) ----------

export type AuditActorType = "USUARIO" | "AGENTE" | "SISTEMA";

export type AuditModule =
  | "EQUIPO"
  | "CONFIGURACION"
  | "CANALES"
  | "CONVERSACIONES"
  | "AGENTES"
  | "PQRS"
  | "VACANTES"
  | "AGENDA"
  | "RESERVAS"
  | "CATALOGO"
  | "FLOTA"
  | "SOPORTE";

/**
 * Un hecho de la bitacora, tal como lo manda el backend.
 *
 * Nada de esto es texto para el usuario: la accion, el modulo y el tipo de
 * actor son enums, y el resumen es "campo: antes -> despues". La frase en
 * espanol se arma en lib/audit.ts.
 */
export interface AuditEvent {
  id: string;
  action: string;
  module: AuditModule;
  actorType: AuditActorType;
  actorUserId: string | null;
  actorName: string | null;
  actorEmail: string | null;
  /** "soporte-mezzi", el nombre del proceso, o el id del agente. */
  actorRef: string | null;
  entityType: string;
  entityId: string;
  summary: string | null;
  ip: string | null;
  userAgent: string | null;
  occurredAt: string;
}

/** Quien aparece en la bitacora, para el desplegable de personas. */
export interface AuditActorOption {
  type: AuditActorType;
  userId: string | null;
  name: string | null;
  email: string | null;
  ref: string | null;
}

/** Que acciones existen y de que modulo son. Lo decide el backend. */
export interface AuditActionOption {
  action: string;
  module: AuditModule;
}

/**
 * Una pagina del registro.
 *
 * `actors` y `actions` solo vienen en la primera pagina: son los mismos
 * siempre y traerlos en cada una seria trabajo de mas por nada.
 */
export interface AuditPage {
  items: AuditEvent[];
  total: number;
  page: number;
  size: number;
  actors: AuditActorOption[];
  actions: AuditActionOption[];
}

// ---------------------------------------------------------------------------
// Registro de accesos (auth_events)
//
// Tipos aparte de los de auditoria a proposito: son dos bitacoras distintas,
// con dos tablas y dos endpoints. Reutilizar `AuditEvent` con campos opcionales
// habria hecho que el compilador dejara de avisar el dia que alguien pinte un
// evento de una en la pantalla de la otra.
// ---------------------------------------------------------------------------

/** Que paso. Es el enum `AuthAction` del backend. */
export type AuthAction =
  | "LOGIN_SUCCEEDED"
  | "LOGIN_FAILED"
  | "LOGOUT"
  | "PASSWORD_RESET_REQUESTED"
  | "PASSWORD_CHANGED"
  | "SECOND_FACTOR_ENABLED"
  | "SECOND_FACTOR_DISABLED"
  | "INVITATION_ACCEPTED"
  | "INVITATION_EXPIRED";

/**
 * Por que no entro. Solo viene en `LOGIN_FAILED`.
 *
 * Ninguno de los tres describe la contrasena: dicen que fallo la comprobacion,
 * no como.
 */
export type AuthFailureReason =
  | "UNKNOWN_EMAIL"
  | "WRONG_PASSWORD"
  | "WRONG_SECOND_FACTOR"
  | "ACCOUNT_DISABLED";

/**
 * Un acceso de plataforma: el que no es de ningun negocio.
 *
 * Es lo que devuelve `/api/platform/access-log`, y a la vez lo que las dos
 * bitacoras tienen en comun. No trae `userId` porque estas filas no tienen
 * cuenta detras -son intentos contra correos que no existen, o actividad del
 * super admin- y no trae nombre, solo correo: el hecho que se guarda es el
 * correo con el que alguien intento entrar.
 *
 * Que sea el tipo base y no un gemelo suyo es lo que deja que la misma tabla
 * pinte las dos pantallas sin campos opcionales que a veces vienen y a veces
 * no. La frase en espanol se arma en lib/access-log.ts.
 */
export interface PlatformAuthEvent {
  id: string;
  action: AuthAction;
  reason: AuthFailureReason | null;
  email: string;
  ip: string | null;
  userAgent: string | null;
  occurredAt: string;
}

/**
 * Un acceso del negocio, tal como lo manda el backend.
 *
 * Lo mismo mas `userId`: por la ruta del negocio si hay cuenta detras de casi
 * todas las filas, y es lo que alimenta el filtro de persona. No trae
 * `businessId` porque por esa ruta todas las filas son suyas.
 */
export interface AuthEvent extends PlatformAuthEvent {
  userId: string | null;
}

/** Quien aparece en el registro de accesos, para el desplegable de personas. */
export interface AuthActorOption {
  userId: string;
  email: string;
}

/**
 * Una pagina del registro de accesos.
 *
 * `actors` solo viene en la primera pagina: es la misma lista siempre. No hay
 * catalogo de acciones como en la auditoria — alli el backend manda a que
 * modulo pertenece cada una, y aqui no hay modulos que resolver.
 */
export interface AuthEventPage {
  items: AuthEvent[];
  total: number;
  page: number;
  size: number;
  actors: AuthActorOption[];
}

/**
 * Una pagina del registro de accesos de plataforma.
 *
 * Sin `actors`, y no por ahorrar: alli solo hay eventos sin cuenta detras, asi
 * que el desplegable de personas estaria siempre vacio. El backend lo dice
 * igual -`AccessLogQueryService.searchPlatform` devuelve la lista vacia- y su
 * DTO ni siquiera lleva el campo.
 */
export interface PlatformAuthEventPage {
  items: PlatformAuthEvent[];
  total: number;
  page: number;
  size: number;
}

/**
 * En que punto esta una cuenta de superadministrador. Mismo enum que
 * `ManageSuperAdminsUseCase.AccountStatus` en el backend.
 *
 * - `INVITED`: encendida, con la invitacion vigente; todavia no eligio contrasena.
 * - `INVITATION_EXPIRED`: igual, pero la invitacion vencio sin usarse.
 * - `DISABLED`: apagada; ni entra ni valen las sesiones que tenia.
 */
export type SuperAdminStatus = "ACTIVE" | "INVITED" | "INVITATION_EXPIRED" | "DISABLED";

/**
 * Una cuenta de superadministrador, tal como la manda el backend.
 *
 * Sin hash ni nada de la sesion: el DTO del backend no los lleva. `self` dice si
 * es la cuenta de quien mira; la pantalla no le ofrece desactivarse, y el
 * backend tampoco lo deja.
 */
export interface SuperAdmin {
  id: string;
  name: string;
  email: string;
  enabled: boolean;
  status: SuperAdminStatus;
  createdAt: string;
  /** La ultima entrada, o null si nunca entro. */
  lastLoginAt: string | null;
  /** Si tiene la verificacion en dos pasos encendida. */
  secondFactor: boolean;
  self: boolean;
}

export interface SuperAdminRoster {
  items: SuperAdmin[];
  /** Si al confirmar se le va a pedir el codigo de dos pasos a quien mira. */
  confirmationNeedsCode: boolean;
}

/** Las acciones del historial de estas cuentas. Mismas constantes que en `AuditAction`. */
export type SuperAdminAction =
  | "SUPER_ADMIN_CREATED"
  | "SUPER_ADMIN_DEACTIVATED"
  | "SUPER_ADMIN_REACTIVATED"
  | "SUPER_ADMIN_INVITATION_RESENT"
  | "SUPER_ADMIN_CHANGE_REJECTED"
  | "SUPER_ADMIN_ACCESS_DENIED";

export interface SuperAdminActivity {
  id: string;
  action: SuperAdminAction;
  /** USUARIO, o SISTEMA para la cuenta que creo el arranque. */
  actorType: string;
  actorUserId: string | null;
  actorName: string | null;
  actorEmail: string | null;
  /** "arranque" para la cuenta inicial; "soporte-mezzi" dentro de una sesion de soporte. */
  actorRef: string | null;
  targetId: string;
  summary: string | null;
  ip: string | null;
  occurredAt: string;
}

export interface SuperAdminActivityPage {
  items: SuperAdminActivity[];
  total: number;
  page: number;
  size: number;
}

/**
 * En que va una solicitud de soporte tecnico.
 *
 * Mismo enum que SupportRequestStatus en el backend. Los tres primeros son el
 * camino normal; los tres ultimos son finales. La frase en espanol y el color
 * se deciden en lib/soporte.ts, no aqui.
 */
export type SupportRequestStatus =
  | "SOLICITADA"
  | "AGENDADA"
  | "EN_CURSO"
  | "FINALIZADA"
  | "CANCELADA"
  | "RECHAZADA";

/**
 * Una solicitud de soporte, tal como la manda el backend.
 *
 * `businessId` viene en la respuesta pero NUNCA se envia: al pedir soporte, el
 * negocio sale del token. Aparece aqui para que la pantalla de plataforma
 * -que mezcla clientes- pueda distinguirlos.
 *
 * @property scheduledAt cuando quedo el mantenimiento. Null mientras nadie le
 *   haya puesto fecha, que es lo que distingue "en cola" de "agendada para el
 *   jueves". La fecha la asigna la plataforma, no el negocio.
 */
export interface SupportRequest {
  id: string;
  businessId: string;
  businessName: string | null;
  requesterUserId: string;
  requesterName: string | null;
  description: string;
  status: SupportRequestStatus;
  /** Si sigue contando como pendiente. Lo calcula el backend. */
  open: boolean;
  scheduledAt: string | null;
  durationMin: number | null;
  createdAt: string;
  updatedAt: string;
}

/** En que va una cita de mantenimiento. Mismo enum que el backend. */
export type SupportAppointmentStatus =
  | "AGENDADA"
  | "EN_CURSO"
  | "FINALIZADA"
  | "CANCELADA";

/**
 * Una cita de soporte, tal como la ve el panel de plataforma.
 *
 * Lleva los dos relojes: el previsto (`scheduledAt`) y el real (`startedAt` /
 * `endedAt`). Casi nunca coinciden, y quedarse con el primero convertiria el
 * historial en la lista de lo que se prometio, no de lo que paso.
 */
export interface SupportAppointment {
  id: string;
  requestId: string;
  businessId: string;
  scheduledAt: string;
  scheduledEndsAt: string;
  durationMin: number;
  description: string;
  assigneeUserId: string;
  assigneeName: string | null;
  status: SupportAppointmentStatus;
  /** Si sigue ocupando su hueco. Lo calcula el backend. */
  active: boolean;
  outcome: string | null;
  startedAt: string | null;
  endedAt: string | null;
  /** Lo que duro de verdad. Null mientras no haya terminado. */
  realDurationMin: number | null;
  createdAt: string;
  updatedAt: string;
}

/** El negocio en el tablero de soporte: lo justo para reconocerlo y abrirlo. */
export interface SupportBusiness {
  id: string;
  name: string;
  slug: string;
  status: BusinessStatus;
}

/** Una fila del tablero: la solicitud y de quien es. */
export interface SupportQueueRow {
  request: SupportRequest;
  business: SupportBusiness;
  /** La cita en pie, si la hay. Null cuando espera fecha o cuando se cayo. */
  appointment: SupportAppointment | null;
  /** Cuantas imagenes adjunto el cliente. Cero cuando no mando ninguna. */
  evidenceCount: number;
}

/**
 * Una imagen que el cliente adjunto a su solicitud, lista para pintarse.
 *
 * No trae la clave del almacen, a proposito: la unica forma de verla es `url`,
 * que el backend firma en el momento para quien ya paso su reja y que caduca a
 * los minutos. Por eso no se guarda en ningun sitio: cuando caduca, se vuelve a
 * pedir la lista.
 *
 * @property url null si el almacen no pudo firmarla en ese momento.
 */
export interface SupportEvidence {
  id: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  url: string | null;
  createdAt: string;
}

/**
 * El tablero de soporte de la plataforma.
 *
 * `counts` viene con TODOS los estados, cero incluido: una pestana que
 * desaparece porque su cifra es cero es una pestana que el usuario cree que se
 * rompio. `businessesNeverAsked` es la pregunta que la lista no puede
 * contestar, porque trata justo de los que no salen en ella.
 */
export interface SupportBoard {
  rows: SupportQueueRow[];
  counts: Record<SupportRequestStatus, number>;
  businessesNeverAsked: SupportBusiness[];
}

/** Quien puede figurar como responsable de un mantenimiento. */
export interface SupportStaff {
  id: string;
  name: string;
  email: string;
}

/** El detalle de una solicitud, para quien la va a atender. */
export interface SupportRequestDetail {
  request: SupportRequest;
  business: SupportBusiness;
  requesterUserId: string;
  /** Null si esa cuenta ya no esta: la solicitud sobrevive a quien la escribio. */
  requesterName: string | null;
  requesterEmail: string | null;
  /** Todas, incluidas las canceladas: son el historial de intentos. */
  appointments: SupportAppointment[];
  /**
   * Quien estuvo dentro de verdad, y cuando.
   *
   * No es lo mismo que el responsable de la cita: se agenda a nombre de uno y
   * entra otro con mas frecuencia de la que parece. De la mas nueva a la mas
   * vieja, y sin nada secreto: el token solo sale al abrir la sesion.
   */
  sessions: SupportSession[];
  /**
   * Cuantas imagenes adjunto el cliente.
   *
   * Solo la cifra: las imagenes se piden aparte, con su enlace firmado. Es lo
   * que deja distinguir "no mando ninguna" de "mando tres y no cargaron".
   */
  evidenceCount: number;
}

/**
 * Hasta donde llega una sesion de soporte. Mismo enum que SupportAccessLevel.
 *
 * WRITE existe en el backend y se habilita a mano: se declara aqui para
 * que la banda pueda decir lo que corresponde el dia que exista, y no para que
 * la pantalla decida nada. Quien decide es el backend.
 */
export type SupportAccessLevel = "READ_ONLY" | "WRITE";

/** En que va una sesion de soporte. Mismo enum que SupportSessionStatus. */
export type SupportSessionStatus = "ACTIVA" | "FINALIZADA" | "EXPIRADA";

/**
 * El rato que alguien de soporte pasa dentro del panel de un negocio.
 *
 * <b>No es una suplantacion y estos campos lo dicen</b>: `supportUserId` es el
 * empleado y `businessId` el negocio al que entro, dos cosas distintas. La
 * pantalla nunca los mezcla.
 */
export interface SupportSession {
  id: string;
  businessId: string;
  businessName: string | null;
  supportUserId: string;
  supportUserName: string | null;
  appointmentId: string | null;
  reason: string;
  accessLevel: SupportAccessLevel;
  status: SupportSessionStatus;
  /** Si sigue valiendo AHORA. Lo calcula el backend con el reloj, no con el estado. */
  active: boolean;
  startedAt: string;
  expiresAt: string;
  endedAt: string | null;
  endedReason: string | null;
  /**
   * Hasta cuando llega la escritura, si esta habilitada.
   *
   * Nulo en solo lectura, que es el estado normal de toda sesion. Lo calcula el
   * backend contra el reloj: si el permiso ya vencio llega nulo aunque la fila
   * todavia no se haya barrido.
   */
  writeExpiresAt: string | null;
}

/** En que va el permiso para leer los chats. Mismo enum que el backend. */
export type ConversationAccessStatus =
  | "PENDIENTE"
  | "ACTIVA"
  | "REVOCADA"
  | "EXPIRADA";

/**
 * El permiso del dueno para que UNA sesion de soporte lea sus conversaciones.
 *
 * <b>Es de una sesion, no de la empresa.</b> Cuando la sesion termina, el
 * permiso no vale para la siguiente aunque la abra la misma persona: hay que
 * volver a pedirlo. Es lo que separa "el dueno autorizo una vez" de "Mezzi puede
 * leer sus chats desde entonces".
 */
export interface ConversationAccess {
  id: string;
  businessId: string;
  supportSessionId: string;
  requestedByUserId: string;
  /** Null si esa cuenta ya no esta. */
  requestedByName: string | null;
  reason: string;
  status: ConversationAccessStatus;
  /** Si soporte puede leer AHORA. Lo calcula el backend, no la pantalla. */
  active: boolean;
  /** Si espera respuesta del dueno. */
  pending: boolean;
  requestedAt: string;
  grantedAt: string | null;
  expiresAt: string | null;
  revokedAt: string | null;
}

/** Lo que devuelve abrir una sesion: la llave y con que contexto se entro. */
export interface StartedSupportSession {
  token: string;
  tokenType: string;
  session: SupportSession;
  appointment: SupportAppointment | null;
  /** Si se retomo una que seguia abierta en vez de crear otra. */
  resumed: boolean;
}

/**
 * La sesion de soporte que el empleado tiene abierta ahora mismo.
 *
 * La pantalla de entrada la consulta ANTES de que nadie pulse, para poder
 * ofrecer lo que corresponde: volver a ella si es de este mismo negocio, o
 * cerrarla si quedo abierta en otro. Sin esto, lo unico que habia era el error
 * de intentar entrar, y un error no es un sitio del que salir.
 */
export interface OpenSupportSession {
  id: string;
  businessId: string;
  businessName: string;
  /**
   * La cita que esta sesion esta atendiendo.
   *
   * Es lo que decide que ofrece la pantalla: si es la de este mantenimiento,
   * "continuar"; si es otra, "finaliza aquella primero". Compararlo por negocio
   * no bastaba, porque un cliente tiene varias atenciones a lo largo del tiempo.
   */
  appointmentId: string | null;
  reason: string;
  startedAt: string;
  expiresAt: string;
}

/** Lo que se manda para entrar. Sin negocio: sale de la cita de la solicitud. */
export interface StartSupportSessionInput {
  requestId: string;
  /**
   * A que se entra. Solo al ABRIR la atencion.
   *
   * Al continuar una que sigue en pie no se manda: ya tiene el suyo escrito, y
   * pedirlo en cada vuelta dejaria varias explicaciones de una misma
   * intervencion en el registro que lee el cliente. Quien lo exige es el
   * backend, que es el unico que sabe si hay sesion abierta.
   */
  reason?: string;
}

/** Lo que manda la plataforma para agendar. Sin negocio: sale de la solicitud. */
export interface ScheduleSupportInput {
  scheduledAt: string;
  durationMin?: number;
  description: string;
  /** Ausente = quien agenda. El backend exige que sea una cuenta de plataforma. */
  assigneeUserId?: string;
}

/** De que trata un aviso. Mismo enum que NotificationType en el backend. */
export type NotificationType =
  | "SOPORTE_AGENDADO"
  | "SOPORTE_REPROGRAMADO"
  | "SOPORTE_CANCELADO"
  | "SOPORTE_FINALIZADO"
  | "SOPORTE_ENTRO_AL_NEGOCIO"
  | "SOPORTE_PIDE_LOS_CHATS"
  | "SOPORTE_REPORTE_LISTO"
  | "IA_CUPO_CERCA"
  | "IA_CUPO_AGOTADO"
  | "CITA_AGENDADA"
  | "CITA_REPROGRAMADA"
  | "CITA_SOLICITADA"
  | "VENTANA_WHATSAPP_POR_CERRAR"
  | "VENTANA_WHATSAPP_CERRADA"
  | "PEDIDO_NUEVO"
  | "PEDIDO_PAGADO"
  | "ASESORIA_SOLICITADA"
  | "STOCK_POR_CONFIRMAR"
  | "PROFESIOGRAMA_ESCALADO"
  | "DESCONOCIDA";

/**
 * Un aviso de la campana.
 *
 * El texto viene ya redactado del backend: la pantalla no arma frases a partir
 * del tipo. Es lo que evita que un aviso viejo se relea con palabras nuevas.
 *
 * No trae destinatario: es siempre quien pregunta.
 */
export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  /** Ruta del panel a la que lleva. El backend rechaza cualquier URL de fuera. */
  link: string | null;
  read: boolean;
  createdAt: string;
}

/** Lo que devuelve la campana: los avisos y cuantos quedan sin leer. */
export interface NotificationInbox {
  items: AppNotification[];
  unread: number;
}

/** Como quedo el negocio despues del mantenimiento. Mismo enum que SupportOutcome. */
export type SupportOutcome = "RESUELTO" | "REQUIERE_SEGUIMIENTO" | "NO_RESUELTO";

/** En que va el acta. Mismo enum que SupportReportStatus. */
export type SupportReportStatus = "BORRADOR" | "FINALIZADO";

/** Alguien que estuvo dentro, con lo que sumo. */
export interface SupportReportParticipant {
  userId: string;
  /** Null si esa cuenta ya no esta. El acta sobrevive a quien la escribio. */
  name: string | null;
  minutes: number;
}

/**
 * El acta de un mantenimiento, como la ve la PLATAFORMA.
 *
 * <b>Los tiempos no salen de ningun cronometro de la pantalla</b>: los calcula
 * el backend con las horas que sellaron las sesiones. `workedMinutes` es el rato
 * en que hubo alguien dentro -con los solapes contados una vez- y
 * `dedicatedMinutes` la suma de lo que puso cada uno. `overlapped` dice si esta
 * vez no coinciden, para no ensenar dos numeros iguales.
 */
export interface SupportReport {
  id: string;
  requestId: string;
  appointmentId: string;
  businessId: string;
  businessName: string;
  status: SupportReportStatus;
  /** Si todavia se puede escribir. Lo decide el backend, no el estado a ojo. */
  editable: boolean;
  requestDescription: string;
  requestedAt: string;
  scheduledAt: string;
  plannedMinutes: number;
  startedAt: string | null;
  endedAt: string | null;
  workedMinutes: number;
  dedicatedMinutes: number;
  overlapped: boolean;
  participants: SupportReportParticipant[];
  diagnosis: string | null;
  work: string | null;
  outcome: SupportOutcome | null;
  outcomeLabel: string | null;
  notes: string | null;
  recommendations: string | null;
  pending: string | null;
  createdBy: string;
  createdByName: string | null;
  createdAt: string;
  updatedAt: string;
  finalizedByName: string | null;
  finalizedAt: string | null;
}

/** Lo que se manda al guardar el borrador. Todo opcional: es un borrador. */
export interface SupportReportInput {
  diagnosis?: string | null;
  work?: string | null;
  outcome?: SupportOutcome | null;
  notes?: string | null;
  recommendations?: string | null;
  pending?: string | null;
}

/**
 * El acta como la ve el NEGOCIO.
 *
 * Es otro objeto y no `SupportReport` con campos ocultos: lo que no viaja hasta
 * aqui no se puede filtrar por descuido a una pantalla del cliente. Fuera quedan
 * los identificadores de la cita y de las cuentas de soporte, el tiempo dedicado
 * -contabilidad nuestra- y cualquier borrador.
 */
export interface BusinessSupportReport {
  id: string;
  scheduledAt: string;
  plannedMinutes: number;
  startedAt: string | null;
  endedAt: string | null;
  workedMinutes: number;
  /** Los nombres de quienes atendieron, en orden de llegada. */
  technicians: string[];
  diagnosis: string | null;
  work: string | null;
  outcome: SupportOutcome | null;
  outcomeLabel: string | null;
  notes: string | null;
  recommendations: string | null;
  pending: string | null;
  finalizedAt: string | null;
}

/** Lo que un numero de WhatsApp lleva este mes en lo que cobra Meta. Es una estimacion. */
export interface UsoDeWhatsappCanal {
  channelId: string;
  numero: string | null;
  /** "2026-10" */
  mes: string;
  /** Respuestas libres enviadas desde mezzi (asesor o agente). */
  respuestas: number;
  gratisRestantes: number;
  respuestasCobradas: number;
  plantillas: number;
  cercaDelLimite: boolean;
  /** Ultima vez que Meta rechazo un envio por falta de metodo de pago; null si no. */
  faltaDePagoDesde: string | null;
}

export interface UsoDeWhatsapp {
  gratisPorMes: number;
  canales: UsoDeWhatsappCanal[];
}

// ---------- Pedidos (tienda publica con pago en linea) ----------

export type OrderStatus = "PENDING" | "PAID" | "CANCELLED" | "FULFILLED";

export type OrderPaymentMethod = "WOMPI" | "BOLD" | "WHATSAPP";

export interface OrderItem {
  productId: string;
  /** Titulo y precio del momento del pedido: no cambian si el producto cambia. */
  title: string;
  unitPriceCents: number;
  quantity: number;
  lineCents: number;
  /** La lista de una unidad al crear el pedido; null en los de antes de las promociones. */
  listUnitPriceCents?: number | null;
  /** El descuento de toda la linea: (lista - cobrado) * cantidad. */
  lineDiscountCents?: number | null;
  priceSource?: "LISTA" | "OFERTA_FIJA" | "PROMOCION" | null;
  /** La promocion que se aplico, con el nombre que tenia entonces. */
  promotionName?: string | null;
}

export interface OrderCustomer {
  name: string;
  phone: string;
  email: string | null;
  address: string | null;
  notes: string | null;
  /** NIT o cedula para la factura; solo lo piden los pedidos del chat. */
  document?: string | null;
}

export interface Order {
  id: string;
  /** Correlativo por negocio. */
  number: number;
  /** "P-0012". */
  numeroLegible: string;
  /** Para consultar el pedido sin sesion (pagina de gracias). */
  publicToken: string;
  status: OrderStatus;
  paymentMethod: OrderPaymentMethod;
  customer: OrderCustomer;
  items: OrderItem[];
  subtotalCents: number;
  totalCents: number;
  currency: string;
  /** La referencia que viajo a la pasarela. */
  providerReference: string | null;
  providerTransactionId: string | null;
  paidAt: string | null;
  createdAt: string;
  updatedAt: string;
  /** El chat donde lo registro el agente; null en los de la tienda. */
  conversationId?: string | null;
  /** El proveedor de ese chat: META o YCLOUD (WhatsApp), INSTAGRAM, FACEBOOK... */
  sourceChannel?: string | null;
  /** A donde se envia ("Villavicencio, Meta"); null = sin envio. */
  shippingDestination?: string | null;
  /** El envio cobrado. Null con destino = por confirmar: lo fija un asesor. */
  shippingCents?: number | null;
  /** Los productos que se quedaron cortos de stock al pagarlo, en todos sus estados. */
  shortfalls?: OrderShortfall[];
  /**
   * Como salio el envio de la tabla al registrarlo (V233): "tarifa por definir, mas $15.000 adicionales por la
   * zona". Null si no hay nada que decir.
   */
  shippingDetail?: string | null;
  /** Por donde llego, tal como esta guardado; null en los de antes de que se registrara. */
  origin?: OrderOrigin | null;
  /**
   * El cliente del registro (Tienda > Clientes) al que pertenece y como se verifico (V295). Null = sin vincular:
   * lo escrito en `customer` no prueba quien compro.
   */
  commercialCustomer?: OrderCommercialCustomer | null;
  /** La condicion comercial con que se cotizo (V296), como quedo al crearlo; null sin condicion. */
  commercialCondition?: OrderCommercialCondition | null;
  /** En que va el pago (bloque 01 de pagos): sale del pedido y de sus comprobantes. */
  paymentReview?: OrderPaymentReview | null;
  /** Como quedo registrado (V317): al detal o al por mayor. Null en los pedidos sin modalidad. */
  salesMode?: "DETAL" | "MAYORISTA" | null;
  /**
   * Una compra mayorista vigente que todavia no es de ningun cliente del registro (Fase 3): mientras siga asi, su
   * pago no clasifica a nadie como mayorista. Se resuelve vinculandola a mano.
   */
  customerLinkPending?: boolean;
}

/**
 * Lo que un cliente compartio por el chat despues de pagar una compra mayorista (Fase 3, V319). Todo opcional.
 * El RUT es un archivo y queda en la conversacion: aqui solo consta cuando lo menciono.
 */
export interface CustomerCommercialDetails {
  orderId: string;
  email: string | null;
  document: string | null;
  legalName: string | null;
  alternateContact: string | null;
  rutMentionedAt: string | null;
  updatedAt: string;
}

/**
 * El programa mayorista abierto del negocio (Fase 3). El pedido minimo y los tramos son los de la condicion
 * comercial enlazada: aqui solo se leen.
 */
export interface WholesaleProgram {
  /** false = este negocio no tiene el programa. */
  available: boolean;
  enabled: boolean;
  /** Cuando lo activo el guion de activacion; null = nunca: no se puede encender desde el panel. */
  activatedAt: string | null;
  customerTypeId: string | null;
  customerTypeName: string | null;
  commercialConditionId: string | null;
  commercialConditionName: string | null;
  commercialConditionActive: boolean;
  minimumCents: number | null;
  tiers: { name: string; fromCents: number; discountBasisPoints: number }[];
  updatedAt: string | null;
  warnings: string[];
}

/**
 * En que va el pago de un pedido, aparte de su estado comercial (bloque 01 de pagos): recibir un comprobante no lo
 * pasa a pagado; lo confirma una persona con permiso de validar pagos.
 */
export type OrderPaymentReview =
  | "PENDIENTE_DE_PAGO"
  | "EN_VALIDACION"
  | "COMPROBANTE_RECHAZADO"
  | "CONFIRMADO"
  | "SIN_COBRO";

export type PaymentProofStatus = "POR_ACLARAR" | "PENDIENTE" | "APROBADO" | "RECHAZADO" | "DESCARTADO";

export type PaymentRejectionReason =
  | "IMPORTE_INCORRECTO"
  | "ILEGIBLE"
  | "TRANSFERENCIA_NO_IDENTIFICADA"
  | "DESTINATARIO_INCORRECTO"
  | "OTRA_TRANSACCION"
  | "OTRO";

export type ManualPaymentMethod =
  | "TRANSFERENCIA"
  | "QR"
  | "BRE_B"
  | "CONSIGNACION"
  | "DATAFONO"
  | "EFECTIVO"
  | "OTRO";

/** Un archivo que el cliente mando por el chat como posible comprobante del pago. */
export interface PaymentProof {
  id: string;
  status: PaymentProofStatus;
  clarifyReason: "TIPO" | "PEDIDO" | null;
  classification: string;
  fileName: string | null;
  mime: string | null;
  /** El valor que se leyo en el comprobante: lo que dice el papel, no lo que llego al banco. */
  declaredAmountCents: number | null;
  reference: string | null;
  receivedAt: string;
  reviewedBy: string | null;
  reviewedByName: string | null;
  reviewedAt: string | null;
  rejectionReason: PaymentRejectionReason | null;
  /** Nota interna de quien rechazo: no se le muestra al cliente. */
  rejectionNote: string | null;
  /**
   * Pedidos de este negocio (P-0000) cuyo pago ya se confirmo con la misma referencia. Vacio si no hay: con algo, quien
   * valida tiene que revisar que sea otra transaccion antes de confirmar.
   */
  referenceUsedBy: string[];
}

export interface PaymentConfirmation {
  method: ManualPaymentMethod;
  amountReceivedCents: number;
  orderTotalCents: number;
  reference: string | null;
  proofId: string | null;
  alternativeEvidence: string | null;
  note: string | null;
  /** Quien confirmo reviso a sabiendas que la referencia ya estaba en otro pedido (con su nota). */
  referenceReuseAcknowledged: boolean;
  confirmedBy: string;
  confirmedByName: string | null;
  confirmedAt: string;
}

export interface OrderCustomerNotice {
  event: "PAGO_CONFIRMADO" | "COMPROBANTE_RECHAZADO" | "ENVIO_FIJADO" | "PEDIDO_CANCELADO";
  status: "EN_CURSO" | "ENVIADO" | "FALLIDO" | "SIN_CANAL";
  route: "TEXTO" | "PLANTILLA" | null;
  detail: string | null;
  createdAt: string;
  updatedAt: string | null;
  /** Cuantas veces se intento (el primero y los reintentos manuales). */
  attempts: number;
}

/** Un aviso del pedido y la plantilla de WhatsApp que usa fuera de la ventana de 24 horas. */
export interface OrderNoticeTemplate {
  event: OrderCustomerNotice["event"];
  /** Lo que lleva la plantilla, en orden: {{1}}, {{2}}... */
  parameters: string[];
  selected: {
    name: string;
    language: string;
    status: string | null;
    category: string | null;
    usable: boolean;
    problem: string | null;
  } | null;
  /** Las plantillas aprobadas, de utilidad y con esos parametros que se le pueden elegir. */
  options: { name: string; language: string; preview: string }[];
  /** False si no se pudo leer la cuenta de WhatsApp (sin conectar o Meta no respondio). */
  metaRead: boolean;
}

/** Todo lo del pago de un pedido para el panel (GET .../orders/{id}/payment). */
export interface OrderPayment {
  orderId: string;
  orderStatus: OrderStatus;
  status: OrderPaymentReview;
  subtotalCents: number;
  shippingCents: number | null;
  discountCents: number;
  totalCents: number;
  currency: string;
  /** El envio sigue por confirmar: no hay total definido para cobrar. */
  shippingPending: boolean;
  proofs: PaymentProof[];
  confirmation: PaymentConfirmation | null;
  /** El total nuevo (tras fijar el envio) que el cliente todavia no acepta. */
  pendingTotal: { totalCents: number; notifiedAt: string } | null;
  notices: OrderCustomerNotice[];
}

export type OrderOrigin = "STORE" | "SITE" | "CHAT" | "PANEL";

/**
 * Como se verifico que el pedido es de ese cliente: el remitente real del canal de WhatsApp, el equipo al
 * registrarlo, la cuenta del cliente, o una persona del equipo despues.
 */
export type OrderCustomerLink = "CHANNEL" | "PANEL" | "SESSION" | "MANUAL_LINK";

/** La fotografia de la condicion comercial de un pedido (V296). */
export interface OrderCommercialCondition {
  id: string;
  version: number;
  name: string;
  priceMode: string;
  promotionPolicy: string;
  benefits: string;
  eligibleSubtotalCents: number;
  minimumCents: number;
  tierName: string | null;
  tierBasisPoints: number | null;
  cartDiscountCents: number;
}

export interface OrderCommercialCustomer {
  id: string;
  link: OrderCustomerLink;
  /** El tipo que tenia al crearse el pedido; null si no tenia o no se sabe (a mano nunca se sabe). */
  typeIdAtPurchase: string | null;
  typeNameAtPurchase: string | null;
  /** Como se llama hoy en el registro; null si no se pudo leer. */
  name: string | null;
  phone: string | null;
  /** El tipo que tiene hoy: puede ser otro que el de la compra. */
  currentTypeId: string | null;
  currentTypeName: string | null;
}

/**
 * OPEN pide intervencion (el pedido debe unidades); FILLED se despacho despues;
 * WAIVED se cerro sin despachar, con nota; CANCELLED se cancelo el pedido.
 */
export type OrderShortfallStatus = "OPEN" | "FILLED" | "WAIVED" | "CANCELLED";

/** Un producto que se quedo corto de stock al pagar el pedido. */
export interface OrderShortfall {
  productId: string;
  /** Lo que pidio el pedido de ese producto. */
  requested: number;
  /** Lo que se desconto del stock al pagarlo. */
  discounted: number;
  /** Lo que falto. */
  missing: number;
  status: OrderShortfallStatus;
  detectedAt: string;
  resolvedAt: string | null;
  /** Quien lo cerro; null si lo cerro la cancelacion del pedido. */
  resolvedByName: string | null;
  note: string | null;
}

/** Una tarifa de envio del negocio (Tienda > Envios). */
/** La condicion de peso de una tarifa: ANY = cualquier peso; LT <, LE <=, GT >, GE >=. */
export type ShippingWeightOperator = "ANY" | "LT" | "LE" | "GT" | "GE";

export interface ShippingRate {
  id: string;
  /** Null = la tarifa de todo el departamento (V294): la de sus municipios sin tarifa propia. */
  municipality: string | null;
  /** Null = sirve para ese municipio en cualquier departamento. */
  department: string | null;
  /** La tarifa en centavos; null = por definir (V233). */
  amountCents: number | null;
  weightOperator: ShippingWeightOperator;
  /** El peso de referencia en gramos; 0 con ANY. */
  weightGrams: number;
  /** Desde cuanto de compra el envio es gratis, en centavos (V226); null = siempre se cobra. */
  freeFromCents?: number | null;
  /** La zona dentro del municipio (V233); null = todo el municipio. */
  zone?: string | null;
  /** Como se sabe si una direccion es de la zona; sin el, el agente no puede elegirla. */
  zoneCriteria?: string | null;
  /** Lo que se suma siempre por la zona, en centavos; tambien cuando la tarifa sale gratis. */
  surchargeCents?: number;
  /** "El mismo dia"; null = el agente no promete un tiempo. */
  deliveryTime?: string | null;
  /** Pago con datafono al recibir. */
  cardOnDelivery?: boolean;
  /** Pago con codigo QR al recibir. */
  qrOnDelivery?: boolean;
  /** Una inactiva se guarda pero no se usa. Sin el dato, activa. */
  active?: boolean;
}

/** Una fila como la guarda el backend (PUT de la tabla entera). Lo que falta va con su valor por defecto. */
export interface ShippingRateInput {
  /** Null o vacio = todo el departamento (V294). */
  municipality: string | null;
  department: string | null;
  amountCents: number | null;
  weightOperator: ShippingWeightOperator;
  weightGrams: number;
  freeFromCents?: number | null;
  zone?: string | null;
  zoneCriteria?: string | null;
  surchargeCents?: number;
  deliveryTime?: string | null;
  cardOnDelivery?: boolean;
  qrOnDelivery?: boolean;
  active?: boolean;
}

/**
 * Las ventas de un tramo (GET /sales/...). Venta = pedido pagado o entregado
 * cuyo pago cae en el tramo; son ingresos brutos, no utilidad (no hay costos).
 * "Verificadas" las informo la pasarela; "a mano" las marco alguien como
 * pagadas. Los pagados y luego cancelados van aparte y NO son reembolsos: no
 * hay registro de que se devolviera el dinero.
 */
export interface SalesTotals {
  paidCount: number;
  paidTotalCents: number;
  averageTicketCents: number;
  verifiedCount: number;
  verifiedCents: number;
  manualCount: number;
  manualCents: number;
  cancelledAfterPaidCount: number;
  cancelledAfterPaidCents: number;
}

/** Un tramo que termina ahora y el anterior de la misma duracion, cortado a la misma hora. */
export interface SalesPeriod {
  kind: "HOY" | "ULTIMOS_7_DIAS" | "MES";
  from: string;
  to: string;
  previousFrom: string;
  previousTo: string;
  current: SalesTotals;
  previous: SalesTotals;
}

/**
 * Los pedidos pendientes de pago HOY, de cualquier fecha, por antiguedad desde
 * que se crearon. No es una deuda: un pedido sin pagar no obliga a nadie.
 */
export interface PendingOrders {
  count: number;
  totalCents: number;
  under24h: number;
  under24hCents: number;
  oneToThreeDays: number;
  oneToThreeDaysCents: number;
  overThreeDays: number;
  overThreeDaysCents: number;
  /** Pendientes en otra moneda: no se suman. */
  otherCurrencyCount: number;
}

/** GET /sales/overview: lo que muestran el inicio de la Tienda, Finanzas y el inicio. */
export interface SalesOverview {
  /** Todo va en esta moneda (la del pedido mas reciente); nada se mezcla. */
  currency: string;
  today: SalesPeriod;
  last7Days: SalesPeriod;
  month: SalesPeriod;
  otherCurrencyPaidThisMonth: number;
  pending: PendingOrders;
}

/** GET /sales/daily: la evolucion diaria de Analitica de la Tienda, en dias de Colombia. */
export interface SalesDaily {
  currency: string;
  fromDay: string;
  toDay: string;
  days: number;
  totals: SalesTotals;
  /** Un punto por cada dia del periodo, tambien los dias en cero. */
  byDay: { day: string; paidCount: number; paidTotalCents: number }[];
  /** Lo mas vendido por plata, por producto, maximo cinco. */
  top: { productId: string; title: string; quantity: number; totalCents: number }[];
  otherCurrencyPaid: number;
}

/** Tiempos en segundos; null cuando no hay casos. */
export interface ResolutionDistribution {
  count: number;
  medianSeconds: number | null;
  p90Seconds: number | null;
}

/**
 * GET /pqrs/metrics. Tiempo de resolucion = de creado a resuelto, para los
 * casos cerrados en el periodo; RESUELTA y CERRADA por separado. Pendientes =
 * ABIERTA o EN_PROCESO hoy, de cualquier fecha. No hay SLA configurado: son
 * tiempos, no incumplimientos.
 */
export interface PqrsMetrics {
  resolution: {
    fromDay: string;
    toDay: string;
    days: number;
    resolved: ResolutionDistribution;
    closed: ResolutionDistribution;
    resolvedPreviousPeriod: ResolutionDistribution;
    /** key = tipo (QUEJA...). */
    byType: { key: string | null; resolution: ResolutionDistribution }[];
    /** key = clave del area; null = casos sin area. */
    byArea: { key: string | null; resolution: ResolutionDistribution }[];
  };
  pending: {
    total: number;
    under2Days: number;
    twoTo7Days: number;
    over7Days: number;
    byArea: { area: string | null; under2Days: number; twoTo7Days: number; over7Days: number; total: number }[];
  };
}

/**
 * Como terminaron las reservas pasadas. Una CONFIRMED pasada es "sin cierre":
 * nadie marco si llego o no. Las tasas van de 0 a 1, o null sin datos; la de
 * inasistencia es sobre las que tienen cierre (llegaron + no llegaron).
 */
export interface ReservationOutcome {
  total: number;
  cancelled: number;
  noShow: number;
  arrived: number;
  unclosed: number;
  cancellationRate: number | null;
  noShowRate: number | null;
  unclosedRate: number | null;
}

/** GET /reservations/metrics. Sin las copias que cancelo la V166. */
export interface ReservationMetrics {
  from: string;
  to: string;
  days: number;
  past: ReservationOutcome;
  pastPreviousPeriod: ReservationOutcome;
  /** key = origen (AGENT, MANUAL, CALL, WALK_IN, COURTESY, FORM). */
  bySource: { key: string; outcome: ReservationOutcome }[];
  /** key = dia (MONDAY...), el dia de Colombia de la reserva. */
  byWeekday: { key: string; outcome: ReservationOutcome }[];
  /** Registradas en el periodo; "del agente" = las creo la herramienta del agente en un chat. */
  agent: {
    registered: number;
    byAgent: number;
    agentShare: number | null;
    registeredPrevious: number;
    byAgentPrevious: number;
    agentSharePrevious: number | null;
    byChannel: Partial<Record<InboxProvider, number>>;
    withoutChannel: number;
  };
}

/** Pasarelas con las que la tienda publica puede cobrar en linea. */
export type StorefrontPayment = "WOMPI" | "BOLD";

/** Lo que la tienda publica manda al crear un pedido (sin sesion). */
export interface PublicOrderInput {
  items: { productId: string; quantity: number }[];
  customer: { name: string; phone: string; email?: string; address?: string; notes?: string };
  paymentMethod: OrderPaymentMethod;
  /** El token de la cotizacion que vio el cliente: el pedido cobra exactamente eso. */
  quoteToken?: string;
  /** Obligatoria con quoteToken: el mismo pedido si se reintenta. */
  idempotencyKey?: string;
  /** El total de la cotizacion que vio el cliente: si el servidor calcula otro, 409 TOTAL_CAMBIO. */
  expectedTotalCents?: number;
}

/** Respuesta al crear un pedido desde la tienda publica. */
export interface PublicOrderCreated {
  id: string;
  numeroLegible: string;
  publicToken: string;
  status: OrderStatus;
  totalCents: number;
  currency: string;
  items: OrderItem[];
  /** Con WOMPI o BOLD: a donde mandar al cliente a pagar. */
  checkoutUrl?: string;
  /** Con WHATSAPP: el wa.me con el pedido escrito. */
  whatsappUrl?: string;
}

/** El estado de un pedido, consultado por su token publico. */
export interface PublicOrder {
  numeroLegible: string;
  status: OrderStatus;
  totalCents: number;
  currency: string;
  items: OrderItem[];
  paymentMethod: OrderPaymentMethod;
  paidAt: string | null;
}

/**
 * Una categoria del catalogo con hasta dos niveles (padre → hojas).
 * La hoja (o la raiz sin hijos) es lo que se pone en el producto.
 */
export interface ProductCategoryNode {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  position: number;
  products: number;
  createdAt: string;
  children: ProductCategoryNode[];
}

/**
 * Un producto en Tienda > Categorias. `category` es su texto: puede venir de la
 * carga original y no ser ninguna del arbol; entonces `categoryId` es null.
 */
export interface ProductoConCategoria {
  id: string;
  sku: string;
  title: string;
  brand: string | null;
  published: boolean;
  priceCents: number;
  categoryId: string | null;
  category: string | null;
}

/**
 * Un grupo de productos que arma el negocio: Navidad, Mas vendidos... No es la
 * categoria (que dice QUE es el producto y es una sola): un producto puede
 * estar en varias colecciones.
 */
export interface ProductCollection {
  id: string;
  name: string;
  slug: string;
  description: string;
  published: boolean;
  /** En el orden en que se muestran. */
  productIds: string[];
  createdAt: string;
}

// ---------- Prioridades del agente ----------

export type CatalogPriorityLevel = "PRIORITARIO" | "ESTANDAR";
export type CatalogPriorityOrigin = "PRODUCTO" | "MARCA" | "NINGUNO";

/** Una marca del catalogo, agrupada como la agrupa el backend (sin tildes, mayusculas ni espacios de mas). */
export interface CatalogPriorityBrand {
  key: string;
  /** La escritura mas usada; si ya no hay productos, la que se guardo al priorizarla. */
  label: string;
  /** Como esta escrita hoy en los productos. Vacia si ya no hay productos con esa marca. */
  spellings: string[];
  products: number;
  /** Los que el agente puede ofrecer como disponibles: publicados, con precio y con stock. */
  sellable: number;
  prioritized: boolean;
}

/** Solo los productos con regla propia o con prioridad heredada: el resto es estandar sin configurar. */
export interface CatalogProductPriority {
  productId: string;
  rule: CatalogPriorityLevel | null;
  effective: CatalogPriorityLevel;
  origin: CatalogPriorityOrigin;
  /** Una excepcion ESTANDAR cuya marca ya no es prioritaria. */
  withoutEffect: boolean;
}

export interface CatalogPriorities {
  /** null sin tienda externa: con ella el agente busca alla y estas reglas no aplican. */
  externalStore: { connected: boolean; domain: string } | null;
  brands: CatalogPriorityBrand[];
  products: CatalogProductPriority[];
}


// ---------- Abastecimiento (POS por el orquestador de integraciones) ----------

export interface SedePos {
  idalmacen: number;
  sede: string;
  direccion: string | null;
  telefono: string | null;
}

export type MetodoDePedido = "promedio" | "anio-anterior" | "mixto";

export interface InsumoSugerido {
  idproducto: number;
  insumo: string;
  /** La unidad en el POS ("GRAMOS", "UNIDADES"); null si el conector no la manda. */
  unidad?: string | null;
  semana_anterior: number;
  promedio_semanal: number;
  misma_semana_anio_anterior: number | null;
  necesita_semana: number;
  existencia: number;
  sugerido: number;
}

export interface SimulacionDePedido {
  sede: string;
  fecha_pedido: string;
  semana_que_cubre: { desde: string; hasta: string };
  metodo: MetodoDePedido;
  semanas_promediadas: number;
  existencia_al: string | null;
  ultimo_traslado: string;
  advertencias: string[];
  total_insumos: number;
  insumos_a_pedir: number;
  insumos: InsumoSugerido[];
}

/** Un producto en la semana de pedido: lo que dice el POS y lo que dice el kardex. */
export interface ProductoDeInventario {
  idproducto: number;
  codigo: string | null;
  producto: string;
  unidad: string | null;
  /** inventario.cantidad del POS (lo de la copia conectada). */
  existencia_pos: number | null;
  /** Saldo del kardex al cierre de la semana; null si el kardex no lo tiene. */
  kardex_saldo: number | null;
  kardex_fecha: string | null;
  entradas: number;
  salidas: number;
  conteo_fisico: number | null;
  recibido_planta: number;
  consumo_semanal: number | null;
}

export interface InventarioDeLaSemana {
  sede: string;
  idalmacen: number;
  /** Domingo a domingo: [desde, hasta). */
  semana: { desde: string; hasta: string };
  /** Hasta que fecha llegan los datos del POS. */
  datos_hasta: string | null;
  kardex_desde: string | null;
  kardex_hasta: string | null;
  ultimo_traslado: string | null;
  /** Domingos con movimientos, el mas reciente primero. */
  semanas_con_datos: string[];
  semanas_de_consumo: number;
  productos: ProductoDeInventario[];
}

/** Que tan urgente es un insumo: pedir ya, pedir el dia de pedido, o alcanza. */
export type EstadoDelInsumo = "PEDIR_YA" | "PEDIR" | "ALCANZA";

/** Un insumo del pedido sugerido (lo arma el backend: lo vendido segun el kardex del POS + minimos y maximos de mezzi). */
export interface InsumoDelPedido {
  productRef: string;
  nombre: string;
  /** La unidad en el POS ("GRAMOS", "UNIDADES"); null si el conector no la manda. */
  unidad: string | null;
  estado: EstadoDelInsumo;
  existencia: number;
  /** Para cuantos dias alcanza lo que hay; null si no hay consumo medido. */
  dias: number | null;
  seAcabaEl: string | null;
  necesitaSemana: number;
  consumoDiario: number;
  semanaAnterior: number;
  mismaSemanaAnioAnterior: number | null;
  /** Lo que salia solo con el consumo, antes de aplicar el minimo y el maximo. */
  sugeridoBase: number;
  sugerido: number;
  /** Lo que su maximo deja pedir (maximo menos lo que hay); null si no tiene maximo. */
  tope: number | null;
  minimo: number | null;
  maximo: number | null;
  /** Esta en la lista solo porque su minimo lo pide (sin consumo medido). */
  porLimite: boolean;
  /** Hasta cuanto se pide sin justificar frente a lo sugerido (lo sugerido + el % del negocio). */
  normalHasta: number | null;
  /** Lo que la PLANTA le mando la semana anterior: solo de referencia. */
  trasladadoSemanaAnterior: number;
  /** Lo que se gasta en una semana pasa su maximo: hay que revisar el maximo. */
  consumoPasaMaximo: boolean;
  /** Lo que hay se cuenta a mano en la sede: la sede escribe lo que tiene (ABA-07). */
  contado: boolean;
  /** De donde sale el sugerido (C-01): el kardex del POS, el conteo manual o el calendario. */
  modalidad?: ModalidadDelInsumo;
  /** Como se calculo, en una linea: "Manual · AA · mín 2 / máx 2…". */
  detalle?: string | null;
  /** En que pide la sede ("Paquete"), del maestro (tarea 4, 11 nov 2026); null: la unidad del POS. */
  unidadCompra?: string | null;
  /**
   * Cuantas unidades del POS trae una de compra (paquete de 20 porciones = 20).
   * Las cantidades del insumo siguen en la unidad del POS; la sede escribe paquetes.
   */
  factorCompra?: number | null;
  /**
   * Solo en pantalla (ABA-18): un insumo por frecuencia que la sede agrego
   * antes de su fecha; es el dia en que le tocaba.
   */
  proximaEntrega?: string | null;
}

/** Un insumo por frecuencia al que no le toca la semana de este pedido (ABA-18). */
export interface FrecuenciaFueraDeFecha {
  productRef: string;
  nombre: string;
  unidad: string | null;
  proximaEntrega: string;
  /** "cada mes", "cada 21 días". */
  cadaCuanto: string;
  cantidadPorEntrega: number;
}

export type ModalidadDelInsumo = "KARDEX" | "MANUAL" | "FRECUENCIA";

/** Un insumo del maestro de abastecimiento (V246). */
export interface InsumoDelMaestro {
  id: string;
  nombre: string;
  seccion: string | null;
  origen: "PLANTA" | "PROVEEDOR";
  modalidad: ModalidadDelInsumo;
  unidad: string | null;
  unidadBodega: string | null;
  factor: number | null;
  maxAaa: number | null;
  minAaa: number | null;
  maxAa: number | null;
  minAa: number | null;
  maxA: number | null;
  minA: number | null;
  cantidadPorEntrega: number | null;
  frecuenciaDias: number | null;
  fechaBase: string | null;
  posRef: string | null;
  nota: string | null;
  habilitado: boolean;
  orden: number;
  /** En que se compra y si es en la presentacion de bodega (consolidador, V259). */
  unidadCompra?: string | null;
  compraEnBodega?: boolean | null;
}

export interface InsumoDelMaestroConEntrega {
  insumo: InsumoDelMaestro;
  referencia: string;
  siguienteEntrega: string | null;
}

export type CategoriaDeSede = "AAA" | "AA" | "A";

/** Con que se calcula la base del sugerido. Por defecto, la semana anterior (Cristian, 5 oct 2026). */
export type MetodoDelSugerido = "semana-anterior" | "anio-anterior" | "promedio" | "mixto";

export interface PedidoSugerido {
  sede: string;
  idalmacen: string;
  fechaPedido: string;
  existenciaAl: string | null;
  ultimoTraslado: string | null;
  semanasPromediadas: number;
  diasHastaElPedido: number;
  metodo: MetodoDelSugerido;
  /** Desde que % por encima de lo sugerido se justifica lo que se pide. */
  umbralJustificacionPct: number;
  advertencias: string[];
  cuantos: { pedirYa: number; pedir: number; alcanza: number };
  insumos: InsumoDelPedido[];
  /** Lo de frecuencia que no toca esa semana: la sede lo puede pedir antes si lo justifica (ABA-18). */
  fueraDeFecha?: FrecuenciaFueraDeFecha[];
}

/**
 * Donde va un pedido. Desde la tarea 7 de Al Carbon (13 nov 2026): aprobado,
 * traslado guardado en el POS, alistado, enviado a la sede (DESPACHADO) y recibido.
 */
export type EstadoDelPedido =
  | "ENVIADO"
  | "APROBADO"
  | "DEVUELTO"
  | "TRASLADO_GUARDADO"
  | "ALISTADO"
  | "DESPACHADO"
  | "RECIBIDO";

/** Los pasos del traslado que se marcan a mano mientras Mezzi no escriba en el POS. */
export type PasoDelTraslado = "TRASLADO_GUARDADO" | "ALISTADO" | "RECIBIDO";

/** Un paso de la bitacora del pedido: quien lo movio, cuando y a donde. */
export interface EventoDelPedido {
  status: EstadoDelPedido;
  transferNumber: string | null;
  note: string | null;
  byName: string | null;
  at: string;
}

export interface LineaDelPedido {
  productRef: string;
  productName: string;
  unit: string | null;
  onHand: number;
  suggested: number;
  requested: number;
  maxAllowed: number | null;
  exceedsMax: boolean;
  /** Hasta cuanto se pedia sin justificar frente a lo sugerido; null en pedidos viejos. */
  normalUntil: number | null;
  exceedsSuggested: boolean;
  /** El minimo cuando se pidio; con lo pedido no llega a el (se justifico). */
  minimum: number | null;
  belowMinimum: boolean;
  justification: string | null;
  /** Lo que compras aprobo; null mientras no se decide. */
  approved: number | null;
  approvalNote: string | null;
  /** Lo que la bodega despacho; null mientras no despacha. */
  dispatched: number | null;
  /** Lo que la sede suele pedir (promedio de sus ultimos pedidos); null sin historia. */
  usual: number | null;
  usualAlert: "MUY_POR_DEBAJO" | "MUY_POR_ENCIMA" | null;
  /** ABA-18: de frecuencia y pedido antes de su fecha; nextDelivery es el dia en que le tocaba. */
  offSchedule?: boolean;
  nextDelivery?: string | null;
}

/** Lo que una sede le pide a la bodega para un dia de pedido. */
export interface PedidoDeAbastecimiento {
  id: string;
  sede: string;
  sedeName: string;
  orderDate: string;
  status: EstadoDelPedido;
  dataUntil: string | null;
  note: string | null;
  createdByName: string | null;
  createdAt: string;
  decidedByName: string | null;
  decidedAt: string | null;
  decisionNote: string | null;
  dispatchedByName: string | null;
  dispatchedAt: string | null;
  dispatchNote: string | null;
  exceedingLines: number;
  lines: LineaDelPedido[];
  /** N-05: refuerzo fuera del ciclo. */
  extraordinario?: boolean;
  /** El numero del traslado en el POS principal (tarea 7); null mientras no se guarda. */
  transferNumber?: string | null;
  /** La bitacora del pedido, del primer paso al ultimo (tarea 7). */
  log?: EventoDelPedido[];
}

/** Donde va el traslado al POS de un pedido aprobado (V266). */
export type EstadoDelTraslado = "POR_CREAR" | "GUARDADO" | "ALISTADO" | "ENVIADO";

/**
 * El traslado al POS de un pedido: el numero que dio el POS, los dos
 * documentos sin los que no se envia y quien lo envio.
 */
export interface TrasladoDelPedido {
  orderId: string;
  /** El nombre unico en el POS: BOD-<SEDE>. */
  name: string;
  status: EstadoDelTraslado;
  posNumber: string | null;
  numberedByName: string | null;
  numberedAt: string | null;
  /** Enlaces temporales a la tirilla firmada y a la planilla de calidad. */
  slipUrl: string | null;
  slipByName: string | null;
  slipAt: string | null;
  qualityUrl: string | null;
  qualityByName: string | null;
  qualityAt: string | null;
  sentByName: string | null;
  sentAt: string | null;
  /** Lo que falta para enviarlo, en palabras. Vacio = se puede enviar (o ya se envio). */
  missing: string[];
}

export type DocumentoDelTraslado = "tirilla" | "calidad";

/** La sede de quien entra en Abastecimiento; administra = puede pedir por cualquiera. */
export interface MiSedeDeAbastecimiento {
  sede: string | null;
  sedeName: string | null;
  administra: boolean;
}

export interface SedeDeUsuario {
  userId: string;
  sede: string;
  sedeName: string;
}

export interface AjustesDeAbastecimiento {
  umbralJustificacionPct: number;
  conectado: boolean;
}

/** Un pedido en la lista de Control: sin sus insumos. */
export interface ResumenDelPedido {
  id: string;
  sede: string;
  sedeName: string;
  orderDate: string;
  status: EstadoDelPedido;
  dataUntil: string | null;
  createdByName: string | null;
  createdAt: string;
  decidedByName: string | null;
  decidedAt: string | null;
  decisionNote: string | null;
  lines: number;
  exceedingLines: number;
  /** N-05: refuerzo fuera del ciclo; no entra al consolidado. */
  extraordinario?: boolean;
  /** Cuando la bodega registro lo que sale; sin eso, falta alistarlo. */
  dispatchedAt?: string | null;
}

/** Lo que piden todas las sedes para un dia de pedido, sumado por insumo. */
export interface ConsolidadoDelPedido {
  orderDate: string;
  sedes: { sede: string; sedeName: string; pedidoId: string; status: EstadoDelPedido }[];
  insumos: {
    productRef: string;
    productName: string;
    unit: string | null;
    total: number;
    porSede: { sede: string; sedeName: string; requested: number; pasaElMaximo: boolean }[];
    sedesConExceso: number;
    /** Del maestro (C-05): modalidad, origen y presentacion de bodega. */
    modalidad?: ModalidadDelInsumo | null;
    origen?: "PLANTA" | "PROVEEDOR" | null;
    unidadBodega?: string | null;
    factor?: number | null;
    /** Del consolidador en Excel (V259): seccion, orden y como se compra. */
    seccion?: string | null;
    orden?: number | null;
    unidadCompra?: string | null;
    /** true: se compra en la presentacion de bodega; false: por unidad trasladable. */
    compraEnBodega?: boolean | null;
  }[];
}

/** Minimo y maximo de un producto en una sede (los guarda mezzi). */
export interface LimiteDeStock {
  sede: string;
  productRef: string;
  productName: string | null;
  min: number | null;
  max: number | null;
  /** Si la sede pide este insumo (ABA-06). */
  enabled?: boolean;
  /** Si lo que hay se cuenta a mano en la sede (ABA-07). */
  counted?: boolean;
  updatedAt: string;
}

export interface PrecisionHistorica {
  sede: string;
  desde: string;
  hasta: string;
  resumen: {
    metodo: MetodoDePedido;
    error_mediano_pct: number | null;
    insumos_que_aciertan_pct: number | null;
    insumos: number;
  }[];
  semanas: { semana: string; pedido_real: number; error_promedio_pct: number | null }[];
}

/** La conexion con Lucia (facturacion). El token nunca viene: solo su pista. */
export interface ConexionLucia {
  baseUrl: string;
  luciaBusinessId: string;
  subsidiaryId: number | null;
  codigoDeEnvio: string | null;
  activo: boolean;
  pistaDelToken: string;
}

/** La conexion con Siigo; la clave nunca viene, solo su pista. */
export interface ConexionSiigo {
  usuario: string;
  pistaDeLaClave: string;
  comprobanteId: number | null;
  vendedorId: number | null;
  formaDePagoId: number | null;
  codigoDeEnvio: string | null;
  completa: boolean;
  activo: boolean;
}

export interface OpcionDeSiigo {
  id: number;
  nombre: string;
}

export interface OpcionesDeSiigo {
  comprobantes: OpcionDeSiigo[];
  vendedores: OpcionDeSiigo[];
  formasDePago: OpcionDeSiigo[];
}

export interface ProductosDeSiigo {
  creados: number;
  yaEstaban: number;
  sinPrecio: number;
  errores: string[];
}

export interface PedidoEnSiigo {
  connected: boolean;
  status: "SENDING" | "SENT" | "FAILED" | "UNCERTAIN" | null;
  number: string | null;
  total: string | null;
  error: string | null;
  updatedAt: string | null;
}

/** Que paso con un pedido en Lucia. status null = todavia no se ha mandado. */
export interface PedidoEnLucia {
  connected: boolean;
  /** UNCERTAIN: se mando y no se sabe si entro; no se reenvia solo, se resuelve a mano (V318). */
  status: "SENDING" | "SENT" | "FAILED" | "UNCERTAIN" | null;
  documentType: "order" | "sale" | string | null;
  luciaId: number | null;
  consecutive: number | null;
  total: string | null;
  error: string | null;
  attempts: number | null;
  updatedAt: string | null;
}

// ---------- Analitica de la Fase 3 ----------
//
// Lo que no se puede medir llega en null, nunca en cero: un dia anterior a que
// se guardaran los datos, una tasa sin denominador, un tiempo sin casos. Las
// fechas `...Since` dicen desde cuando hay datos, para decirlo en pantalla.

/** El periodo consultado, en dias de Colombia ("2026-10-08" a "2026-11-06"). */
export interface AnalyticsPeriod {
  from: string;
  to: string;
  days: number;
}

export interface AnalyticsPage<T> {
  items: T[];
  /** Desde cero. */
  page: number;
  size: number;
  total: number;
}

/** Un canal del negocio, para el filtro. */
export interface AnalyticsChannel {
  id: string;
  provider: string;
}

/** Como termino una atencion, agrupado (DesenlaceDeAtencion en el backend). */
export type AttentionGroup =
  | "CONTESTADA"
  | "OTRA_RESPUESTA"
  | "ABSORBIDA"
  | "NO_LE_TOCABA"
  | "SIN_AGENTE"
  | "SIN_CUPO"
  | "FALLO"
  | "INTERRUMPIDA"
  | "VENCIDA"
  | "SIN_MOTIVO"
  | "EQUIPO"
  | "EN_CURSO";

export interface AgentsSummary {
  /** Atenciones a clientes (sin los hilos del equipo con su asistente). */
  executions: number;
  replied: number;
  /** Las que el agente tenia que contestar y ya terminaron: el denominador de la tasa. */
  expected: number;
  replyRate: number | null;
  sent: number;
  failed: number;
  failedSendRate: number | null;
}

export interface AgentsAnalytics {
  period: AnalyticsPeriod;
  /** Desde cuando se guardan las atenciones; null si nunca. */
  dataSince: string | null;
  /** Desde cuando el consumo de IA se ata a su atencion. */
  attributionSince: string | null;
  summary: AgentsSummary;
  /** El periodo anterior; null si no estaba medido entero. */
  previous: AgentsSummary | null;
  outcomes: { group: AttentionGroup; reason: string | null; executions: number }[];
  /** Un punto por dia; null antes de que se guardaran las atenciones. */
  daily: { day: string; executions: number | null; replied: number | null; replyRate: number | null }[];
  byAgent: {
    agentId: string | null;
    name: string | null;
    executions: number;
    replied: number;
    replyRate: number | null;
    costMicroUsd: number | null;
  }[];
  /** Segundos. */
  times: {
    replied: number;
    withFirstSend: number;
    waitP50: number | null;
    waitP90: number | null;
    firstSendP50: number | null;
    firstSendP90: number | null;
    durationP50: number | null;
    durationP90: number | null;
  };
  tools: {
    name: string;
    calls: number;
    succeeded: number;
    successRate: number | null;
    durationP50Ms: number | null;
    durationP90Ms: number | null;
    failures: Record<string, number>;
  }[];
  /** null si el periodo entero es de antes de que se guardaran las atenciones. */
  coverage: { inbound: number; withExecution: number } | null;
  costsAllowed: boolean;
  /** Millonesimas de dolar. null sin permiso de facturacion. */
  costs: {
    totalMicroUsd: number;
    attributedMicroUsd: number;
    /** null con filtro de agente o canal: ahi no aplica. */
    unattributedMicroUsd: number | null;
    ownKeyMicroUsd: number;
    executionsWithUsage: number;
    perExecutionMicroUsd: number | null;
    replyCalls: number;
    retryCalls: number;
  } | null;
  channels: AnalyticsChannel[];
  /** Todos los agentes del negocio, para el filtro (tambien los que no atendieron en el periodo). */
  agents: { id: string; name: string | null }[];
}

export interface AgentExecutionRow {
  id: string;
  startedAt: string;
  finishedAt: string | null;
  agentId: string | null;
  agentName: string | null;
  provider: string | null;
  conversationId: string;
  group: AttentionGroup;
  outcome: string;
  reason: string | null;
  repliedBy: string | null;
  sent: number;
  failed: number;
  errorClass: string | null;
}

export interface AttentionAnalytics {
  period: AnalyticsPeriod;
  /** Desde cuando hay historial de transiciones; sin el, no hay cierres ni derivaciones medidas. */
  historySince: string | null;
  /** Desde cuando los salientes guardan quien los escribio. */
  originSince: string | null;
  activity: { active: number; attended: number };
  transitions: { type: string; origin: string; count: number }[];
  handoffsByAgent: { agentId: string | null; name: string | null; handoffs: number }[];
  closures: {
    closures: number;
    withStart: number;
    resolvedByAi: number;
    secondsP50: number | null;
    secondsP90: number | null;
  } | null;
  untilHandoff: { handoffs: number; withStart: number; secondsP50: number | null; secondsP90: number | null } | null;
  speakers: { origin: string | null; messages: number }[];
  /** 24 posiciones, de 0 a 23 h de Colombia. */
  inboundByHour: number[];
  pqrsAllowed: boolean;
  pqrs: {
    created: number;
    withFirstAction: number;
    withoutData: number;
    pending: number;
    secondsP50: number | null;
    secondsP90: number | null;
  } | null;
  channels: AnalyticsChannel[];
}

export interface CommerceAnalytics {
  period: AnalyticsPeriod;
  currency: string;
  /** Desde cuando se guardan costo, origen y fechas de entrega y cancelacion. */
  dataSince: string | null;
  revenue: {
    sales: number;
    totalCents: number;
    shippingCents: number;
    productsCents: number;
    averageTicketCents: number | null;
  };
  marginAllowed: boolean;
  margin: {
    revenueWithCostCents: number;
    costCents: number;
    marginCents: number;
    marginRate: number | null;
    /** Ingresos con costo / ingresos de productos. */
    coverage: number | null;
    /** Cobertura bajo el 80 %: el margen no representa todo lo vendido. */
    partial: boolean;
  } | null;
  byChannel: {
    origin: string | null;
    provider: string | null;
    sales: number;
    totalCents: number;
    productsCents: number;
    marginCents: number | null;
    coverage: number | null;
  }[];
  created: { origin: string | null; status: string; orders: number }[];
  cancellations: { beforePayment: number; afterPayment: number; withoutDate: number };
  deliveries: { delivered: number; secondsP50: number | null; secondsP90: number | null };
  shortfalls: { openOrders: number; openUnits: number; detected: number; detectedUnits: number };
}

export interface CommerceProductRow {
  productId: string;
  title: string | null;
  units: number;
  revenueCents: number;
  costCents: number | null;
  marginCents: number | null;
  coverage: number | null;
}

export interface InventoryAnalytics {
  period: AnalyticsPeriod;
  movementsSince: string | null;
  shortfallsSince: string | null;
  byReason: { reason: string; movements: number; inUnits: number; outUnits: number; shortfallUnits: number }[];
  inUnits: number;
  outUnits: number;
  oversoldUnits: number;
  oversoldOrders: number;
  openShortfalls: { shortfalls: number; orders: number; units: number };
  closedShortfalls: { status: string; shortfalls: number; units: number }[];
  topMoved: { productId: string; title: string | null; movements: number; unitsMoved: number; unitsSold: number }[];
  currentStock: number;
  /** El stock que se llevaba al final de cada dia; null antes de que hubiera movimientos. */
  evolution: { day: string; stock: number | null }[];
}

export interface StockMovementRow {
  occurredAt: string;
  productId: string;
  product: string | null;
  reason: string;
  before: number | null;
  after: number | null;
  delta: number | null;
  shortfall: number;
  orderId: string | null;
  orderLabel: string | null;
  reference: string | null;
  /** Lo que escribio quien lo registro (V281). */
  note?: string | null;
  /** Por que entro o salio: PURCHASE, DAMAGE... */
  cause?: string | null;
  /** Quien lo hizo; null si fue el sistema (una venta, un aviso). */
  actor?: string | null;
  /** La operacion a la que pertenece (empezar a llevar varios, un traslado). */
  operationId?: string | null;
  /** Donde (Fase 3); null = el stock general, sin ubicaciones. */
  locationId?: string | null;
  location?: string | null;
}

// ---------------------------------------------------------------- inventario de la Tienda (Fase 1-2)

/** MEZZI: el stock se registra en Inventario. LUCIA: lo manda Lucia y aqui solo se lee. */
export type FuenteDeStock = "MEZZI" | "LUCIA";

/** Lo que se ve arriba de Inventario. */
export interface InventoryState {
  source: FuenteDeStock;
  lowStockThreshold: number;
  products: number;
  tracked: number;
  untracked: number;
  outOfStock: number;
  lowStock: number;
  /** Si el negocio lleva el stock por ubicacion (Fase 3). */
  locationsEnabled?: boolean;
  /**
   * Si el negocio eligio vender solo lo que tiene existencias (V301): un producto sin cantidad esta agotado. Con
   * ubicaciones o con Lucia eso ya pasa aunque sea false.
   */
  stockControl?: boolean;
  /** Los publicados (publicado no es lo mismo que disponible para la venta). */
  published?: number;
  /** Los que se pueden vender ya: se ofrecen y tienen unidades (o no las cuentan si el negocio no lleva inventario). */
  sellable?: number;
  /** Unidades fisicas: con ubicaciones, las de todas las activas (tambien las que no venden en linea). */
  units?: number;
  /** Las unidades que cuentan para vender en linea. */
  onlineUnits?: number;
  /** Si un producto sin control se vende sin limite; false = queda agotado para la venta. */
  untrackedSellable?: boolean;
  /** Con unidades y publicados, pero la venta no los confirma por su identificacion en Lucia (ya fuera de sellable). */
  notBillable?: number;
  /** Kits y combos dentro de products: sus unidades se calculan con las de sus componentes y no suman a units. */
  kits?: number;
  /**
   * Consulta de stock con un asesor (V310): hasta cuantas unidades un producto que el cliente quiere comprar por el
   * chat pasa a un asesor. null = apagada.
   */
  agentStockCheckMax?: number | null;
}

export type TipoDeOperacion = "ENTRADA" | "SALIDA" | "CONTEO";

/** Lo que hizo una operacion. `repeated`: la misma llave ya se habia usado y no se registro otra vez. */
export interface InventoryOperationResult {
  productId: string;
  before: number | null;
  after: number | null;
  repeated: boolean;
  occurredAt: string;
}

// ---------------------------------------------------------------- inventario por ubicaciones (Fase 3)

export type TipoDeUbicacion = "STORE" | "WAREHOUSE" | "VIRTUAL";

/** Donde se guarda mercancia. Una sede comercial (sedeId) es opcional: no son lo mismo. */
export interface UbicacionDeInventario {
  id: string;
  businessId: string;
  nombre: string;
  tipo: TipoDeUbicacion;
  sedeId: string | null;
  activa: boolean;
  principal: boolean;
  /** Sus unidades cuentan para vender en linea (tienda, agente, sitios). */
  vendeEnLinea: boolean;
  /** De donde sale primero una venta en linea (menor primero). */
  prioridad: number;
  unidades: number;
  productos: number;
}

export interface UbicacionesDelNegocio {
  /** Si el negocio ya lleva el stock por ubicacion. */
  activas: boolean;
  /**
   * Si las activo pero Lucia mando el stock despues: sus existencias por
   * ubicacion son viejas y reactivarlas pone lo que hay hoy en la principal.
   */
  viejas?: boolean;
  lista: UbicacionDeInventario[];
}

export interface ExistenciaEnUbicacion {
  ubicacionId: string;
  ubicacion: string;
  tipo: TipoDeUbicacion;
  activa: boolean;
  principal: boolean;
  vendeEnLinea: boolean;
  cantidad: number;
  /** Si el producto tiene registro en esa ubicacion: false = nunca se registro nada ahi (no es lo mismo que 0). */
  registrada?: boolean;
}

export interface ExistenciasDelProducto {
  ubicaciones: ExistenciaEnUbicacion[];
  /** Lo que dijo Lucia por sede, cuando el stock lo manda Lucia (solo lectura). */
  sedesDeLucia: { codigo: string; cantidad: number; actualizada: string }[];
}

export interface ProductoEnUbicacion {
  productId: string;
  titulo: string;
  sku: string;
  cantidad: number;
  vendible: number | null;
  actualizada: string;
}

export interface TrasladoDeInventario {
  id: string;
  origenId: string;
  origen: string;
  destinoId: string;
  destino: string;
  lineas: number;
  unidades: number;
  nota: string | null;
  creadoPor: string | null;
  creadoPorNombre: string | null;
  creado: string;
  repetido: boolean;
}

/** Una pagina de una lista del inventario (ubicacion, traslados, importaciones). */
export interface PaginaDeInventario<T> {
  elementos: T[];
  pagina: number;
  tamano: number;
  total: number;
}

// ---------------------------------------------------------------- importar existencias (Fase 3)

export type PapelDeColumna = "CODE" | "BARCODE" | "NAME" | "LOCATION" | "GENERAL" | "IGNORE";

export interface ColumnaDelExcel {
  indice: number;
  titulo: string;
  clave: string;
  muestra: string[];
  papelSugerido: PapelDeColumna;
  ubicacionSugerida: string | null;
}

export interface EstructuraDelExcel {
  huellaDelArchivo: string;
  archivo: string | null;
  hoja: string;
  filas: number;
  columnas: ColumnaDelExcel[];
  /** La fecha que trae el nombre del archivo, si trae. */
  fotoSugerida: string | null;
  conUbicaciones: boolean;
  ubicaciones: UbicacionDeInventario[];
}

export type EstadoDeFilaImportada = "LISTA" | "SIN_CAMBIOS" | "OMITIDA" | "RECHAZADA";
export type EstadoDeCeldaImportada = "CAMBIA" | "IGUAL" | "SIN_DATO" | "RECHAZADA" | "RECIENTE";

export interface CeldaImportada {
  columna: number;
  titulo: string;
  ubicacionId: string | null;
  ubicacion: string;
  actual: number | null;
  archivo: number | null;
  diferencia: number | null;
  estado: EstadoDeCeldaImportada;
  mensaje: string | null;
}

export interface FilaImportada {
  numero: number;
  codigo: string | null;
  barras: string | null;
  nombre: string | null;
  productId: string | null;
  sku: string | null;
  producto: string | null;
  /** SKU, SKU_SIN_MAYUSCULAS, LUCIA o A_MANO. */
  via: string | null;
  estado: EstadoDeFilaImportada;
  motivo: string | null;
  mensaje: string | null;
  celdas: CeldaImportada[];
  candidatos: { productId: string; sku: string; titulo: string; via: string }[];
  avisos: string[];
}

export interface PlanDeImportacion {
  huellaDelArchivo: string;
  huella: string;
  hoja: string;
  foto: string;
  fotoVieja: boolean;
  conUbicaciones: boolean;
  avisos: string[];
  resumen: {
    filas: number;
    listas: number;
    sinCambios: number;
    omitidas: number;
    rechazadas: number;
    productos: number;
    celdasQueCambian: number;
    celdasIguales: number;
    celdasSinDato: number;
    celdasRechazadas: number;
    celdasRecientes: number;
  };
  filas: FilaImportada[];
  ubicacionesNuevas: string[];
}

export interface RegistroDeImportacion {
  id: string;
  archivo: string | null;
  hoja: string | null;
  foto: string;
  modo: "LOCATIONS" | "GENERAL";
  estado: "APPLIED" | "REVERTED";
  filas: number;
  productos: number;
  celdasQueCambian: number;
  celdasIguales: number;
  celdasOmitidas: number;
  celdasRechazadas: number;
  aplicadaPor: string | null;
  aplicadaPorNombre: string | null;
  aplicada: string;
  revertidaPor: string | null;
  revertida: string | null;
  repetida: boolean;
}

export interface ReversionDeImportacion {
  importacionId: string;
  revertidos: number;
  saltados: number;
  yaEstaba: boolean;
  /** Lo que se dejo como estaba y por que (hasta 1.000; el total esta en saltados). */
  noRevertidos?: NoRevertido[];
}

/** Algo que una reversion dejo como estaba. */
export interface NoRevertido {
  productId: string;
  sku: string | null;
  producto: string | null;
  /** La ubicacion de esa existencia; null si es todo el producto. */
  ubicacion: string | null;
  motivo: string;
}

/** Lo que la pantalla decide del Excel antes de revisarlo. */
export interface MapeoDeImportacion {
  codeColumn: number;
  barcodeColumn: number | null;
  nameColumn: number | null;
  destinations: { column: number; locationId?: string | null; newLocation?: string | null; newLocationKind?: string | null }[];
  snapshotAt: string;
  includeRecent: boolean;
  assignments: { row: number; productId: string | null }[];
  /** "Tomar en cuenta los publicados": los productos ocultos no sirven para reconocer las filas. */
  onlyPublished: boolean;
}

/** El aviso de pocas unidades de un producto: el suyo (null = el del negocio) y el que vale. */
export interface ProductThreshold {
  productId: string;
  own: number | null;
  effective: number;
}

// ---------------------------------------------------------------- stock por sede desde Lucia (V247)

/** Una sede que ha mandado stock desde Lucia. */
export interface SedeDeStockLucia {
  codigo: string;
  productos: number;
  actualizada: string | null;
}

export interface StockDesdeLucia {
  tieneClave: boolean;
  /** Ultimos 4 caracteres de la clave, para reconocerla. */
  pista: string | null;
  claveCreada: string | null;
  /** La sede cuyo stock ve la tienda; null = la suma de todas. */
  sedeWeb: string | null;
  ultimaVez: string | null;
  sedes: SedeDeStockLucia[];
}

/** Un producto del cruce de stock con Lucia. Lo que no aplica llega null. */
export interface ItemDelCruceDeStock {
  codigo: string | null;
  nombre: string | null;
  enMezzi: number | null;
  enLucia: number | null;
}

/** Cuantos son y sus productos (el backend manda hasta 5.000). */
export interface GrupoDelCruceDeStock {
  total: number;
  ejemplos: ItemDelCruceDeStock[];
}

/** El cruce de mezzi contra lo que dice Lucia. No escribe nada. */
export interface InformeDeStockLucia {
  hecho: string;
  /** Se leyo todo el catalogo de Lucia; si no, "sin stock en Lucia" no se puede afirmar. */
  completo: boolean;
  paginasLeidas: number;
  lineasDeLucia: number;
  productosDeLucia: number;
  coinciden: number;
  distintos: GrupoDelCruceDeStock;
  noEstanEnMezzi: GrupoDelCruceDeStock;
  sinCodigo: GrupoDelCruceDeStock;
  sinStockEnLucia: GrupoDelCruceDeStock;
  repetidos: GrupoDelCruceDeStock;
}

/** El informe de un negocio: en curso, el ultimo o el error. */
export interface EstadoDelInformeDeStockLucia {
  enCurso: boolean;
  empezo: string | null;
  informe: InformeDeStockLucia | null;
  error: string | null;
}

/** La clave en claro: solo llega al crearla. */
export interface ClaveDeStockLucia {
  clave: string;
  pista: string;
  creada: string;
}

// ---------------------------------------------------------------------------
// Profesiogramas (Equivida, V257)
// ---------------------------------------------------------------------------

export type EstadoDeVersion = "PROCESSING" | "REVIEW_REQUIRED" | "VALIDATED_ACTIVE" | "INACTIVE" | "FAILED";
export type TipoDeEvaluacion = "INGRESO" | "PERIODICO" | "EGRESO" | "POST_INCAPACIDAD" | "CAMBIO_DE_CARGO" | "OTRO";

/** Un profesiograma de una empresa y el estado de su ultima version. */
export interface DocumentoDeProfesiograma {
  id: string;
  origen: "CODESOFT" | "MANUAL";
  sourceId: string;
  empresa: string;
  codigo: string | null;
  archivo: string;
  activoEnFuente: boolean;
  modificadoEn: string | null;
  vistoEn: string | null;
  ultimaVersion: string | null;
  estadoUltima: EstadoDeVersion | null;
  ultimaCreada: string | null;
}

export interface VersionDeProfesiograma {
  id: string;
  documentoId: string;
  sha256: string;
  tamano: number;
  nombreArchivo: string;
  estado: EstadoDeVersion;
  error: string | null;
  avisos: string[];
  procesadaEn: string | null;
  validadaPor: string | null;
  validadaEn: string | null;
  creadaEn: string;
}

/** Un examen, condicion o periodicidad tal como esta en el documento, con su celda. */
export interface ExamenDeProfesiograma {
  tipo: TipoDeEvaluacion;
  clase: "EXAMEN" | "CONDICION" | "PERIODICIDAD";
  texto: string;
  grupo: string | null;
  marca: string | null;
  hoja: string | null;
  celda: string | null;
  celdaEncabezado: string | null;
  extracto: string | null;
}

export interface CargoDeProfesiograma {
  id: string;
  nombre: string;
  grupo: string | null;
  hoja: string | null;
  celda: string | null;
  fila: number | null;
  examenes: ExamenDeProfesiograma[];
}

export interface DetalleDeVersion {
  documento: DocumentoDeProfesiograma;
  version: VersionDeProfesiograma;
  otras: VersionDeProfesiograma[];
  cargos: CargoDeProfesiograma[];
}

export interface SincronizacionDeProfesiogramas {
  id: string;
  iniciada: string;
  terminada: string | null;
  resultado: "RUNNING" | "OK" | "PARTIAL" | "FAILED";
  documentos: number;
  nuevos: number;
  cambiados: number;
  inactivados: number;
  errores: number;
  resumen: string | null;
}

/** Un celular que puede consultar por el WhatsApp del negocio. */
export interface CelularDeProfesiogramas {
  id: string;
  telefono: string;
  nombre: string | null;
}

export interface FuenteDeProfesiogramas {
  configurada: boolean;
  baseUrl: string | null;
  usuario: string | null;
  macroProceso: string | null;
  subdocumento: string | null;
  habilitada: boolean;
  ultima: SincronizacionDeProfesiogramas | null;
  ultimaBuena: SincronizacionDeProfesiogramas | null;
  verificada: boolean;
}

export type EstadoDeLaConsulta =
  | "PENDIENTE_DE_CONFIRMACION"
  | "FUENTE_NO_VERIFICADA"
  | "REQUIERE_REVISION"
  | "EMPRESA_INACTIVA"
  | "CARGO_NO_ENCONTRADO"
  | "SIN_EXAMENES_PARA_EL_TIPO"
  | "TIPO_NO_RECONOCIDO";

export interface RespuestaDeProfesiograma {
  consultaId: string;
  estado: EstadoDeLaConsulta;
  mensaje: string;
  confirmable: boolean;
  documentoId: string;
  empresa: string;
  codigo: string | null;
  origen: "CODESOFT" | "MANUAL";
  archivo: string;
  versionId: string | null;
  versionCreada: string | null;
  validadaEn: string | null;
  sha256: string | null;
  fuenteVerificadaEn: string | null;
  tipo: TipoDeEvaluacion | null;
  cargoPedido: string;
  cargos: string[];
  examenes: ExamenDeProfesiograma[];
  condiciones: ExamenDeProfesiograma[];
  periodicidad: ExamenDeProfesiograma[];
  cargosDisponibles: string[];
  avisos: string[];
}

/** Lo que contestaron a una campana de plantillas y la fase 2: el evento (V262) y el mensaje (V272). */
export interface RespuestasDeCampana {
  eventoSiResponden: string | null;
  /** El "ataque" que se manda al que contesta algo que no sea un no; [Nombre] se llena solo. */
  mensajeSiResponden: string | null;
  si: number;
  no: number;
  otra: number;
  respuestas: { conversationId: string; contacto: string; respuesta: "SI" | "NO" | "OTRA"; en: string }[];
  /** La etiqueta «Sí · plantilla», para abrir Chats ya filtrado; null si nadie ha dicho que si. */
  filtroSi: string | null;
  filtroNo: string | null;
}

// ---------- Tienda > Clientes (V268) ----------

/** De donde salio un cliente: a mano, de un Excel, de un pedido o de un chat. */
export type CustomerSource = "MANUAL" | "IMPORT" | "ORDER" | "CHAT";

export interface CustomerTypeRef {
  id: string;
  name: string;
}

export interface Customer {
  id: string;
  name: string;
  /** Cifras con el indicativo (573001234567), o null. */
  phone: string | null;
  email: string | null;
  /** NIT o cedula como texto: conserva los ceros de la izquierda. */
  document: string | null;
  address: string | null;
  city: string | null;
  type: CustomerTypeRef | null;
  source: CustomerSource;
  createdAt: string;
  updatedAt: string;
  /** Null si no tiene pedidos con su telefono. */
  orders: { count: number; paidCents: number; lastAt: string } | null;
  /** Su chat mas reciente, o null. */
  conversationId: string | null;
  /** El agente de IA asignado (V269), o null. */
  agent: CustomerAgentRef | null;
}

/** Un agente de IA, como lo ve la pantalla de clientes. */
export interface CustomerAgentRef {
  id: string;
  name: string;
  /** Encendido y con respuesta automatica: si no, la asignacion no se usa. */
  active: boolean;
  /** Si puede contestar por WhatsApp. */
  handlesWhatsapp: boolean;
}

/** Un agente que se puede asignar, con cuantos clientes lo tienen. */
export interface CustomerAgentOption {
  agent: CustomerAgentRef;
  customers: number;
}

/** El resultado de asignar o quitar el agente. */
export interface CustomerAgentAssignment {
  customers: number;
  /** null si se quito. */
  agent: CustomerAgentRef | null;
}

export interface CustomerPage {
  items: Customer[];
  total: number;
  page: number;
  size: number;
}

export interface CustomerType {
  id: string;
  name: string;
  /** Cuantos clientes lo tienen. */
  customers: number;
  createdAt: string;
  /**
   * El criterio de clasificacion en palabras del negocio (V275), o null.
   * Ausente en respuestas viejas del API: entonces no tiene.
   */
  criteria?: string | null;
  /** Como se asigna (V275). Ausente en respuestas viejas: OFF, como era todo. */
  mode?: ModoDeClasificacion;
  /**
   * El negocio declara que este tipo exige una autorizacion comercial externa
   * (V285): aprobar una sugerencia de este tipo pide confirmar que se verifico.
   * Ausente en respuestas viejas: no.
   */
  requiresAuthorization?: boolean;
}

/**
 * OFF: solo a mano. SUGGEST: la IA puede proponer el tipo y una persona lo
 * aprueba (V285); proponer no clasifica a nadie. AUTO no existe.
 */
export type ModoDeClasificacion = "OFF" | "SUGGEST";

/** Una decision sobre el tipo de un cliente (V275), como la devuelve el historial. */
export interface CustomerTypeAssignment {
  id: string;
  /** El tipo que tenia, con el nombre de ese momento; null si no tenia. */
  from: { id: string; name: string } | null;
  /** El tipo que quedo; null si se le quito. */
  to: { id: string; name: string } | null;
  origin: "MANUAL" | "IMPORT" | "RULE" | "AI";
  status: "PROPOSED" | "APPLIED" | "REJECTED" | "WITHDRAWN";
  reason: string | null;
  decidedById: string | null;
  /** El nombre de quien decidio; null si no consta o ya no existe. */
  decidedByName: string | null;
  createdAt: string;
  decidedAt: string | null;
  /** El fragmento de la conversacion de una sugerencia de la IA (V285). */
  evidence?: string | null;
  /** Por que se rechazo o se retiro una sugerencia. */
  decisionNote?: string | null;
  requiresVerification?: boolean;
  /** Quien aprobo declaro que un responsable verifico la condicion; null si no aplica. */
  verificationConfirmed?: boolean | null;
}

export type EstadoDeSugerencia = "PROPOSED" | "APPLIED" | "REJECTED" | "WITHDRAWN";

/** Una sugerencia de tipo de cliente de la IA (V285), como la pinta Tienda > Clientes. */
export interface CustomerTypeSuggestion {
  id: string;
  status: EstadoDeSugerencia;
  /** El cliente al que se aplicaria hoy; null si el contacto aun no esta registrado. */
  customerId: string | null;
  customerName: string | null;
  contactName: string | null;
  /** El telefono que puso el canal de WhatsApp. */
  contactPhone: string | null;
  suggestedType: CustomerTypeRef | null;
  /** El tipo que tenia cuando se propuso. */
  previousType: CustomerTypeRef | null;
  /** El que tiene hoy. */
  currentType: CustomerTypeRef | null;
  reason: string | null;
  evidence: string | null;
  evidenceAt: string | null;
  conversationId: string | null;
  /** Aprobarla pide confirmar que un responsable verifico la condicion comercial. */
  requiresVerification: boolean;
  /** Aprobarla registra al contacto como cliente. */
  registersCustomer: boolean;
  /** Por que ya no se puede aprobar tal cual, o null. */
  obsolete: string | null;
  createdAt: string;
  decidedAt: string | null;
  decidedByName: string | null;
  decisionNote: string | null;
  verificationConfirmed: boolean | null;
}

export interface CustomerTypeSuggestionPage {
  items: CustomerTypeSuggestion[];
  total: number;
  page: number;
  size: number;
  /** Las pendientes del negocio, filtre lo que filtre. */
  pending: number;
  /**
   * Si la plataforma tiene encendida la clasificacion inteligente para este
   * negocio. Apagada no llegan sugerencias nuevas; las que hay se revisan igual.
   * Ausente en respuestas viejas: se trata como encendida (no se esconde nada).
   */
  enabled?: boolean;
}

/** El interruptor de Superadmin de la clasificacion inteligente de un negocio (V285). */
export interface CustomerTypeClassificationStatus {
  /** La plataforma la encendio para este negocio. */
  enabled: boolean;
  /** De verdad corre: encendida, con Productos (Tienda) y el negocio activo. */
  effective: boolean;
  catalogEnabled: boolean;
  businessActive: boolean;
  /** Tipos que el negocio puso en modo Sugerencia con criterio. */
  suggestTypes: number;
  pendingSuggestions: number;
}

export interface CustomerTypeSuggestionDetail {
  suggestion: CustomerTypeSuggestion;
  /** Las promociones activas que recibiria el cliente con ese tipo. */
  benefits: string[];
}

export interface CustomerCity {
  name: string;
  key: string;
  customers: number;
}

/** Los filtros del listado, tal como viajan en la URL y al backend. */
export interface CustomerFilters {
  q?: string;
  name?: string;
  document?: string;
  /** Telefono o correo. */
  contact?: string;
  city?: string;
  /** Un id de tipo, o "none" para los que no tienen. */
  type?: string;
  /** Un id de agente, o "none" para los que no tienen agente asignado. */
  agent?: string;
}

export type CustomerImportStatus = "NEW" | "DUPLICATE" | "REPEATED" | "ERROR";

export interface CustomerImportRow {
  row: number;
  name: string | null;
  phone: string | null;
  email: string | null;
  document: string | null;
  address: string | null;
  city: string | null;
  type: string | null;
  status: CustomerImportStatus;
  /** Por que no se crea (duplicado, repetido o error). */
  reason: string | null;
  warnings: string[];
}

export interface CustomerImportPreview {
  rows: number;
  toCreate: number;
  duplicates: number;
  repeated: number;
  errors: number;
  /** Tipos del archivo que el negocio no tiene. */
  unknownTypes: string[];
  details: CustomerImportRow[];
}

export interface CustomerImportResult {
  created: number;
  skipped: number;
  errors: CustomerImportRow[];
  skippedRows: CustomerImportRow[];
  createdTypes: string[];
}

/** La lista de difusion creada con los clientes elegidos, para seguir en Plantillas. */
export interface CustomerBroadcastList {
  listId: string;
  name: string;
  /** La etiqueta "Lista: ..." con la que se segmenta. */
  tag: string;
  channelId: string;
  selected: number;
  contacts: number;
  newChats: number;
  withoutPhone: number;
  withoutWhatsapp: number;
  unavailable: number;
}

export interface CustomersFromChats {
  creados: number;
  yaEstaban: number;
  sinTelefono: number;
  noDisponibles: number;
}

// ---------- Recepcion de proveedor (spec recepcion-de-proveedor.md) ----------

/** Una sede donde quien entra puede recibir proveedor (REC-03). */
export interface SedeDeRecepcion {
  sede: string;
  sedeName: string;
}

/** Donde recibe quien entra; administra = recibe en cualquier sede habilitada. */
export interface MisSedesDeRecepcion {
  sedes: SedeDeRecepcion[];
  administra: boolean;
}

/** Lo que se manda al crear o cambiar un proveedor (REC-02). */
export interface ProveedorParaGuardar {
  name: string;
  nit: string | null;
  posCode: string | null;
  enabled: boolean;
}

export interface ProveedorDeRecepcion {
  id: string;
  name: string;
  nit: string | null;
  posCode: string | null;
  enabled: boolean;
}

/** Un insumo del maestro como se recibe: unidad de la factura, del POS y su factor (REC-01). */
export interface InsumoDeRecepcion {
  id: string;
  name: string;
  origin: string | null;
  invoiceUnit: string | null;
  posUnit: string | null;
  factor: number | null;
  weighed: boolean;
  enabled: boolean;
}

export type EstadoDeRecepcion = "POR_REVISAR" | "RECIBIDA" | "REGISTRADA" | "ANULADA";
export type LecturaDeRecepcion = "LEIDA" | "NO_LEIDA";

export interface LineaDeRecepcion {
  id: string;
  position: number;
  /** Lo que se leyo de la factura; null en una linea escrita a mano. */
  readDescription: string | null;
  readQuantity: number | null;
  readUnit: string | null;
  readUnitPrice: number | null;
  proposedItemId: string | null;
  itemId: string | null;
  itemName: string | null;
  invoiceUnit: string | null;
  posUnit: string | null;
  weighed: boolean;
  quantity: number | null;
  unitPrice: number | null;
  /** La cantidad en la unidad del POS; null si falta el insumo o su factor. */
  posQuantity: number | null;
  correctedByName: string | null;
  correctedAt: string | null;
  /** Por que la linea necesita atencion; null si esta lista. */
  attention: string | null;
  /** El codigo del insumo en el POS (pos_ref del maestro); null si se busca por nombre. */
  posCode: string | null;
  /** El costo de una unidad del POS: el precio de la factura repartido por el factor (REC-13). */
  posUnitCost: number | null;
}

/** La compra ya digitada en el POS (REC-14) y su soporte en PDF (REC-15). */
export interface RegistroDeRecepcionEnElPos {
  posNumber: string;
  slipUrl: string | null;
  slipMime: string;
  registeredByName: string | null;
  registeredAt: string;
  /** null si el soporte no se pudo armar al registrar: se pide aparte. */
  supportUrl: string | null;
}

export interface RecepcionDeProveedor {
  id: string;
  sede: string;
  sedeName: string;
  status: EstadoDeRecepcion;
  reading: LecturaDeRecepcion;
  /** Enlace temporal a la foto o el PDF; null en la lista de recientes. */
  invoiceUrl: string | null;
  invoiceMime: string | null;
  supplier: ProveedorDeRecepcion | null;
  readSupplier: string | null;
  readNit: string | null;
  invoiceNumber: string | null;
  invoiceDate: string | null;
  createdByName: string | null;
  createdAt: string;
  receivedByName: string | null;
  receivedAt: string | null;
  voidedByName: string | null;
  voidedAt: string | null;
  voidReason: string | null;
  lines: LineaDeRecepcion[];
  /** Lo que falta para recibir, en palabras. Vacio = se puede recibir. */
  missing: string[];
  /** Solo en una registrada en el POS, y no en la lista de recientes. */
  posEntry: RegistroDeRecepcionEnElPos | null;
}

/** El encabezado de la factura, como se corrige. */
export interface FacturaDeRecepcion {
  supplierId: string | null;
  invoiceNumber: string | null;
  /** AAAA-MM-DD. */
  invoiceDate: string | null;
}

/** Una linea como se escribe o corrige. */
export interface LineaParaRecepcion {
  itemId: string | null;
  quantity: number | null;
  unitPrice: number | null;
}

// ---------------------------------------------------------------- flota (V346)

export type DuenoDeDocumento = "VEHICULO" | "CONDUCTOR";

export type TipoDeDocumentoDeFlota =
  | "SOAT"
  | "REVISION_TECNICOMECANICA"
  | "TARJETA_OPERACION"
  | "POLIZA_CONTRACTUAL"
  | "POLIZA_EXTRACONTRACTUAL"
  | "LICENCIA_TRANSITO"
  | "LICENCIA_CONDUCCION"
  | "EXAMEN_MEDICO"
  | "CURSO_SEGURIDAD_VIAL"
  | "CEDULA"
  | "CERTIFICADO_GPS"
  | "SOPORTE_COMBUSTIBLE"
  | "CURSO"
  | "CARNE_CURSO"
  | FotoDeFlota
  | "OTRO";

/** Las fotos son documentos sin datos: solo el archivo, y una de cada una. */
export type FotoDeFlota =
  | "FOTO_FRONTAL"
  | "FOTO_TRASERA"
  | "FOTO_IZQUIERDA"
  | "FOTO_DERECHA"
  | "FOTO_INTERIOR"
  | "FOTO_PLACA"
  | "FOTO_CONDUCTOR";

export type CategoriaDeDocumento =
  | "DOCUMENTOS_PERSONALES"
  | "AFILIACIONES"
  | "CURSOS"
  | "EXAMENES"
  | "CONTRATO"
  | "SEGURIDAD_SOCIAL"
  | "HOJA_DE_VIDA"
  | "RESIDENCIA";

export interface VehiculoInput {
  placa: string;
  numeroInterno: string | null;
  marca: string | null;
  linea: string | null;
  modelo: number;
  clase: string | null;
  color: string | null;
  combustible: string | null;
  pasajeros: number;
  numeroMotor: string | null;
  numeroChasis: string | null;
  propiedad: "PROPIO" | "AFILIADO" | "TERCERO";
  propietario: string | null;
  propietarioDocumento: string | null;
  kilometraje: number;
  estado: "DISPONIBLE" | "EN_SERVICIO" | "MANTENIMIENTO" | "SUSPENDIDO" | "RETIRADO";
  notas: string | null;
  version: string | null;
  servicio: "PUBLICO" | "PARTICULAR" | "OFICIAL" | "DIPLOMATICO" | null;
  /** PARTICULAR no necesita polizas ni tarjeta de operacion. */
  uso: "EMPRESA" | "PARTICULAR";
  numeroSerie: string | null;
  cilindraje: number | null;
  carroceria: string | null;
  ejes: number | null;
  pesoBruto: number | null;
  capacidadCarga: number | null;
  licenciaTransito: string | null;
  licenciaTransitoFecha: string | null;
  fechaMatricula: string | null;
  organismoTransito: string | null;
  empresaAfiliada: string | null;
  empresaAfiliadaNit: string | null;
}

export interface Vehiculo extends VehiculoInput {
  id: string;
}

export interface ConductorInput {
  tipoDocumento: "CC" | "CE" | "PPT" | "PA";
  documento: string;
  nombres: string;
  apellidos: string;
  telefono: string | null;
  correo: string | null;
  direccion: string | null;
  ciudad: string | null;
  fechaNacimiento: string | null;
  eps: string | null;
  arl: string | null;
  contactoEmergencia: string | null;
  telefonoEmergencia: string | null;
  fechaIngreso: string | null;
  estado: "ACTIVO" | "SUSPENDIDO" | "INACTIVO";
  notas: string | null;
}

export interface Conductor extends ConductorInput {
  id: string;
}

/** Los datos que se pueden corregir de un documento; el archivo no cambia. */
export interface DocumentoDeFlotaInput {
  tipo: TipoDeDocumentoDeFlota;
  /** Solo en OTRO y en los cursos: como se llama. */
  nombre: string | null;
  numero: string | null;
  entidad: string | null;
  expedido: string | null;
  vence: string | null;
  /** En pesos; solo en las polizas. */
  cobertura: number | null;
  notas: string | null;
  categoriasLicencia: string[];
  /** Solo en los del conductor. */
  categoria: CategoriaDeDocumento | null;
}

export interface DocumentoDeFlota extends Omit<DocumentoDeFlotaInput, "nombre"> {
  id: string;
  duenoId: string;
  etiqueta: string;
  archivoNombre: string | null;
  conArchivo: boolean;
}

/** Que conductor maneja que vehiculo. Sin `hasta` sigue vigente. */
export interface AsignacionDeFlota {
  id: string;
  vehiculoId: string;
  conductorId: string;
  desde: string;
  hasta: string | null;
  notas: string | null;
}

/** Lo que necesita atencion hoy. Sin vence ni dias cuando el documento falta. */
export interface AvisoDeFlota {
  dueno: DuenoDeDocumento;
  duenoId: string;
  duenoNombre: string;
  tipo: TipoDeDocumentoDeFlota;
  documento: string;
  vence: string | null;
  dias: number | null;
  estado: "VENCIDO" | "FALTA" | "POR_VENCER";
}

export type ListaDeFlota = "GPS" | "COMBUSTIBLE" | "CURSO";

/** Un elemento de las listas del negocio. No se borra, se apaga. */
export interface ElementoDeCatalogo {
  id: string;
  clase: ListaDeFlota;
  nombre: string;
  codigo: string | null;
  descripcion: string | null;
  /** Solo de un curso: cada cuanto se repite. null si no vence. */
  meses: number | null;
  /** Solo de un curso: si ademas del certificado da carne. */
  conCarne: boolean;
  activo: boolean;
  orden: number;
}

export type ClaseDeEquipo = "GPS" | "COMBUSTIBLE";

export interface EquipoInput {
  tiene: "SI" | "NO" | "NO_APLICA";
  tipoId: string | null;
  estado: "ACTIVO" | "INACTIVO" | "EN_REVISION" | "SUSPENDIDO" | "PERDIDO" | "EN_TRAMITE";
  /** El IMEI del GPS o el numero del tag, chip o tarjeta. */
  numero: string | null;
  /** Cuando se instalo o se activo. */
  desde: string | null;
  observaciones: string | null;
  /** Solo del GPS. */
  proveedor: string | null;
  plataforma: string | null;
  /** Solo del combustible. */
  placaAsociada: string | null;
  cuenta: string | null;
  centroCosto: string | null;
  combustible: "CORRIENTE" | "DIESEL" | "GNV" | "ELECTRICO" | "MIXTO" | null;
  limiteMensual: number | null;
  limiteTanqueo: number | null;
}

/** El GPS de un vehiculo o el medio con el que paga el combustible. */
export interface EquipoDeFlota extends EquipoInput {
  vehiculoId: string;
  clase: ClaseDeEquipo;
}

export type TipoDeMantenimiento =
  | "REVISION_PREVENTIVA"
  | "CAMBIO_ACEITE"
  | "FILTROS"
  | "LLANTAS"
  | "FRENOS"
  | "SUSPENSION"
  | "REFRIGERANTE"
  | "ALINEACION"
  | "REVISION_TECNICOMECANICA"
  | "OTRO";

export interface MantenimientoInput {
  vehiculoId: string;
  fecha: string;
  tipo: TipoDeMantenimiento;
  kilometraje: number | null;
  /** En pesos. */
  costo: number | null;
  taller: string | null;
  observaciones: string | null;
  /** Sin ella, la revision preventiva queda para dentro de dos meses. */
  proximaFecha: string | null;
  proximoKilometraje: number | null;
}

/** Un mantenimiento que ya se hizo, y cuando toca otra vez. */
export interface Mantenimiento extends MantenimientoInput {
  id: string;
}

/** Un vehiculo al que le toca mantenimiento, por fecha o por kilometraje. */
export interface AvisoDeMantenimiento {
  vehiculoId: string;
  placa: string;
  mantenimientoId: string;
  tipo: TipoDeMantenimiento;
  mantenimiento: string;
  proximaFecha: string | null;
  proximoKilometraje: number | null;
  /** Los que quedan; negativo si ya paso. */
  dias: number | null;
  kilometros: number | null;
  estado: "VENCIDO" | "PROXIMO";
}

/** Quien contrata el transporte. No es el cliente de la tienda. */
export interface ClienteDeTransporteInput {
  tipoDocumento: "NIT" | "CEDULA" | "PASAPORTE";
  documento: string;
  nombre: string;
  persona: "JURIDICA" | "NATURAL";
  ciudad: string | null;
  direccion: string | null;
  telefono: string | null;
  correo: string | null;
  /** Con quien se coordina la operacion. */
  contacto: string | null;
  contactoTelefono: string | null;
  notas: string | null;
  activo: boolean;
}
export interface ClienteDeTransporte extends ClienteDeTransporteInput {
  id: string;
}

export type TipoDeContrato = "EMPRESARIAL" | "ESCOLAR" | "GRUPO_ESPECIFICO" | "TURISMO" | "OCASIONAL";

export interface ContratoInput {
  clienteId: string;
  numero: string;
  tipo: TipoDeContrato;
  origen: string;
  destino: string;
  ruta: string | null;
  desde: string;
  /** null si no tiene fin. */
  hasta: string | null;
  horario: string | null;
  descripcion: string | null;
  observaciones: string | null;
  /** VENCIDO lo calcula el backend: es uno activo que ya paso su fecha. */
  estado: "ACTIVO" | "INACTIVO" | "COMPLETADO" | "VENCIDO";
}
export interface Contrato extends ContratoInput {
  id: string;
  /** Los ids de sus vehiculos. */
  vehiculos: string[];
}

export type ExigenciaDeServicio = "GPS" | "GPS_ESPECIFICO" | "COMBUSTIBLE" | "CURSO" | "CURSO_ESPECIFICO";

/** Lo que se exige para un servicio. Es de un cliente, de un contrato o de un tipo de servicio: solo uno viene. */
export interface RequisitoInput {
  clienteId: string | null;
  contratoId: string | null;
  tipoServicio: TipoDeContrato | null;
  exige: ExigenciaDeServicio;
  /** El curso o el tipo de GPS, si pide uno en particular. */
  elementoId: string | null;
  /** Si no, solo advierte. */
  bloquea: boolean;
  mensaje: string | null;
  activo: boolean;
}
export interface RequisitoDeServicio extends RequisitoInput {
  id: string;
}

/** Un vehiculo de un contrato al que le falta algo de lo que se exige. */
export interface FaltaDeContrato {
  vehiculoId: string;
  requisito: RequisitoDeServicio;
}

export type EstadoDeServicio = "PLANIFICADO" | "ASIGNADO" | "EN_CURSO" | "COMPLETADO" | "CANCELADO";
export type CombustibleDeServicio = "GASOLINA" | "DIESEL" | "GAS" | "ELECTRICO";

export interface ServicioInput {
  contratoId: string;
  fecha: string;
  /** "07:00"; el backend las devuelve con segundos. */
  horaSalida: string;
  /** Si es antes que la salida, termina al dia siguiente. */
  horaFin: string | null;
  origen: string;
  origenDireccion: string | null;
  destino: string;
  destinoDireccion: string | null;
  ruta: string | null;
  pasajeros: number | null;
  pasajerosDescripcion: string | null;
  observaciones: string | null;
  vehiculoId: string | null;
  conductorId: string | null;
  /** Quien programa ya vio lo que no se cumple y lo asigna asi. */
  acepta: boolean;
}

/** Lo minimo para programar: no hace falta permiso sobre las fichas completas. */
export interface VehiculoDeServicio {
  id: string;
  placa: string;
  numeroInterno: string | null;
  nombre: string;
}
export interface ConductorDeServicio {
  id: string;
  nombre: string;
  documento: string;
}
export interface ContratoDeServicio {
  id: string;
  numero: string;
  tipo: TipoDeContrato;
  cliente: string;
  clienteDocumento: string;
  origen: string;
  destino: string;
  ruta: string | null;
  desde: string;
  hasta: string | null;
  horario: string | null;
  vehiculos: string[];
}
export interface OpcionesDeServicio {
  contratos: ContratoDeServicio[];
  vehiculos: VehiculoDeServicio[];
  conductores: ConductorDeServicio[];
}

/** Un viaje de un contrato: lo planeado, y despues como empezo y como termino. */
export interface Servicio extends Omit<ServicioInput, "vehiculoId" | "conductorId" | "acepta"> {
  id: string;
  numero: string;
  estado: EstadoDeServicio;
  contrato: string;
  cliente: string;
  contacto: string;
  contactoTelefono: string | null;
  vehiculo: VehiculoDeServicio | null;
  conductor: ConductorDeServicio | null;
  /** Si salio de una asignacion mensual. */
  mensualId: string | null;
  preoperacional: { id: string; fecha: string; resultado: ResultadoDePreoperacional; kilometraje: number | null } | null;
  inicio: { cuando: string; kilometraje: number; combustible: CombustibleDeServicio; notas: string | null } | null;
  cierre: (Omit<CierreInput, "galones"> & { cuando: string; galones: number | null }) | null;
}

export interface CierreInput {
  kilometraje: number;
  galones: number | null;
  origen: string;
  origenDetalle: string | null;
  destino: string;
  destinoDetalle: string | null;
  recibe: string;
  recibeDocumento: string;
  notas: string | null;
}

export interface AgendaDeConductor {
  /** null si ninguna ficha de conductor tiene el correo de quien entra. */
  conductor: string | null;
  servicios: Servicio[];
}

/** Algo que se reviso antes de asignar. */
export interface PuntoDeRevision {
  mensaje: string;
  cumple: boolean;
  bloquea: boolean;
}

/** Un vehiculo fijo para un contrato todo un mes. */
export interface AsignacionMensualInput {
  contratoId: string;
  vehiculoId: string;
  conductorId: string | null;
  /** Su primer dia: "2026-12-01". */
  mes: string;
  /** De la semana, de 1 (lunes) a 7 (domingo). */
  dias: number[];
  horaSalida: string;
  horaFin: string | null;
  sinFestivos: boolean;
  notas: string | null;
  acepta: boolean;
}
export interface AsignacionMensual extends Omit<AsignacionMensualInput, "acepta"> {
  id: string;
}

export type EstadoDePunto = "BUENO" | "MALO" | "NO_APLICA";
export type ResultadoDePreoperacional = "APTO" | "APTO_CON_OBSERVACIONES" | "NO_APTO";
export type NivelDeCombustible = "VACIO" | "CUARTO" | "MEDIO" | "TRES_CUARTOS" | "LLENO";

/** Que se revisa en un preoperacional. Lo manda el backend: es el mismo en el panel y en el enlace. */
export interface FormatoPreoperacional {
  codigo: string;
  partes: {
    clave: string;
    nombre: string;
    /** `pideFecha`: para estar bueno hay que decir hasta cuando sirve (el extintor). */
    puntos: { clave: string; nombre: string; pideFecha: boolean }[];
  }[];
}

/** Uno en la lista, sin sus puntos. */
export interface ResumenDePreoperacional {
  id: string;
  vehiculoId: string;
  /** null si lo hizo un tercero con un enlace. */
  conductorId: string | null;
  fecha: string;
  kilometraje: number | null;
  resultado: ResultadoDePreoperacional;
  malos: number;
  inspector: string;
  porEnlace: boolean;
  creado: string;
}

export interface Preoperacional extends Omit<ResumenDePreoperacional, "malos"> {
  combustible: NivelDeCombustible;
  observaciones: string | null;
  inspectorDocumento: string;
  /** Las direcciones de la firma y las fotos sirven unos minutos. */
  firma: string;
  respuestas: {
    clave: string;
    parte: string;
    punto: string;
    estado: EstadoDePunto;
    nota: string | null;
    vence: string | null;
    foto: string | null;
  }[];
}

export interface EnlaceDePreoperacionalInput {
  vehiculoId: string;
  horas: number;
  destinatario: string | null;
  contacto: string | null;
  notas: string | null;
}

export interface EnlaceDePreoperacional extends Omit<EnlaceDePreoperacionalInput, "horas"> {
  id: string;
  vence: string;
  creado: string;
  /** El que se hizo con el; null mientras no se use. */
  preoperacionalId: string | null;
  /** Solo al crearlo: despues no hay como volver a verlo. */
  token: string | null;
}

/** Lo que ve quien abre el enlace, sin cuenta. */
export interface PaginaDePreoperacional {
  negocio: string;
  placa: string;
  vehiculo: string;
  destinatario: string | null;
  vence: string;
  formato: FormatoPreoperacional;
}
