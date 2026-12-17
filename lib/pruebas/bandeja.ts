import type { Conversation, InboxCounts, InboxPage, Tag } from "@/types";

/**
 * Datos de bandeja para las pruebas: hilos y paginas como los devolveria el
 * servidor, sin backend detras.
 */

export const NEGOCIO = "b0000000-0000-4000-8000-00000000mv1a";
/** A: el numero viejo de MvL, YCloud. */
export const CANAL_A = { id: "c0000000-0000-4000-8000-0000000000aa", label: "+573118463958" };
/** B: el numero nuevo, Meta. */
export const CANAL_B = { id: "c0000000-0000-4000-8000-0000000000bb", label: "+573212341289" };

let secuencia = 0;

/** Un hilo del canal, con actividad decreciente: el primero creado es el mas reciente. */
export function hilo(
  canal: { id: string; label: string },
  contacto: string,
  extra: Partial<Conversation> = {},
): Conversation {
  secuencia += 1;
  const cuando = new Date(Date.UTC(2026, 8, 14, 12, 0, 0) - secuencia * 60_000).toISOString();
  return {
    id: `h-${canal.id.slice(-2)}-${secuencia}`,
    contactRef: contacto,
    contactName: null,
    displayName: contacto,
    status: "OPEN",
    assignedTo: null,
    lastMessageAt: cuando,
    createdAt: cuando,
    lastMessagePreview: "hola",
    lastMessageDirection: "INBOUND",
    lastMessageAuthor: "CONTACT",
    unread: true,
    followUpAt: null,
    followUpNote: null,
    tags: [],
    channel: "whatsapp",
    channelId: canal.id,
    channelLabel: canal.label,
    ...extra,
  };
}

export function conteos(todas: number, sinLeer = todas): InboxCounts {
  return { todas, sinLeer, archivadas: 0 };
}

/** Una etiqueta del negocio, con el nombre y el color que se le pasen. */
export function etiqueta(id: string, name: string, extra: Partial<Tag> = {}): Tag {
  return {
    id,
    name,
    color: "#5b3df5",
    aiEnabled: true,
    inboxFilter: true,
    noArchive: false,
    ...extra,
  };
}

export function pagina(items: Conversation[], hasMore = false, counts: InboxCounts | null = null): InboxPage {
  return { items, hasMore, counts: counts ?? conteos(items.length) };
}
