"use server";

import { revalidatePath } from "next/cache";

import { BackendError, markAllNotificationsRead, markNotificationRead } from "@/lib/api";

const RUTA = "/notificaciones";

export interface AvisosState {
  error?: string;
  savedAt?: number;
}

/**
 * Marca un aviso como visto.
 *
 * No lleva destinatario: el backend lo saca del token, y un aviso de otra
 * persona simplemente no existe para quien llama. Por eso tampoco hay nada que
 * comprobar aqui.
 */
export async function marcarLeidoAction(id: string): Promise<AvisosState> {
  try {
    await markNotificationRead(id);
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo marcar el aviso." };
  }

  revalidatePath(RUTA);
  return { savedAt: Date.now() };
}

export async function marcarTodosLeidosAction(): Promise<AvisosState> {
  try {
    await markAllNotificationsRead();
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudieron marcar los avisos." };
  }

  revalidatePath(RUTA);
  return { savedAt: Date.now() };
}
