"use server";

import { revalidatePath } from "next/cache";

import {
  addAgentDataField,
  BackendError,
  orderAgentDataFields,
  removeAgentDataField,
  updateAgentDataField,
} from "@/lib/api";
import type { AgentDataField } from "@/types";

const RUTA = "/agentes";

/**
 * Lo que vuelve de cada cambio: la lista del agente como quedo, o el error del
 * servidor tal cual. Las reglas -clave repetida, dato con valores que no se
 * puede quitar, clave de una herramienta- las aplica el servidor; la pantalla
 * solo ensena su mensaje.
 */
export interface AgentDataFieldsResult {
  error?: string;
  fields?: AgentDataField[];
}

async function intentar(paso: () => Promise<{ fields: AgentDataField[] }>): Promise<AgentDataFieldsResult> {
  try {
    const r = await paso();
    revalidatePath(RUTA);
    return { fields: r.fields };
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo guardar. Intenta de nuevo." };
  }
}

const vacio = (v: string | null | undefined) => {
  const t = (v ?? "").trim();
  return t === "" ? null : t;
};

export async function addAgentDataFieldAction(
  businessId: string,
  agentId: string,
  input: { key: string; label: string; instructions: string; required: boolean },
): Promise<AgentDataFieldsResult> {
  return intentar(() =>
    addAgentDataField(businessId, agentId, {
      key: input.key.trim(),
      label: vacio(input.label),
      instructions: vacio(input.instructions),
      required: input.required,
    }),
  );
}

/**
 * Agrega varios de una vez, en el orden dado: los que sugiere una herramienta.
 * Si uno falla se para ahi y se devuelve su error; los anteriores quedan.
 */
export async function addSuggestedDataFieldsAction(
  businessId: string,
  agentId: string,
  sugeridos: { key: string; required: boolean }[],
): Promise<AgentDataFieldsResult> {
  let ultimo: AgentDataFieldsResult = {};
  for (const s of sugeridos) {
    ultimo = await intentar(() =>
      addAgentDataField(businessId, agentId, {
        key: s.key,
        label: null,
        instructions: null,
        required: s.required,
      }),
    );
    if (ultimo.error) return ultimo;
  }
  return ultimo;
}

export async function updateAgentDataFieldAction(
  businessId: string,
  agentId: string,
  fieldId: string,
  input: {
    label: string;
    instructions: string;
    required: boolean;
    enabled: boolean;
    /** Sin la clave se conserva el mensaje que haya; vacio lo quita. */
    followUpMessage?: string;
    clarificationMessage?: string;
  },
): Promise<AgentDataFieldsResult> {
  return intentar(() =>
    updateAgentDataField(businessId, agentId, fieldId, {
      label: input.label.trim(),
      instructions: vacio(input.instructions),
      required: input.required,
      enabled: input.enabled,
      ...(input.followUpMessage === undefined ? {} : { followUpMessage: input.followUpMessage.trim() }),
      ...(input.clarificationMessage === undefined
        ? {}
        : { clarificationMessage: input.clarificationMessage.trim() }),
    }),
  );
}

export async function orderAgentDataFieldsAction(
  businessId: string,
  agentId: string,
  fieldIds: string[],
): Promise<AgentDataFieldsResult> {
  return intentar(() => orderAgentDataFields(businessId, agentId, fieldIds));
}

export async function removeAgentDataFieldAction(
  businessId: string,
  agentId: string,
  fieldId: string,
): Promise<AgentDataFieldsResult> {
  return intentar(() => removeAgentDataField(businessId, agentId, fieldId));
}
