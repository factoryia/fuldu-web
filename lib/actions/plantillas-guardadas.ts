"use server";

import {
  BackendError,
  createQuickReply,
  deleteQuickReply,
  listQuickReplies,
} from "@/lib/api";
import type { QuickReply } from "@/types";

/**
 * Las respuestas guardadas del equipo.
 *
 * Van como acciones de servidor y no como fetch del navegador por lo mismo que
 * el resto: la sesion vive en una cookie httpOnly y el navegador nunca habla
 * con el backend.
 *
 * Ninguna revalida rutas: las plantillas se leen al abrir el menu, no al pintar
 * la pagina, asi que no hay nada guardado que refrescar.
 */
export async function listarPlantillasAction(
  businessId: string,
  scope: "INBOX" | "COMMENT",
): Promise<{ error?: string; plantillas?: QuickReply[] }> {
  try {
    return { plantillas: await listQuickReplies(businessId, scope) };
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudieron cargar las plantillas." };
  }
}

export async function crearPlantillaAction(
  businessId: string,
  scope: "INBOX" | "COMMENT",
  title: string,
  body: string,
): Promise<{ error?: string; plantilla?: QuickReply }> {
  try {
    return { plantilla: await createQuickReply(businessId, scope, title, body) };
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo guardar la plantilla." };
  }
}

export async function borrarPlantillaAction(
  businessId: string,
  id: string,
): Promise<{ error?: string }> {
  try {
    await deleteQuickReply(businessId, id);
    return {};
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo borrar la plantilla." };
  }
}
