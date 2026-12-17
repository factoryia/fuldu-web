"use server";

import { revalidatePath } from "next/cache";

import {
  BackendError,
  createAgent,
  deleteAgent,
  draftAgent,
  previewAgent,
  setAiAgentEnabled,
  setAiAgentReception,
  updateAgent,
  type AgentInput,
} from "@/lib/api";
import type { AgentDraft, AgentPreview, AgentTone } from "@/types";

const RUTA = "/agentes";

export interface AgentFormState {
  error?: string;
  fieldErrors?: Record<string, string>;
  values?: Record<string, string>;
  savedAt?: number;
}

const CLAVE_DE_HERRAMIENTA = /^[a-z][a-z0-9_]{1,63}$/;

/**
 * Las herramientas elegidas en el alta (fase 4), solo si el formulario trae la
 * seccion: sin ella no se manda el campo y el backend no asigna ninguna.
 */
function herramientasDelFormulario(formData: FormData): string[] | undefined {
  if (formData.get("conHerramientas") !== "1") return undefined;
  const claves = formData.getAll("tools").map(String).filter((k) => CLAVE_DE_HERRAMIENTA.test(k));
  return [...new Set(claves)].slice(0, 64);
}

/** Los campos del agente; las herramientas van aparte (herramientasDelFormulario). */
type CamposDelAgente = Omit<AgentInput, "tools">;

function leer(formData: FormData): CamposDelAgente {
  return {
    name: String(formData.get("name") ?? "").trim(),
    role: String(formData.get("role") ?? "").trim(),
    instructions: String(formData.get("instructions") ?? "").trim(),
    tone: (String(formData.get("tone") ?? "CERCANO") as AgentTone),
    topics: String(formData.get("topics") ?? "").trim(),
    // El checkbox solo llega cuando esta marcado.
    autoReply: formData.get("autoReply") === "on",
    // Vacio = todos los canales.
    channel: (String(formData.get("channel") ?? "") || null) as AgentInput["channel"],
  };
}

function validar(input: CamposDelAgente) {
  const errores: Record<string, string> = {};
  if (!input.name) errores.name = "Ponle un nombre";
  if (input.name.length > 80) errores.name = "Maximo 80 caracteres";
  if (input.instructions.length > 30000) {
    errores.instructions = "Maximo 30000 caracteres: un manual mas largo va mejor en Conocimiento";
  }
  return errores;
}

export async function saveAgentAction(
  businessId: string,
  agentId: string | null,
  _prev: AgentFormState,
  formData: FormData,
): Promise<AgentFormState> {
  const input = leer(formData);
  const fieldErrors = validar(input);

  if (Object.keys(fieldErrors).length > 0) {
    return { fieldErrors, values: { ...input, autoReply: String(input.autoReply), channel: input.channel ?? "" } };
  }

  try {
    if (agentId) {
      // Editar nunca manda herramientas: se cambian aparte (PATCH .../tools).
      await updateAgent(businessId, agentId, input);
    } else {
      const tools = herramientasDelFormulario(formData);
      await createAgent(businessId, tools === undefined ? input : { ...input, tools });
    }
  } catch (e) {
    const values = { ...input, autoReply: String(input.autoReply), channel: input.channel ?? "" };
    if (e instanceof BackendError) return { error: e.message, values };
    return { error: "No se pudo guardar el agente.", values };
  }

  revalidatePath(RUTA);
  return { savedAt: Date.now() };
}

export async function toggleAgentAction(
  businessId: string,
  agentId: string,
  enabled: boolean,
) {
  await setAiAgentEnabled(businessId, agentId, enabled);
  revalidatePath(RUTA);
}

/**
 * Revalida la ruta entera y no solo esta tarjeta: marcar uno de recepcion
 * desmarca al que lo fuera, asi que hay otra tarjeta que tambien cambio.
 */
export async function setAgentReceptionAction(
  businessId: string,
  agentId: string,
  reception: boolean,
) {
  await setAiAgentReception(businessId, agentId, reception);
  revalidatePath(RUTA);
}

export async function deleteAgentAction(businessId: string, agentId: string) {
  await deleteAgent(businessId, agentId);
  revalidatePath(RUTA);
}

/**
 * Prueba el agente. No revalida nada: no cambia el estado de nada, solo
 * pregunta, y el resultado se queda en la pantalla de quien lo pidio.
 */
export async function previewAgentAction(
  businessId: string,
  agentId: string,
  message: string,
): Promise<{ preview?: AgentPreview; error?: string }> {
  try {
    return { preview: await previewAgent(businessId, agentId, message) };
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo probar el agente." };
  }
}

export interface DraftState {
  error?: string;
  draft?: AgentDraft;
}

/**
 * Convierte lo que el dueno cuenta en un borrador del formulario.
 *
 * No guarda nada: el manual es la voz de su negocio y lo revisa el. Si el
 * modelo no contesta, el mensaje lo dice y el formulario en blanco sigue ahi.
 */
export async function draftAgentAction(
  businessId: string,
  _prev: DraftState,
  formData: FormData,
): Promise<DraftState> {
  const description = String(formData.get("description") ?? "").trim();
  const channel = (String(formData.get("channel") ?? "") || null) as AgentInput["channel"];

  try {
    return { draft: await draftAgent(businessId, description, channel, herramientasDelFormulario(formData)) };
  } catch (e) {
    if (e instanceof BackendError) {
      if (e.status === 503) {
        return {
          error:
            "La IA no respondio en este momento. Intenta de nuevo, o escribe el "
              + "manual a mano con el formulario.",
        };
      }
      return { error: e.message };
    }
    return { error: "No se pudo redactar el borrador. Intenta de nuevo." };
  }
}
