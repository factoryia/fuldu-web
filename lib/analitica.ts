/**
 * Las palabras y los formatos de la analitica de la Fase 3.
 *
 * El backend manda codigos (CONTESTADA, NEWER_MESSAGE, AUTO_CLOSE...); aqui se
 * dicen como los entiende quien atiende el negocio. Un codigo que no este en
 * la lista se muestra tal cual: mejor un codigo que un hueco.
 */
import type { AttentionGroup } from "@/types";

export const PERIODOS_DE_ANALITICA = [7, 30, 90] as const;

/** Los grupos en el orden en que se leen: lo que salio bien, lo que no le tocaba, lo que fallo. */
export const GRUPOS: { grupo: AttentionGroup; nombre: string; detalle: string }[] = [
  { grupo: "CONTESTADA", nombre: "Contestadas", detalle: "El agente contesto al cliente." },
  {
    grupo: "OTRA_RESPUESTA",
    nombre: "Respuesta automatica",
    detalle: "Salio otra respuesta: el aviso de datos o la cotizacion del carrito.",
  },
  {
    grupo: "ABSORBIDA",
    nombre: "Unidas a otro mensaje",
    detalle: "El cliente siguio escribiendo y se contesto todo junto en la atencion siguiente.",
  },
  {
    grupo: "NO_LE_TOCABA",
    nombre: "No le tocaba al agente",
    detalle: "Agente apagado, asignada a una persona, mensaje automatico o en manos de una automatizacion.",
  },
  { grupo: "SIN_AGENTE", nombre: "Sin agente", detalle: "No habia un agente configurado para contestar." },
  { grupo: "SIN_CUPO", nombre: "Sin cupo de IA", detalle: "Se acabo el cupo de IA del negocio." },
  { grupo: "FALLO", nombre: "Fallaron", detalle: "Habia que contestar y no salio la respuesta." },
  { grupo: "INTERRUMPIDA", nombre: "Interrumpidas", detalle: "Un error corto la atencion o quedo abandonada." },
  { grupo: "VENCIDA", nombre: "Vencidas", detalle: "El mensaje espero demasiado y ya no se contesto." },
  { grupo: "SIN_MOTIVO", nombre: "Sin respuesta ni motivo", detalle: "Termino sin contestar y sin motivo anotado." },
  { grupo: "EN_CURSO", nombre: "En curso", detalle: "Todavia no termina." },
  { grupo: "EQUIPO", nombre: "Equipo", detalle: "Mensajes del equipo con su asistente: no son clientes." },
];

export function nombreDeGrupo(grupo: string): string {
  return GRUPOS.find((g) => g.grupo === grupo)?.nombre ?? grupo;
}

/** Los grupos que cuentan en el denominador de la tasa de respuesta (igual que el backend). */
export const GRUPOS_QUE_LE_TOCABAN: AttentionGroup[] = [
  "CONTESTADA",
  "SIN_CUPO",
  "FALLO",
  "INTERRUMPIDA",
  "VENCIDA",
  "SIN_MOTIVO",
];

const MOTIVOS: Record<string, string> = {
  DAILY_SUMMARY_REPLY: "Respuesta al resumen diario",
  HANDLED_BY_AUTOMATION: "Lo atendio una automatizacion",
  CHANNEL_AGENT_OFF: "Agente apagado en el canal",
  TEAM_MEMBER: "Es del equipo",
  CONVERSATION_AGENT_OFF: "Agente apagado en el chat",
  ASSIGNED_TO_PERSON: "Asignado a una persona",
  BUSINESS_APP_PAUSE: "Pausa por respuesta desde el celular",
  AUTOMATED_MESSAGE: "Mensaje automatico del contacto",
  CONSENT_NOTICE: "Aviso de tratamiento de datos",
  CONSENT_DECLINED: "No acepto el tratamiento de datos",
  CART_QUOTED: "Carrito cotizado",
  AI_QUOTA_EXHAUSTED: "Sin cupo de IA",
  NEWER_MESSAGE: "Llego otro mensaje despues",
  TURN_TAKEN_OVER: "Otra atencion tomo el turno",
  PENDING_EXPIRED: "Espero demasiado",
  NO_AGENT_MODULE: "Sin el modulo de agentes",
  NO_AUTO_REPLY_AGENTS: "Ningun agente contesta solo",
  NO_AGENT_FOR_CHANNEL: "Ningun agente para el canal",
  ROUTER_EMPTY: "El enrutador no eligio agente",
  FALLBACK_SILENT: "El asistente basico no contesto",
  ASSISTANT_SILENT: "El asistente no contesto",
  EMPTY_REPLY: "Respuesta vacia",
  CONTEXT_MISMATCH: "Datos de la atencion que no cuadraban",
  EXCEPTION: "Error inesperado",
  SEND_FAILED: "No se pudo enviar",
  SEND_UNCERTAIN: "Envio sin confirmar",
  SEND_BLOCKED: "Envio bloqueado por el canal",
  CHANNEL_UNAVAILABLE: "Canal no disponible",
  META_PAYMENT_MISSING: "Falta el medio de pago en Meta",
  TOOL_REJECTED: "Herramienta rechazada",
  ABANDONED: "Abandonada (se reinicio el servidor)",
  OTHER: "Otro",
};

