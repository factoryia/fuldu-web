"use server";

import { revalidatePath } from "next/cache";

import { BackendError, createApiKey, deleteApiKey, revokeApiKey } from "@/lib/api";
import type { ApiKey, CreatedApiKey } from "@/types";

const RUTA = "/ajustes/llaves";

export interface ResultadoDeLlave {
  error?: string;
  creada?: CreatedApiKey;
}

/**
 * Crea una llave y devuelve el secreto.
 *
 * <b>Es la unica vez que existe.</b> El servidor solo guarda su hash, asi que
 * este valor no se puede volver a pedir: o se copia ahora o se crea otra
 * llave. La pantalla tiene que dejarlo clarisimo.
 *
 * No lanza: devuelve el motivo. El servidor rechaza llaves sin nombre y
 * rechaza que una llave cree otra llave, y esos textos explican que hacer
 * mejor que una pantalla de error generica.
 */
export async function crearLlave(
  businessId: string,
  name: string,
): Promise<ResultadoDeLlave> {
  try {
    const creada = await createApiKey(businessId, name.trim());
    revalidatePath(RUTA);
    return { creada };
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo crear la llave." };
  }
}

export async function revocarLlave(
  businessId: string,
  keyId: string,
): Promise<{ error?: string; llave?: ApiKey }> {
  try {
    const llave = await revokeApiKey(businessId, keyId);
    revalidatePath(RUTA);
    return { llave };
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo revocar la llave." };
  }
}

/** Quita de la lista una llave ya revocada. El acceso ya estaba muerto. */
export async function eliminarLlave(
  businessId: string,
  keyId: string,
): Promise<{ error?: string }> {
  try {
    await deleteApiKey(businessId, keyId);
    revalidatePath(RUTA);
    return {};
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo eliminar la llave." };
  }
}
