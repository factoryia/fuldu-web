"use server";

import { revalidatePath } from "next/cache";

import {
  BackendError,
  cancelPlanSubscription,
  chooseBusinessPlan,
  startPlanSubscription,
} from "@/lib/api";

const RUTA = "/ajustes/planes";

export interface PlanElegidoState {
  ok: boolean;
  message?: string;
}

/**
 * Elige un plan sin cobro (planes a $0 o Wompi apagado).
 * Si el plan tiene precio y Wompi esta listo, usa {@link suscribirPlanAction}.
 */
export async function elegirPlanAction(
  businessId: string,
  planId: string,
): Promise<PlanElegidoState> {
  if (!planId) return { ok: false, message: "Elige un plan." };

  try {
    await chooseBusinessPlan(businessId, planId);
  } catch (e) {
    if (e instanceof BackendError) {
      return { ok: false, message: e.message };
    }
    return { ok: false, message: "No se pudo cambiar el plan. Intenta de nuevo." };
  }

  revalidatePath(RUTA);
  return { ok: true };
}

/**
 * Suscribe al plan: token de tarjeta ya tokenizado en el navegador + primer cobro.
 */
export async function suscribirPlanAction(
  businessId: string,
  input: {
    planId: string;
    customerEmail: string;
    cardToken: string;
  },
): Promise<PlanElegidoState> {
  if (!input.planId) return { ok: false, message: "Elige un plan." };
  if (!input.cardToken) return { ok: false, message: "Falta el token de la tarjeta." };
  if (!input.customerEmail.includes("@")) {
    return { ok: false, message: "Pon un correo valido para el recibo." };
  }

  try {
    await startPlanSubscription(businessId, input);
  } catch (e) {
    if (e instanceof BackendError) {
      return { ok: false, message: e.message };
    }
    return { ok: false, message: "No se pudo activar la suscripcion. Intenta de nuevo." };
  }

  revalidatePath(RUTA);
  return { ok: true };
}

export async function cancelarSuscripcionAction(
  businessId: string,
): Promise<PlanElegidoState> {
  try {
    await cancelPlanSubscription(businessId);
  } catch (e) {
    if (e instanceof BackendError) {
      return { ok: false, message: e.message };
    }
    return { ok: false, message: "No se pudo cancelar la suscripcion." };
  }

  revalidatePath(RUTA);
  return { ok: true };
}
