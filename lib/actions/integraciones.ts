"use server";

import { revalidatePath } from "next/cache";

import {
  BackendError,
  disconnectIntegration,
  setIntegrationTarget,
  startIntegration,
} from "@/lib/api";

export interface Resultado {
  url?: string;
  error?: string;
}

/**
 * Pide la URL del dialogo de Google.
 *
 * Server action porque el backend no es visible desde el navegador y el token
 * de sesion vive en la cookie del servidor. El salto lo hace el cliente con la
 * URL que vuelve: un redirect de servidor perderia el "atras" del navegador.
 */
export async function conectarIntegracionAction(
  businessId: string,
  tipo: string,
): Promise<Resultado> {
  try {
    const r = await startIntegration(businessId, tipo);
    return { url: r.url };
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo abrir el dialogo de Google." };
  }
}

/** Sobre que calendario o carpeta trabaja. */
export async function elegirDestinoAction(
  businessId: string,
  tipo: string,
  target: string,
  name: string | null,
): Promise<Resultado> {
  try {
    await setIntegrationTarget(businessId, tipo, target, name);
    revalidatePath("/ajustes/complementos/calendario");
    revalidatePath("/ajustes/complementos/drive");
    return {};
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo guardar el calendario." };
  }
}

export async function desconectarIntegracionAction(
  businessId: string,
  tipo: string,
): Promise<Resultado> {
  try {
    await disconnectIntegration(businessId, tipo);
    revalidatePath("/ajustes/complementos/calendario");
    revalidatePath("/ajustes/complementos/drive");
    revalidatePath("/ajustes/complementos");
    return {};
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo desconectar." };
  }
}
