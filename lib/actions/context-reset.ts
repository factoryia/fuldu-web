"use server";

import { revalidatePath } from "next/cache";

import {
  campoCantidad,
  campoEncendido,
  campoHoras,
  campoPlazo,
  campoUnidad,
  horasDelFormulario,
} from "@/lib/context-reset-campos";
import { BackendError, saveContextReset } from "@/lib/api";

const RUTA = "/ajustes/conversaciones";

export interface ContextResetState {
  error?: string;
  /** Por campo: `hours:<CANAL>`, para que el mensaje salga junto al plazo de su fila. */
  fieldErrors?: Record<string, string>;
  savedAt?: number;
}

/**
 * Guarda el reinicio del contexto de los canales que pinta la pantalla, todos
 * a la vez.
 *
 * @param canales los canales conectados, tal como los nombro el backend. Solo
 *                esos se mandan: los demas no cambian.
 */
export async function saveContextResetAction(
  businessId: string,
  minHours: number,
  maxHours: number,
  canales: string[],
  _prev: ContextResetState,
  formData: FormData,
): Promise<ContextResetState> {
  if (canales.length === 0) return { error: "No hay canales conectados que guardar." };

  // Las mismas reglas que el dominio, comprobadas aqui para que el mensaje
  // salga junto al campo. Los limites vienen del backend. Se validan tambien
  // apagado: lo guardado tiene que servir para cuando se encienda.
  const fieldErrors: Record<string, string> = {};
  const channels = canales.map((channel) => {
    const enabled = formData.get(campoEncendido(channel)) === "on";
    const hours = horasDelFormulario(
      String(formData.get(campoPlazo(channel)) ?? ""),
      String(formData.get(campoCantidad(channel)) ?? ""),
      String(formData.get(campoUnidad(channel)) ?? "hours"),
    );
    if (!Number.isInteger(hours) || hours < minHours) {
      fieldErrors[campoHoras(channel)] = "Indica un numero entero de horas o de dias, mayor que cero";
    } else if (hours > maxHours) {
      fieldErrors[campoHoras(channel)] = `Como mucho ${maxHours} horas (${Math.floor(maxHours / 24)} dias)`;
    }
    return { channel, enabled, hours };
  });
  if (Object.keys(fieldErrors).length > 0) return { fieldErrors };

  try {
    await saveContextReset(businessId, { channels });
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo guardar. Intenta de nuevo." };
  }

  revalidatePath(RUTA);
  return { savedAt: Date.now() };
}
