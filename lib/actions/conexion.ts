"use server";

import { BackendError, conectarConEnlace, crearEnlaceDeConexion } from "@/lib/api";
import type { MetaConnectResult } from "@/lib/actions/meta";

export async function crearEnlaceDeConexionAction(
  businessId: string,
): Promise<{ token?: string; error?: string }> {
  try {
    return { token: (await crearEnlaceDeConexion(businessId)).token };
  } catch (e) {
    return { error: e instanceof BackendError ? e.message : "No se pudo crear el enlace" };
  }
}

/** La usa la pagina publica: sin sesion, autoriza la llave del enlace. */
export async function conectarConEnlaceAction(
  token: string,
  datos: { code: string; wabaId: string | null; phoneNumberId: string | null; coexistence: boolean },
): Promise<MetaConnectResult> {
  try {
    return { displayNumber: (await conectarConEnlace(token, datos)).displayNumber };
  } catch (e) {
    if (!(e instanceof BackendError)) return { error: "No se pudo conectar el numero" };
    if (e.code === "meta_number_ambiguous") return { ambiguous: true };
    if (e.code === "enlace_invalido" || e.code === "channel_in_use" || e.code.startsWith("meta_")) {
      return { error: e.message };
    }
    return { error: "Meta no acepto la conexion. Vuelve a intentarlo y termina la ventana sin pausas." };
  }
}
