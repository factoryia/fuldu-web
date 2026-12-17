"use server";

import { revalidatePath } from "next/cache";

import {
  BackendError,
  grantConversationAccess,
  requestConversationAccess,
  revokeConversationAccess,
} from "@/lib/api";

const RUTA_SOPORTE = "/ajustes/soporte";
const RUTA_BANDEJA = "/inbox";

export interface AccesoState {
  error?: string;
  fieldErrors?: Record<string, string>;
  values?: Record<string, string>;
  /** Marca de exito. Cambia en cada envio para que la pantalla lo note. */
  savedAt?: number;
}

/**
 * Soporte pide permiso para leer las conversaciones del negocio.
 *
 * <b>Solo viaja el motivo.</b> Ni el negocio, ni la sesion, ni quien pide: los
 * tres salen del token en el backend. Es la misma regla que al entrar al
 * negocio, y por el mismo motivo.
 *
 * El texto que se escribe aqui lo lee el dueno antes de decidir y queda en su
 * registro de actividad. No es un campo administrativo: es la frase con la que
 * le pedimos permiso.
 */
export async function pedirLosChatsAction(
  _prev: AccesoState,
  formData: FormData,
): Promise<AccesoState> {
  const reason = String(formData.get("reason") ?? "").trim();
  const values = { reason };

  // La misma regla que el dominio, comprobada aqui para que el mensaje salga
  // junto al campo. Quien manda es el backend: esto solo evita un viaje.
  if (reason.length < 5) {
    return {
      fieldErrors: { reason: "Escribe para que necesitas verlas: lo lee el dueno" },
      values,
    };
  }

  try {
    await requestConversationAccess(reason);
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message, values };
    return { error: "No se pudo pedir el acceso. Intenta de nuevo.", values };
  }

  revalidatePath(RUTA_BANDEJA);
  return { savedAt: Date.now() };
}

/**
 * El dueno autoriza a esa sesion a leer sus conversaciones.
 *
 * <b>El negocio no viaja</b>: solo el identificador del permiso, que ya lleva el
 * suyo dentro y que el backend contrasta con el negocio de quien decide.
 *
 * Devuelve el error para pintarlo en la pantalla en vez de tragarselo: si el
 * dueno pulsa "Autorizar" sobre una sesion que acaba de vencer, tiene que
 * enterarse de por que no pasa nada.
 */
export async function autorizarLosChatsAction(
  authorizationId: string,
): Promise<AccesoState> {
  try {
    await grantConversationAccess(authorizationId);
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo autorizar. Intenta de nuevo." };
  }

  revalidatePath(RUTA_SOPORTE);
  return { savedAt: Date.now() };
}

/**
 * El dueno lo retira, o niega lo que se le pidio.
 *
 * Es la misma accion para las dos cosas porque es la misma decision -no quiero-
 * tomada en dos momentos, y el backend la registra igual. La pantalla si cambia
 * la palabra del boton, que es donde importa la diferencia.
 *
 * Surte efecto en la siguiente peticion de soporte: no hay nada que esperar.
 */
export async function retirarLosChatsAction(
  authorizationId: string,
): Promise<AccesoState> {
  try {
    await revokeConversationAccess(authorizationId);
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo retirar el acceso. Intenta de nuevo." };
  }

  revalidatePath(RUTA_SOPORTE);
  return { savedAt: Date.now() };
}
