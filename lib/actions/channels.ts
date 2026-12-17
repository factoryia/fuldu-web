"use server";

import { revalidatePath } from "next/cache";

import {
  BackendError,
  connectChannel,
  disconnectChannel,
  setChannelAgent,
} from "@/lib/api";

const RUTA = "/ajustes/complementos/correo";

export interface ChannelFormState {
  error?: string;
  fieldErrors?: Record<string, string>;
  values?: { address?: string };
  savedAt?: number;
}

const CORREO_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Conecta el correo del negocio, o le renueva la clave al que ya esta.
 *
 * La clave de aplicacion se manda tal cual al backend y no vuelve nunca: la
 * pantalla no puede mostrarla despues ni para confirmar. Por eso el formulario
 * la pide completa cada vez que se reconecta, en vez de fingir que la recuerda.
 */
export async function connectEmailAction(
  businessId: string,
  _prev: ChannelFormState,
  formData: FormData,
): Promise<ChannelFormState> {
  const address = String(formData.get("address") ?? "").trim().toLowerCase();

  // Google muestra la clave en cuatro grupos de cuatro. Quien la copia se
  // trae los espacios, y IMAP la rechaza: quitarlos aqui evita un "clave
  // incorrecta" que en realidad era un pegado bien hecho.
  const appPassword = String(formData.get("appPassword") ?? "").replace(/\s+/g, "");

  const fieldErrors: Record<string, string> = {};
  if (!CORREO_RE.test(address)) fieldErrors.address = "Escribe una direccion valida";
  if (appPassword.length < 8) fieldErrors.appPassword = "Pega la clave de aplicacion completa";

  if (Object.keys(fieldErrors).length > 0) {
    return { fieldErrors, values: { address } };
  }

  try {
    await connectChannel(businessId, "EMAIL", address, appPassword);
  } catch (e) {
    if (e instanceof BackendError) {
      // El backend valida contra IMAP antes de guardar. Un 502 aqui es la
      // cuenta o la clave, no una caida: decirlo asi ahorra el soporte.
      if (e.status === 502) {
        return {
          error:
            "El correo rechazo la conexion. Revisa la direccion y que la clave sea " +
            "de aplicacion, no la contrasena normal de la cuenta.",
          values: { address },
        };
      }
      return { error: e.message, values: { address } };
    }
    return { error: "No se pudo conectar el correo. Intenta de nuevo.", values: { address } };
  }

  revalidatePath(RUTA);
  revalidatePath("/ajustes/complementos");
  return { savedAt: Date.now() };
}

/**
 * Enciende o apaga el agente EN ESE CANAL.
 *
 * No es desconectar: los mensajes siguen entrando y viendose en la bandeja, y
 * lo unico que cambia es quien contesta. Es lo que deja tener al agente en
 * WhatsApp -donde lleva meses- y una persona en Instagram y Messenger.
 */
export async function setChannelAgentAction(
  businessId: string,
  channelId: string,
  enabled: boolean,
): Promise<{ error?: string }> {
  try {
    await setChannelAgent(businessId, channelId, enabled);
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo cambiar. Intenta de nuevo." };
  }

  revalidatePath(RUTA);
  revalidatePath("/ajustes/cuentas/whatsapp");
  revalidatePath("/ajustes/cuentas/instagram");
  return {};
}

/**
 * Desconecta el canal. Las conversaciones que entraron por el no se tocan:
 * el historial sigue en la bandeja.
 */
export async function disconnectChannelAction(businessId: string, channelId: string) {
  try {
    await disconnectChannel(businessId, channelId);
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo desconectar." };
  }

  // Las tres pantallas de cuentas: el canal desconectado puede estar en
  // cualquiera, y revalidar solo la del correo dejaba las otras dos
  // ensenando una cuenta que ya no existe.
  revalidatePath(RUTA);
  revalidatePath("/ajustes/complementos");
  revalidatePath("/ajustes/cuentas/whatsapp");
  revalidatePath("/ajustes/cuentas/instagram");
  return {};
}
