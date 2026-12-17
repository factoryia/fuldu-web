"use server";

import { revalidatePath } from "next/cache";

import {
  BackendError,
  connectMetaChannel,
  connectMetaNumber,
  getWhatsAppNumbers,
  soltarCuentaDeWhatsapp,
} from "@/lib/api";
import type { WhatsAppNumber } from "@/types";

const RUTA = "/ajustes/cuentas/whatsapp";

export interface MetaConnectResult {
  error?: string;
  displayNumber?: string | null;
  /**
   * La cuenta tiene varios numeros y el dialogo no dijo cual. La cuenta
   * quedo vinculada y ningun canal se toco: hay que elegir el numero.
   */
  ambiguous?: boolean;
  /**
   * El numero es de otra cuenta de WhatsApp Business que la guardada. Si ya
   * no queda ningun numero conectado, la pantalla ofrece soltar la vieja.
   */
  otraCuenta?: boolean;
}

/**
 * Termina la conexion que empezo el dialogo de Meta en el navegador.
 *
 * El codigo nace en el cliente, pero el intercambio tiene que ocurrir aqui:
 * necesita el secreto de la app, que no baja al navegador, y el token de la
 * sesion, que vive en la cookie del servidor. Ademas el codigo dura treinta
 * segundos, asi que esto se llama en cuanto llega y sin pasos de por medio.
 */
export async function connectMetaAction(
  businessId: string,
  datos: { code: string; wabaId: string | null; phoneNumberId: string | null; coexistence: boolean },
): Promise<MetaConnectResult> {
  try {
    const cuenta = await connectMetaChannel(businessId, datos);
    revalidatePath(RUTA);
    return { displayNumber: cuenta.displayNumber };
  } catch (e) {
    if (e instanceof BackendError) {
      // Varios numeros y ninguno elegido: no es un fallo, es una pregunta.
      // La cuenta ya quedo vinculada, asi que la pantalla puede listar sus
      // numeros y pedir que se elija uno.
      if (e.code === "meta_number_ambiguous") {
        revalidatePath(RUTA);
        return { ambiguous: true };
      }
      // Lo que el servidor rechazo a proposito -cuenta de otro negocio,
      // cuenta distinta a la del negocio, numero ajeno o fuera de la
      // cuenta- se dice tal cual: el mensaje ya esta escrito para leerse.
      if (e.code === "meta_waba_mismatch") {
        return { error: e.message, otraCuenta: true };
      }
      if (e.code.startsWith("meta_") || e.code === "channel_in_use") {
        return { error: e.message };
      }
      // El codigo caducado es el fallo mas comun con diferencia, y el mensaje
      // crudo de Meta ("code has expired") no le dice a nadie que hacer.
      if (e.status === 400 || e.status === 502) {
        return {
          error:
            "Meta no acepto la conexion. Lo mas normal es que el codigo caducara: " +
            "vuelve a intentarlo y termina el dialogo sin pausas.",
        };
      }
      return { error: e.message };
    }
    return { error: "No se pudo conectar la cuenta" };
  }
}

/**
 * Conecta un numero concreto de la cuenta ya vinculada.
 *
 * Lleva el id de Meta del numero elegido, y solo ese: el servidor comprueba
 * que este en la cuenta del negocio y no deduce nada por su cuenta.
 */
export async function connectMetaNumberAction(
  businessId: string,
  datos: { phoneNumberId: string; coexistence: boolean },
): Promise<MetaConnectResult> {
  try {
    const cuenta = await connectMetaNumber(businessId, datos);
    revalidatePath(RUTA);
    return { displayNumber: cuenta.displayNumber };
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo conectar el numero" };
  }
}

/**
 * Telefono y nombre verificado, leidos de Graph en este momento.
 *
 * La pagina los pide al pintar, pero si Graph o el Java no estaban listos
 * la tabla quedaba con el id. Releer desde el cliente rellena el hueco
 * sin recargar el documento entero.
 */
export async function loadWhatsAppNumbersAction(
  businessId: string,
): Promise<WhatsAppNumber[]> {
  try {
    return await getWhatsAppNumbers(businessId);
  } catch (e) {
    if (e instanceof BackendError && e.status === 401) throw e;
    return [];
  }
}

/**
 * Suelta la cuenta de WhatsApp Business guardada para conectar un numero de
 * otra (Urbrands, 6 nov 2026). El servidor la rechaza si todavia hay numeros
 * de Meta conectados, y el mensaje ya dice que hacer.
 */
export async function soltarCuentaDeWhatsappAction(
  businessId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await soltarCuentaDeWhatsapp(businessId);
    revalidatePath(RUTA);
    return { ok: true };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof BackendError ? e.message : "No se pudo soltar la cuenta. Intenta de nuevo.",
    };
  }
}
