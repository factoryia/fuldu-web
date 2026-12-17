export type ActivityTone = "info" | "ok" | "warn" | "danger" | "violet";

export type ActivityIconName =
  | "plug"
  | "bot"
  | "book"
  | "message"
  | "alert"
  | "user";

export interface ActivityItemData {
  id: string;
  title: string;
  detail: string;
  time: string;
  tone: ActivityTone;
  icon: ActivityIconName;
  href?: string;
}

/** Construye ítems de actividad a partir del estado del negocio. */
export function buildActivityItems(input: {
  esperando: number;
  sinAgente: boolean;
  sinConectar: boolean;
  sinConocimiento: boolean;
  citasHoy: number;
  recientes: { id: string; name: string; unread: boolean; updatedAt?: string }[];
}): ActivityItemData[] {
  const items: ActivityItemData[] = [];

  if (input.sinConectar) {
    items.push({
      id: "conn",
      title: "Canal desconectado",
      detail: "WhatsApp u otro canal no está activo",
      time: "ahora",
      tone: "danger",
      icon: "plug",
      href: "/ajustes/cuentas",
    });
  }

  if (input.sinAgente) {
    items.push({
      id: "agent",
      title: "Sin agente configurado",
      detail: "Todo lo contesta una persona",
      time: "ahora",
      tone: "warn",
      icon: "bot",
      href: "/agentes",
    });
  }

  if (input.sinConocimiento) {
    items.push({
      id: "kb",
      title: "Conocimiento vacío",
      detail: "El agente no tiene fuentes para responder",
      time: "ahora",
      tone: "violet",
      icon: "book",
      href: "/conocimiento",
    });
  }

  if (input.esperando > 0) {
    items.push({
      id: "wait",
      title: "Conversaciones pendientes",
      detail: `${input.esperando} hilos esperan respuesta`,
      time: "ahora",
      tone: "info",
      icon: "message",
      href: "/inbox",
    });
  }

  if (input.citasHoy > 0) {
    items.push({
      id: "citas",
      title: "Citas de hoy",
      detail: `${input.citasHoy} citas en la agenda`,
      time: "hoy",
      tone: "ok",
      icon: "alert",
      href: "/agenda",
    });
  }

  for (const c of input.recientes.slice(0, 4)) {
    items.push({
      id: c.id,
      title: c.unread ? "Mensaje sin leer" : "Conversación actualizada",
      detail: c.name,
      time: "reciente",
      tone: c.unread ? "info" : "ok",
      icon: c.unread ? "message" : "user",
      href: `/inbox/${c.id}`,
    });
  }

  return items;
}
