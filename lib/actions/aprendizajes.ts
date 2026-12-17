"use server";

import { revalidatePath } from "next/cache";

import {
  approveLearning,
  BackendError,
  correctLearning,
  discardLearning,
  proposeLearning,
} from "@/lib/api";
import type { Learning } from "@/types";

const RUTA = "/conocimiento/aprendizajes";

export interface Resultado {
  error?: string;
  aprendizaje?: Learning;
}

/**
 * Manda algo a la cola para que el agente lo aprenda.
 *
 * No lo aprende todavia: entra pendiente y no lo ve ningun agente hasta que
 * alguien lo aprueba en el panel.
 */
export async function proponer(
  businessId: string,
  text: string,
  conversationId?: string | null,
): Promise<Resultado> {
  return intentar(() => proposeLearning(businessId, text, conversationId), "proponer");
}

export async function corregir(
  businessId: string,
  id: string,
  text: string,
): Promise<Resultado> {
  return intentar(() => correctLearning(businessId, id, text), "corregir");
}

/** Al aprobar se crea la nota del conocimiento. A partir de ahi el agente la usa. */
export async function aprobar(businessId: string, id: string): Promise<Resultado> {
  return intentar(() => approveLearning(businessId, id), "aprobar");
}

export async function descartar(businessId: string, id: string): Promise<Resultado> {
  return intentar(() => discardLearning(businessId, id), "descartar");
}

/**
 * No lanza: devuelve el motivo.
 *
 * El servidor tiene mensajes utiles -"ya esta aprobado", "eso es muy largo"- y
 * una pantalla de error generica los tira justo cuando explican que hacer.
 */
async function intentar(
  llamada: () => Promise<Learning>,
  que: string,
): Promise<Resultado> {
  try {
    const aprendizaje = await llamada();
    revalidatePath(RUTA);
    return { aprendizaje };
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: `No se pudo ${que}.` };
  }
}
