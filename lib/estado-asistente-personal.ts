export const campoPersonal = "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-primary";

export const RUTA_PERSONAL = "/mi-asistente-personal";
export const RUTA_ADMIN_PERSONAL = "/ajustes/asistente/personales";

export function esUuid(value: string) {
  return /^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i.test(value);
}

export function leerCursor(beforeAt: unknown, beforeId: unknown) {
  if (typeof beforeAt === "string" && typeof beforeId === "string" && esUuid(beforeId)
      && /^\d{4}-\d{2}-\d{2}T.+Z$/.test(beforeAt) && Number.isFinite(Date.parse(beforeAt))) {
    return { beforeAt, beforeId };
  }
}

export function telefonoInternacional(value: string) {
  const input = value.trim();
  if (!/^\+?[\d ().-]+$/.test(input)) return null;
  const digits = input.replace(/\D/g, "");
  return /^[1-9]\d{7,14}$/.test(digits) ? "+" + digits : null;
}

export const ESTADO_ASISTENTE: Record<string, string> = {
  ACTIVE: "Activo", SUSPENDED: "Suspendido", REVOKED: "Revocado",
};

export const ESTADO_EJECUCION: Record<string, string> = {
  QUEUED: "Pendiente de procesamiento",
  RUNNING: "Procesando solicitud",
  SENDING: "Enviando respuesta",
  ACCEPTED: "Aceptada por el proveedor",
  FAILED: "No se pudo completar",
  DENIED: "Acceso denegado",
  UNCERTAIN: "Resultado pendiente de verificación",
};

export const ESTADO_ENTREGA: Record<string, string> = {
  sent: "Enviada", delivered: "Entregada", read: "Leída", failed: "Error de entrega",
};

export const NOMBRES_HERRAMIENTAS: Record<string, string> = {
  consultar_conocimiento: "Consultar el conocimiento del negocio",
  buscar_en_la_tienda: "Buscar productos en la tienda",
  consultar_bandeja: "Consultar la bandeja comercial",
  leer_conversacion: "Leer una conversación comercial",
  responder_conversacion: "Proponer una respuesta a un cliente",
  consultar_notas: "Consultar notas comerciales",
  consultar_sedes: "Consultar sedes",
  consultar_envio: "Consultar costos de envío",
  consultar_eventos: "Consultar eventos",
};
