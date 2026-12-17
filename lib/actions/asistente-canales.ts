"use server";

import { revalidatePath } from "next/cache";

import {
  addAssistantChannel,
  BackendError,
  removeAssistantChannel,
  setAssistantChannelEnabled,
} from "@/lib/api";
import type { AssistantChannel } from "@/types";

const RUTA = "/ajustes/asistente";

export interface ResultadoDeCanal {
  error?: string;
  canal?: AssistantChannel;
}

/**
 * Autoriza un numero a hablar con el asistente por WhatsApp.
 *
 * No lanza: devuelve el motivo. El servidor rechaza numeros que no parecen
 * telefonos, y ese texto explica que hacer mejor que una pantalla de error.
 */
export async function autorizarNumero(
  businessId: string,
  phone: string,
  label: string,
): Promise<ResultadoDeCanal> {
  try {
    const canal = await addAssistantChannel(businessId, phone, label.trim() || null);
    revalidatePath(RUTA);
    return { canal };
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo autorizar el numero." };
  }
}

/**
 * Suspende o reactiva el asistente de un numero.
 *
 * Suspender no es quitar: el numero, de quien es y desde cuando se autorizo se
 * quedan, y volver a encenderlo no obliga a acordarse de nada.
 */
export async function cambiarEstadoDelNumero(
  businessId: string,
  id: string,
  enabled: boolean,
): Promise<ResultadoDeCanal> {
  try {
    const canal = await setAssistantChannelEnabled(businessId, id, enabled);
    revalidatePath(RUTA);
    return { canal };
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return {
      error: enabled
        ? "No se pudo reactivar el asistente para ese numero."
        : "No se pudo suspender el asistente para ese numero.",
    };
  }
}

export async function quitarNumero(
  businessId: string,
  id: string,
): Promise<{ error?: string }> {
  try {
    await removeAssistantChannel(businessId, id);
    revalidatePath(RUTA);
    return {};
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo quitar el numero." };
  }
}
