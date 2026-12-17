"use server";

import { revalidatePath } from "next/cache";

import { BackendError, saveAgentFollowUps } from "@/lib/api";
import type { AgentFollowUpMode, AgentFollowUps } from "@/types";

const RUTA = "/agentes";
const MODOS: readonly AgentFollowUpMode[] = ["INHERIT", "ON", "OFF"];

export interface AgentFollowUpsState {
  error?: string;
  savedAt?: number;
  /** Lo que quedo guardado, como lo devolvio el servidor. */
  followUps?: AgentFollowUps;
}

/**
 * Guarda los mensajes del cierre automatico de un agente.
 *
 * Aqui no se valida el texto: lo hace el servidor, que es quien sabe por que
 * canales sale cada agente y cuanto cabe en cada uno. Su mensaje de error es
 * el que se muestra.
 */
export async function saveAgentFollowUpsAction(
  businessId: string,
  agentId: string,
  _prev: AgentFollowUpsState,
  formData: FormData,
): Promise<AgentFollowUpsState> {
  const modo = (campo: string): AgentFollowUpMode => {
    const v = String(formData.get(campo) ?? "INHERIT") as AgentFollowUpMode;
    return MODOS.includes(v) ? v : "INHERIT";
  };
  // Vacio se manda como null: es "sin texto propio", no un mensaje en blanco.
  const texto = (campo: string) => {
    const v = String(formData.get(campo) ?? "").trim();
    return v === "" ? null : v;
  };

  let guardado: AgentFollowUps;
  try {
    guardado = await saveAgentFollowUps(businessId, agentId, {
      followUp: modo("followUp"),
      followUpMessage: texto("followUpMessage"),
      farewell: modo("farewell"),
      farewellMessage: texto("farewellMessage"),
      // Vacio se manda vacio: aqui quiere decir "quitar el texto propio". Sin
      // el campo en el formulario no se manda y el servidor conserva el que hay.
      ...(formData.has("completeMessage")
        ? { completeMessage: String(formData.get("completeMessage") ?? "").trim() }
        : {}),
    });
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo guardar. Intenta de nuevo." };
  }

  revalidatePath(RUTA);
  return { savedAt: Date.now(), followUps: guardado };
}
