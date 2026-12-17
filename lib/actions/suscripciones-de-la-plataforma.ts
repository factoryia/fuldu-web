"use server";

import { revalidatePath } from "next/cache";

import {
  BackendError,
  cancelPlatformSubscription,
  retryPlatformSubscription,
} from "@/lib/api";

const RUTA = "/superadmin/suscripciones";

export interface AccionDeSuscripcion {
  ok: boolean;
  message?: string;
}

/** Cobra ya la suscripcion (o pregunta a Wompi por el cobro pendiente). */
export async function reintentarCobroAction(
  id: string,
): Promise<AccionDeSuscripcion> {
  try {
    const fila = await retryPlatformSubscription(id);
    revalidatePath(RUTA);
    if (fila.status === "PAST_DUE") {
      return {
        ok: false,
        message: `El cobro no paso: ${fila.lastChargeError ?? "Wompi lo rechazo."}`,
      };
    }
    return {
      ok: true,
      message:
        fila.status === "ACTIVE"
          ? "Cobro aprobado: la suscripcion quedo al dia."
          : (fila.lastChargeError ??
            "Cobro enviado. Si queda pendiente, se confirma en minutos."),
    };
  } catch (e) {
    return {
      ok: false,
      message:
        e instanceof BackendError
          ? e.message
          : "No se pudo reintentar el cobro.",
    };
  }
}

/** Deja de cobrar y anula la tarjeta en Wompi. */
export async function cancelarSuscripcionAction(
  id: string,
): Promise<AccionDeSuscripcion> {
  try {
    await cancelPlatformSubscription(id);
    revalidatePath(RUTA);
    return { ok: true };
  } catch (e) {
    return {
      ok: false,
      message: e instanceof BackendError ? e.message : "No se pudo cancelar.",
    };
  }
}
