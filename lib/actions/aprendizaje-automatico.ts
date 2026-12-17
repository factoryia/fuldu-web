"use server";

import { revalidatePath } from "next/cache";

import { BackendError, saveVoiceLearning } from "@/lib/api";
import type { VoiceLearningSettings } from "@/types";

const RUTA = "/ajustes/aprendizaje";

export interface VoiceLearningState {
  error?: string;
  fieldErrors?: Record<string, string>;
  savedAt?: number;
  /** Lo que quedo guardado, para ensenarlo sin esperar a recargar la pagina. */
  settings?: VoiceLearningSettings;
}

/** La misma regla que el backend: "HH:mm" de 00:00 a 23:59. */
const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

export async function saveVoiceLearningAction(
  businessId: string,
  _prev: VoiceLearningState,
  formData: FormData,
): Promise<VoiceLearningState> {
  const enabled = formData.get("enabled") === "on";
  // Hay navegadores que mandan los segundos ("02:00:00") aunque no se vean.
  const runAt = String(formData.get("runAt") ?? "").trim().slice(0, 5);

  // Se comprueba aqui para que el mensaje salga junto al campo y no como un
  // error del servidor.
  if (!HORA.test(runAt)) {
    return { fieldErrors: { runAt: "Elige una hora, por ejemplo 02:00" } };
  }

  try {
    const settings = await saveVoiceLearning(businessId, { enabled, runAt });
    revalidatePath(RUTA);
    return { savedAt: Date.now(), settings };
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo guardar. Intenta de nuevo." };
  }
}
