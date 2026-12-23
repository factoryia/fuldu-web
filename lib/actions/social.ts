"use server";

import { revalidatePath } from "next/cache";

import { BackendError, connectSocialChannels } from "@/lib/api";
import { retornoDeMeta } from "@/lib/retorno-de-meta";
import type { SocialChannel } from "@/types";

const RUTA = "/ajustes/cuentas/instagram";

export interface SocialConnectResult {
  error?: string;
  channels?: SocialChannel[];
}

/**
 * Termina la conexion que empezo el dialogo de Facebook.
 *
 * Va por el servidor y no por el navegador: el intercambio del codigo necesita
 * el secreto de la app, que no baja al cliente, y el token de la sesion vive en
 * la cookie del servidor.
 */
export async function connectSocialAction(
  businessId: string,
  code: string,
): Promise<SocialConnectResult> {
  try {
    const channels = await connectSocialChannels(businessId, code, await retornoDeMeta());
    revalidatePath(RUTA);
    revalidatePath("/ajustes/cuentas/facebook");
    revalidatePath("/ajustes/cuentas/whatsapp");
    return { channels };
  } catch (e) {
    if (e instanceof BackendError) {
      // El backend ya explica los dos casos que se repiten: ninguna pagina
      // marcada, o sin permisos de administrador sobre ella. Su mensaje dice
      // que hacer; uno generico mandaria a adivinar.
      if (e.status === 502 || e.status === 400) return { error: e.message };
      return { error: e.message };
    }
    return { error: "No se pudieron conectar tus paginas" };
  }
}