export function nombreDeMotivo(motivo: string | null): string {
  if (motivo == null) return "Sin motivo anotado";
  return MOTIVOS[motivo] ?? motivo;
}

const ORIGENES_DE_MENSAJE: Record<string, string> = {
  AI_AGENT: "Agente de IA",
  FALLBACK_ASSISTANT: "Asistente basico",
  DATA_CONSENT: "Aviso de datos",
  CART_QUOTE: "Cotizacion del carrito",
  HUMAN: "Equipo desde mezzi",
  MANUAL_TEMPLATE: "Plantilla enviada a mano",
  API: "API",
  AUTO_CLOSE_FOLLOW_UP: "\"Sigues ahi\" del cierre automatico",
  AUTO_CLOSE_FAREWELL: "Despedida del cierre automatico",
  TEMPLATE_CAMPAIGN: "Campanas",
  TEMPLATE_AUTOMATION: "Automatizaciones de plantillas",
  CONTACT_PERMISSION: "Pedido de permiso al contacto",
  OPT_OUT_ACK: "Confirmacion de baja",
  TEAM_ASSISTANT: "Asistente del equipo",
  TEAM_ASSISTANT_ACTION: "Accion del asistente del equipo",
  DAILY_SUMMARY: "Resumen diario",
  PLATFORM_NOTICE: "Aviso de la plataforma",
  COMMENT_AUTO_REPLY: "Respuesta a comentarios",
  BUSINESS_APP_ECHO: "Equipo desde el celular",
  IMPORT: "Importados",
  ORDER_NOTICE: "Aviso del pedido al cliente",
};

export function nombreDeOrigen(origen: string | null): string {
  if (origen == null) return "Sin dato de quien lo escribio";
  return ORIGENES_DE_MENSAJE[origen] ?? origen;
}

const TRANSICIONES: Record<string, string> = {
  CONVERSATION_REOPENED: "Reabiertas",
  CONVERSATION_CLOSED: "Cerradas",
  CONVERSATION_HANDOFF: "Pasadas a una persona",
};

export function nombreDeTransicion(tipo: string): string {
  return TRANSICIONES[tipo] ?? tipo;
}

const ORIGENES_DE_TRANSICION: Record<string, string> = {
  MANUAL: "a mano",
  AGENT: "por el agente",
  RULE: "por una regla",
  INBOUND: "porque escribio el cliente",
  OUTBOUND: "por un envio",
  AUTO_CLOSE: "por el cierre automatico",
  DEACTIVATION: "por abandono",
  PAYMENT_PROVIDER: "por la pasarela",
  IMPORT: "por importacion",
  SYSTEM: "por el sistema",
};

export function nombreDeOrigenDeTransicion(origen: string): string {
  return ORIGENES_DE_TRANSICION[origen] ?? origen;
}

const PROVEEDORES: Record<string, string> = {
  META: "WhatsApp",
  YCLOUD: "WhatsApp (YCloud)",
  TWILIO: "WhatsApp (Twilio)",
  INSTAGRAM: "Instagram",
  MESSENGER: "Messenger",
  EMAIL: "Correo",
  GMAIL: "Gmail",
  OUTLOOK: "Outlook",
  WEBCHAT: "Chat web",
};

export function nombreDeProveedor(proveedor: string | null): string {
  if (proveedor == null) return "—";
  return PROVEEDORES[proveedor] ?? proveedor;
}

/** Los canales para el filtro: el nombre del proveedor, numerado si hay dos iguales. */
export function nombresDeCanales(canales: { id: string; provider: string }[]): { id: string; nombre: string }[] {
  const vistos = new Map<string, number>();
  const total = new Map<string, number>();
  for (const c of canales) total.set(c.provider, (total.get(c.provider) ?? 0) + 1);
  return canales.map((c) => {
    const n = (vistos.get(c.provider) ?? 0) + 1;
    vistos.set(c.provider, n);
    const base = nombreDeProveedor(c.provider);
    return { id: c.id, nombre: (total.get(c.provider) ?? 0) > 1 ? `${base} ${n}` : base };
  });
}

const ORIGENES_DE_PEDIDO: Record<string, string> = {
  STORE: "Tienda",
  SITE: "Sitio web",
  CHAT: "Chat",
  PANEL: "Panel administrativo",
};

export function nombreDeCanalDeVenta(origen: string | null, proveedor: string | null): string {
  if (origen == null) return "Sin dato de origen";
  const base = ORIGENES_DE_PEDIDO[origen] ?? origen;
  return origen === "CHAT" && proveedor ? `${base} · ${nombreDeProveedor(proveedor)}` : base;
}

