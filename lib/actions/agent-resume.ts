"use server";

import { revalidatePath } from "next/cache";

import { campoEncendida, campoHoras } from "@/lib/agent-resume-campos";
import { BackendError, saveAgentResume } from "@/lib/api";

const RUTA = "/ajustes/conversaciones";

export interface AgentResumeState {
  error?: string;
  /** Por campo: `hours:<CANAL>`, para que el mensaje salga junto a su fila. */
  fieldErrors?: Record<string, string>;
  savedAt?: number;
}

/**
 * Guarda la retoma de los canales que pinta la pantalla, todos a la vez.
 *
 * @param canales los canales conectados, tal como los nombro el backend. Solo
 *                esos se mandan: los demas no cambian.
 */
export async function saveAgentResumeAction(
  businessId: string,
  minHours: number,
  maxHours: number,
  canales: string[],
  _prev: AgentResumeState,
  formData: FormData,
): Promise<AgentResumeState> {
  if (canales.length === 0) return { error: "No hay canales conectados que guardar." };

  // Las mismas reglas que el dominio, comprobadas aqui para que el mensaje
  // salga junto al campo. Los limites vienen del backend, no escritos a mano.
  // Se validan tambien con la casilla desmarcada: el campo nunca se
  // deshabilita, asi que siempre viaja, y lo guardado tiene que ser valido.
  const fieldErrors: Record<string, string> = {};
  const channels = canales.map((channel) => {
    const enabled = formData.get(campoEncendida(channel)) === "on";
    const crudo = String(formData.get(campoHoras(channel)) ?? "").trim();
    const hours = crudo === "" ? Number.NaN : Number(crudo);
    if (!Number.isInteger(hours) || hours < minHours) {
      fieldErrors[campoHoras(channel)] = `Minimo ${minHours} hora`;
    } else if (hours > maxHours) {
      fieldErrors[campoHoras(channel)] = `Como mucho ${maxHours} horas (30 dias)`;
    }
    return { channel, enabled, hours };
  });
  if (Object.keys(fieldErrors).length > 0) return { fieldErrors };

  try {
    await saveAgentResume(businessId, { channels });
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo guardar. Intenta de nuevo." };
  }

  revalidatePath(RUTA);
  return { savedAt: Date.now() };
}
