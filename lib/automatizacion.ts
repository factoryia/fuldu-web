import type { AutomationBodyParam, AutomationSendRow, ContactExclusionRow, ExclusionScope } from "@/types";

/**
 * La automatizacion de plantillas en palabras de la pantalla.
 *
 * El backend manda estados y motivos como codigos; la frase se arma aqui, en
 * un solo sitio. Si falta una entrada se ensena el codigo en crudo: mejor eso
 * que inventarle un significado.
 */

// "ACCEPTED" es que la API de Meta recibio el mensaje, no que le llego al
// cliente: eso lo dice despues ESTADO_EN_META. La frase no puede prometer mas.
export const ESTADO_DE_ENVIO: Record<string, string> = {
  POSTPONED: "Pospuesto para otro dia",
  SCHEDULED: "Programado",
  CLAIMED: "Preparando el envio",
  SENDING: "Enviando",
  ACCEPTED: "Enviado a Meta",
  REJECTED: "Meta lo rechazo",
  AMBIGUOUS: "Resultado desconocido (no se reenvia)",
  SKIPPED: "No se envio",
  // No espera nada: no salio y no va a salir solo. Queda para que alguien lo mire.
  REVIEW: "No se envio: necesita revision",
};

/** Lo que Meta conto despues por su webhook de estados. */
export const ESTADO_EN_META: Record<string, string> = {
  SENT: "Meta lo envio",
  DELIVERED: "Entregado al cliente",
  READ: "Leido por el cliente",
  FAILED: "Meta no pudo entregarlo",
};

export const MOTIVO: Record<string, string> = {
  SIN_PERMISO_DE_CONTACTO: "No habia aceptado recibir el seguimiento",
  EXCLUSION_VIGENTE: "Pidio no recibir estos mensajes",
  MARKETING_META: "Bloqueo los mensajes publicitarios en WhatsApp",
  SOSPECHA_DE_BAJA: "Posible baja pendiente de revisar",
  CITA_FUTURA_REGISTRADA: "Ya tiene una cita agendada",
  CITA_HISTORICA_SIN_CERRAR: "Tiene una cita pasada sin cerrar: no se sabe si ocurrio",
  CITA_IDENTIDAD_DUDOSA: "Hay una cita que podria ser de este contacto",
  SEGUIMIENTO_SIN_CITA: "Tiene la etiqueta Seguimiento pero ninguna cita suya",
  ERROR_CONSULTA_CITAS: "No se pudieron consultar sus citas",
  RESPONDIO: "El cliente respondio",
  PRIMER_ENVIO_FALLIDO: "El primer mensaje fallo en Meta",
  PRIMER_ENVIO_NO_ENTREGADO: "Meta no confirmo que el primer mensaje se entregara",
  CONVERSACION_ACTIVA: "El cliente estaba escribiendo: se intenta otro dia",
  ATENDIDA_POR_PERSONA: "Una persona atiende la conversacion",
  RETOMADA_SIN_ACTIVIDAD: "El agente volvio solo tras un apagado y nadie ha escrito desde entonces",
  PIDIO_PERSONA: "Pidio hablar con una persona",
  PERSONA_RECIENTE: "Alguien del equipo respondio desde el celular hace poco",
  ETIQUETA_RETIRADA: "Ya no tiene las etiquetas necesarias",
  SIN_SIMULACION_VALIDA: "No tiene una simulacion de los ultimos 7 dias",
  ARCHIVADA: "La conversacion esta archivada",
  CANAL_NO_ADMITIDO: "La conversacion no es de WhatsApp por Meta",
  NUMERO_FUERA_DE_LA_CUENTA: "La conversacion es de otro numero de WhatsApp",
  CONSENTIMIENTO_DE_DATOS_RECHAZADO: "No autorizo el tratamiento de sus datos",
  VENTANA_VENCIDA: "Paso la hora de envio sin que pudiera salir",
  SIMULACION_VENCIDA: "La simulacion tiene mas de 7 dias",
  RECLAMO_ABANDONADO: "El envio se interrumpio antes de salir",
  SIN_CONFIRMACION: "Meta no confirmo el resultado: no se reenvia",
  REVALIDACION_EN_LA_BASE: "Algo cambio justo antes de enviarlo",
  PERMISO_REVOCADO: "Retiro el permiso",
  CONVERSACION_NO_ENCONTRADA: "La conversacion ya no existe",
};

export const ESTADO_DE_PERMISO: Record<string, string> = {
  NOT_ASKED_WINDOW: "No se pregunto: habian pasado 24 h desde su ultimo mensaje",
  ASK_CLAIMED: "Preparando la pregunta",
  ASK_SENDING: "Enviando la pregunta",
  ASKED: "Pregunta enviada, sin respuesta",
  ASK_AMBIGUOUS: "No se sabe si la pregunta salio",
  ASK_REJECTED: "Meta rechazo la pregunta",
  ASK_FAILED: "Meta no pudo entregar la pregunta",
  NOT_SENT: "La pregunta no se envio",
  GRANTED: "Acepto",
  DECLINED: "No acepto",
  EXPIRED: "Vencido",
  REVOKED: "Retiro el permiso",
  CANCELLED: "Pregunta cancelada",
};

/** Quien retiro un permiso o cancelo una pregunta. */
export const ORIGEN_DEL_CAMBIO: Record<string, string> = {
  CONTACT_BUTTON_NO: "Pulso el boton de no",
  CONTACT_BUTTON_NO_OTRA_PREGUNTA: "Dijo que no en otra pregunta",
  EXCLUSION: "Pidio no recibir mensajes",
  PROVIDER_STOP: "Bloqueo los mensajes publicitarios en WhatsApp",
};

