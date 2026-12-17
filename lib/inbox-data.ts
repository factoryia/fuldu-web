import "server-only";

import { cache } from "react";

import { listConversationsPage } from "@/lib/api";
import { conversationCanal, type InboxCanal } from "@/lib/cuentas";
import type { InboxEstado } from "@/lib/inbox-nav";
import type { Conversation, InboxPage } from "@/types";

/**
 * La bandeja del negocio, memorizada dentro de una misma peticion.
 *
 * El layout del panel la necesita para los contadores de la navegacion y el de
 * la bandeja para pintar la lista. Sin `cache` serian dos viajes al backend por
 * cada navegacion para traer exactamente lo mismo; con el, el segundo devuelve
 * lo que trajo el primero. La memoria dura lo que dura la peticion, asi que no
 * hay riesgo de servir datos de un tenant a otro.
 *
 * Con `estado`, solo esa lista -la bandeja la pide con "abiertas"-; sin el,
 * abiertas y archivadas mezcladas, que es lo que lee Seguimiento.
 */
export const inboxPageOf = cache(
  async (businessId: string, estado?: InboxEstado): Promise<InboxPage> =>
    listConversationsPage(businessId, { estado, limit: 10, counts: false }),
);

export const conversationsOf = cache(
  async (businessId: string): Promise<Conversation[]> =>
    (await inboxPageOf(businessId)).items,
);

/**
 * Cuantas conversaciones esperan respuesta.
 *
 * El servidor marca como pendiente lo que tiene mensajes del cliente
 * posteriores a la ultima lectura. Abrir la conversacion lo limpia.
 */
export function awaitingReply(conversations: Conversation[]) {
  return conversations.filter((c) => c.status === "OPEN" && c.unread).length;
}

/**
 * Pendientes por canal.
 *
 * WhatsApp no puede llevar el total: si Gmail dejo 15 sin leer, el 15
 * aparecia en WhatsApp y parecia que el canal de chat estaba desbordado.
 */
export function awaitingReplyPorCanal(conversations: Conversation[]) {
  const por: Partial<Record<InboxCanal, number>> = {};
  for (const c of conversations) {
    if (c.status !== "OPEN" || !c.unread) continue;
    const canal = conversationCanal(c);
    por[canal] = (por[canal] ?? 0) + 1;
  }
  return por;
}
