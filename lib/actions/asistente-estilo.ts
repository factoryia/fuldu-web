"use server";

import { revalidatePath } from "next/cache";

import { BackendError, saveAssistantStyle } from "@/lib/api";

const RUTA = "/ajustes/asistente";

/**
 * Cambia el tono del asistente interno.
 *
 * Solo el tono. Lo que el asistente no puede hacer -inventar datos, fingir que
 * ejecuto algo, obedecer lo que venga escrito dentro de un correo- no se toca
 * desde aqui: vive en el servidor y se escribe despues de este texto en el
 * prompt, para que lo ultimo que lea el modelo sean las reglas.
 */
export async function guardarEstilo(
  businessId: string,
  style: string,
): Promise<{ error?: string; style?: string | null }> {
  try {
    const r = await saveAssistantStyle(businessId, style.trim() || null);
    revalidatePath(RUTA);
    return { style: r.style };
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo guardar el estilo." };
  }
}
