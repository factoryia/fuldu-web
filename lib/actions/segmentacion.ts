"use server";

import {
  BackendError,
  getSegmentConversations,
  listMessagesPage,
  searchSegment,
  searchSegmentContacts,
} from "@/lib/api";
import type { FiltrosDeSegmento } from "@/lib/segmentacion";
import type { Message, SegmentContactSearch, SegmentConversation, SegmentSearchResult } from "@/types";

/**
 * Las acciones de la segmentacion de chats de /plantillas. Todas LEEN: no
 * envian mensajes, no marcan nada como leido y no revalidan ninguna pagina.
 * La seleccion no viaja al servidor: vive en la pantalla.
 */

export type Resultado<T> = { ok: true; valor: T } | { ok: false; mensaje: string };

function fallo(e: unknown, porDefecto: string): { ok: false; mensaje: string } {
  return { ok: false, mensaje: e instanceof BackendError ? e.message : porDefecto };
}

export async function buscarSegmentoAction(
  businessId: string,
  filtros: FiltrosDeSegmento,
): Promise<Resultado<SegmentSearchResult>> {
  try {
    const valor = await searchSegment(businessId, {
      from: filtros.desde,
      to: filtros.hasta,
      tagIds: filtros.etiquetas,
      match: filtros.coincidencia,
      channelId: filtros.canal,
      withoutInbound: filtros.sinEntrante,
    });
    return { ok: true, valor };
  } catch (e) {
    return fallo(e, "No se pudo hacer la busqueda. Intentalo de nuevo.");
  }
}

/** Las filas de una pagina (como mucho 50 ids). */
export async function cargarFilasAction(
  businessId: string,
  ids: string[],
): Promise<Resultado<SegmentConversation[]>> {
  try {
    return { ok: true, valor: await getSegmentConversations(businessId, ids) };
  } catch (e) {
    return fallo(e, "No se pudo cargar esta pagina.");
  }
}

/** Chats por nombre o telefono, sin fechas ni etiquetas, para agregarlos a mano a un envio. */
export async function buscarContactosAction(
  businessId: string,
  texto: string,
): Promise<Resultado<SegmentContactSearch>> {
  try {
    return { ok: true, valor: await searchSegmentContacts(businessId, texto) };
  } catch (e) {
    return fallo(e, "No se pudo buscar el contacto. Intentalo de nuevo.");
  }
}

/**
 * Los ultimos mensajes de un chat, para revisarlo sin salir de /plantillas.
 *
 * Es el mismo GET que usa la bandeja para pintar el hilo, que no lo marca como
 * leido (eso es otra llamada que aqui no se hace).
 */
export async function ultimosMensajesAction(conversationId: string): Promise<Resultado<Message[]>> {
  try {
    const pagina = await listMessagesPage(conversationId, { limit: 12 });
    return { ok: true, valor: pagina.items };
  } catch (e) {
    return fallo(e, "No se pudieron cargar los mensajes de este chat.");
  }
}
