"use server";

import { revalidatePath } from "next/cache";

import { BackendError, saveDeactivation } from "@/lib/api";

const RUTA = "/ajustes/conversaciones";

export interface DeactivationState {
  error?: string;
  fieldErrors?: Record<string, string>;
  savedAt?: number;
}

export async function saveDeactivationAction(
  businessId: string,
  minDays: number,
  maxDays: number,
  _prev: DeactivationState,
  formData: FormData,
): Promise<DeactivationState> {
  const enabled = formData.get("deactivationEnabled") === "on";
  const days = Number(formData.get("days"));

  // Las mismas reglas que el dominio, comprobadas aqui para que el mensaje
  // salga junto al campo en vez de como un error del servidor. Los limites
  // vienen del backend, no escritos a mano.
  const fieldErrors: Record<string, string> = {};
  if (!Number.isInteger(days) || days < minDays) {
    fieldErrors.days = `Minimo ${minDays} dias: menos que eso no es una conversacion abandonada`;
  } else if (days > maxDays) {
    fieldErrors.days = `Como mucho ${maxDays} dias`;
  }
  if (Object.keys(fieldErrors).length > 0) return { fieldErrors };

  try {
    await saveDeactivation(businessId, { enabled, days });
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo guardar. Intenta de nuevo." };
  }

  revalidatePath(RUTA);
  return { savedAt: Date.now() };
}