const ESTADOS_DE_PEDIDO: Record<string, string> = {
  PENDING: "Pendientes de pago",
  PAID: "Pagados",
  FULFILLED: "Entregados",
  CANCELLED: "Cancelados",
};

export function nombreDeEstadoDePedido(estado: string): string {
  return ESTADOS_DE_PEDIDO[estado] ?? estado;
}

export const MOTIVOS_DE_STOCK: { motivo: string; nombre: string }[] = [
  { motivo: "INITIAL", nombre: "Alta del producto" },
  { motivo: "IMPORT", nombre: "Carga desde Excel" },
  { motivo: "ADJUSTMENT", nombre: "Ajuste a mano" },
  { motivo: "SALE", nombre: "Venta" },
  { motivo: "CANCEL_RESTOCK", nombre: "Devuelto al cancelar" },
  { motivo: "SHORTFALL_FILL", nombre: "Faltante completado" },
  { motivo: "RESTOCK", nombre: "Entrada" },
  { motivo: "WRITE_OFF", nombre: "Salida" },
  { motivo: "COUNT", nombre: "Conteo" },
  { motivo: "TRANSFER_OUT", nombre: "Traslado (sale)" },
  { motivo: "TRANSFER_IN", nombre: "Traslado (entra)" },
  { motivo: "LOCATIONS_SPLIT", nombre: "Paso a ubicaciones" },
  { motivo: "IMPORT_REVERT", nombre: "Importacion revertida" },
];

export function nombreDeMotivoDeStock(motivo: string): string {
  return MOTIVOS_DE_STOCK.find((m) => m.motivo === motivo)?.nombre ?? motivo;
}

const CIERRES_DE_FALTANTE: Record<string, string> = {
  FILLED: "Completados",
  WAIVED: "Perdonados",
  CANCELLED: "Cancelados con el pedido",
};

export function nombreDeCierreDeFaltante(estado: string): string {
  return CIERRES_DE_FALTANTE[estado] ?? estado;
}

/** Una proporcion como porcentaje; "—" sin dato. 0.5 → "50 %", 0.123 → "12,3 %". */
export function porcentaje(proporcion: number | null | undefined): string {
  if (proporcion == null || !Number.isFinite(proporcion)) return "—";
  const p = proporcion * 100;
  const decimales = p !== 0 && Math.abs(p) < 10 ? 1 : 0;
  return `${new Intl.NumberFormat("es-CO", { maximumFractionDigits: decimales }).format(p)} %`;
}

/**
 * Un costo de IA en millonesimas de dolar. Las llamadas cuestan centavos o
 * fracciones: con dos decimales casi todo saldria "US$0,00".
 */
export function formatMicroUsd(micro: number | null | undefined): string {
  if (micro == null) return "—";
  const usd = micro / 1_000_000;
  const decimales = usd !== 0 && Math.abs(usd) < 1 ? 4 : 2;
  return `US$${new Intl.NumberFormat("es-CO", {
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales,
  }).format(usd)}`;
}

/** Milisegundos legibles: "850 ms", "2,3 s". */
export function milisegundos(ms: number | null | undefined): string {
  if (ms == null) return "—";
  if (ms < 1000) return `${Math.round(ms)} ms`;
  return `${new Intl.NumberFormat("es-CO", { maximumFractionDigits: 1 }).format(ms / 1000)} s`;
}

/** Un dia "AAAA-MM-DD" ya decidido en hora de Colombia, en palabras: "6 nov". */
export function diaCorto(dia: string): string {
  const [ano, mes, numero] = dia.split("-").map(Number);
  return new Intl.DateTimeFormat("es", { day: "numeric", month: "short", timeZone: "UTC" }).format(
    Date.UTC(ano, mes - 1, numero, 12),
  );
}

/** Un instante en hora de Colombia: "6 nov, 3:05 p. m.". */
export function fechaYHora(iso: string): string {
  return new Intl.DateTimeFormat("es-CO", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "America/Bogota",
  })
    .format(new Date(iso))
    // Intl separa "p. m." con espacios finos que cambian entre el ICU de Node y el
    // del navegador: sin normalizarlos, un componente de cliente que se pinta en el
    // servidor no hidrata (visto en Importaciones, nov 2026).
    .replace(/\u202f|\u00a0/g, " ");
}

/**
 * Si los datos empiezan dentro del periodo: el aviso que lo dice. null si el
 * periodo entero esta medido.
 */
export function avisoDeCaptura(desde: string | null, periodoDesde: string, que: string): string | null {
  if (desde == null) return `Todavia no hay datos de ${que}.`;
  const dia = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota" }).format(new Date(desde));
  if (dia <= periodoDesde) return null;
  return `Los datos de ${que} empiezan el ${diaCorto(dia)}: los dias anteriores salen sin dato, no en cero.`;
}
