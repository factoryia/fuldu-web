"use server";

import { BackendError, conectarConEnlace, crearEnlaceDeConexion } from "@/lib/api";
import { retornoDeMeta } from "@/lib/retorno-de-meta";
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
    const redirectUri = await retornoDeMeta();
    return { displayNumber: (await conectarConEnlace(token, { ...datos, redirectUri })).displayNumber };
  } catch (e) {
    if (!(e instanceof BackendError)) return { error: "No se pudo conectar el numero" };
    if (e.code === "meta_number_ambiguous") return { ambiguous: true };
    return { error: e.message };
  }
}