export const ALCANCE: Record<ExclusionScope, string> = {
  AUTOMATION: "Solo este seguimiento",
  AUTOMATED: "Ningun mensaje automatico",
  MARKETING: "Ninguna publicidad ni oferta",
  ALL_WHATSAPP: "Ningun mensaje que inicie el negocio por WhatsApp",
};

export const ESTADO_DE_EXCLUSION: Record<ContactExclusionRow["status"], string> = {
  SUSPECTED: "Posible baja, por revisar",
  CONFIRMED: "Baja confirmada",
  DISMISSED: "Descartada",
  REVOKED: "Anulada",
};

/** Como esta una plantilla en Meta, para la lista donde se elige. */
export const ESTADO_DE_PLANTILLA: Record<string, string> = {
  APPROVED: "aprobada",
  PENDING: "en revision en Meta",
  REJECTED: "rechazada por Meta",
  PAUSED: "pausada por Meta",
  DISABLED: "desactivada por Meta",
  UNKNOWN: "estado desconocido",
};

export function etiqueta(mapa: Record<string, string>, codigo: string | null | undefined): string {
  if (!codigo) return "";
  return mapa[codigo] ?? codigo;
}

/** Que hace la persona con una exclusion, segun su estado. */
export function accionesDeExclusion(e: Pick<ContactExclusionRow, "status">): ("confirmar" | "descartar" | "revocar")[] {
  if (e.status === "SUSPECTED") return ["confirmar", "descartar"];
  if (e.status === "CONFIRMED") return ["revocar"];
  return [];
}

/**
 * Un envio que no salio y no va a salir solo: espera que alguien lo mire y
 * anote que hizo. Es la misma condicion que ofrece "Anotar" en el historial.
 */
export function esperaRevision(e: Pick<AutomationSendRow, "status" | "reviewedAt">): boolean {
  return (e.status === "REVIEW" || e.status === "AMBIGUOUS") && !e.reviewedAt;
}

/** Una baja que alguien tiene que confirmar o descartar. */
export function esPosibleBaja(e: Pick<ContactExclusionRow, "status">): boolean {
  return accionesDeExclusion(e).includes("confirmar");
}

const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

export interface ConfiguracionDelFormulario {
  templateName: string;
  templateLanguage: string;
  bodyParam: AutomationBodyParam;
  nameFallback: string;
  optOutButtonIndex: string;
  firstSendAt: string;
  followUpAt: string;
  requiredTags: string[];
  reservedTag: string;
  agentId: string;
}

/** Los errores por campo; vacio si se puede enviar al backend (que vuelve a validar). */
export function validarConfiguracion(c: ConfiguracionDelFormulario): Record<string, string> {
  const e: Record<string, string> = {};
  if (!c.templateName.trim()) e.templateName = "Elige la plantilla que se envia";
  if (!c.templateLanguage.trim()) e.templateLanguage = "Falta el idioma";
  if (!HORA.test(c.firstSendAt)) e.firstSendAt = "Escribe la hora en formato 24 h, por ejemplo 19:30";
  if (!HORA.test(c.followUpAt)) e.followUpAt = "Escribe la hora en formato 24 h, por ejemplo 08:00";
  if (c.bodyParam === "CONTACT_NAME" && !c.nameFallback.trim()) {
    e.nameFallback = "Escribe que poner cuando no conocemos el nombre";
  }
  if (c.optOutButtonIndex.trim() && !/^[0-9]$/.test(c.optOutButtonIndex.trim())) {
    e.optOutButtonIndex = "Escribe un numero de 0 a 9";
  }
  if (!c.reservedTag) e.reservedTag = "Elige la etiqueta de simulacion completada";
  if (c.reservedTag && c.requiredTags.includes(c.reservedTag)) {
    e.requiredTags = "Quita de esta lista la etiqueta de simulacion completada";
  }
  if (!c.agentId) e.agentId = "Elige el agente de Crea Patrimonio";
  return e;
}

export interface TextosDelFormulario {
  questionText: string;
  yesLabel: string;
  noLabel: string;
  ackYes: string;
  ackNo: string;
  optOutAck: string;
  validityDays: string;
  askExpiryDays: string;
  legalReference: string;
}

/** Los mismos limites que el backend y que Meta (un boton tiene hasta 20 caracteres). */
export function validarTextos(t: TextosDelFormulario): Record<string, string> {
  const e: Record<string, string> = {};
  if (!t.questionText.trim()) e.questionText = "Escribe la pregunta";
  if (t.questionText.length > 1024) e.questionText = "Hasta 1024 caracteres";
  for (const k of ["yesLabel", "noLabel"] as const) {
    const v = t[k].trim();
    if (!v) e[k] = "Obligatorio";
    else if (v.length > 20) e[k] = "Hasta 20 caracteres (limite de WhatsApp)";
  }
  if (!e.yesLabel && !e.noLabel && t.yesLabel.trim() === t.noLabel.trim()) {
    e.noLabel = "Los dos botones no pueden decir lo mismo";
  }
  for (const k of ["ackYes", "ackNo", "optOutAck"] as const) {
    if (!t[k].trim()) e[k] = "Obligatorio";
  }
  const vigencia = Number(t.validityDays);
  if (!Number.isInteger(vigencia) || vigencia < 1 || vigencia > 730) e.validityDays = "De 1 a 730 dias";
  const vence = Number(t.askExpiryDays);
  if (!Number.isInteger(vence) || vence < 1 || vence > 30) e.askExpiryDays = "De 1 a 30 dias";
  return e;
}
