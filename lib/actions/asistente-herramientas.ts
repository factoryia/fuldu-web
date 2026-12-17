"use server";

import { revalidatePath } from "next/cache";

import { BackendError, setAssistantToolEnabled } from "@/lib/api";
import type { AssistantTool } from "@/types";

const RUTA = "/ajustes/asistente";

export interface ResultadoDeHerramienta {
  error?: string;
  herramienta?: AssistantTool;
}

/**
 * Enciende o apaga una herramienta del asistente.
 *
 * No lanza: devuelve el motivo. El servidor rechaza claves que no son de este
 * negocio, y ese texto explica que pasa mejor que una pantalla de error.
 *
 * Quien lo hace y sobre que negocio lo resuelve el backend con la sesion. De
 * aqui solo sale la clave y el estado: el businessId viaja en la ruta y se
 * comprueba alli, no se manda como un dato mas que alguien pueda cambiar.
 */
export async function cambiarHerramienta(
  businessId: string,
  key: string,
  enabled: boolean,
): Promise<ResultadoDeHerramienta> {
  try {
    const herramienta = await setAssistantToolEnabled(businessId, key, enabled);
    revalidatePath(RUTA);
    return { herramienta };
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return {
      error: enabled
        ? "No se pudo habilitar esa herramienta."
        : "No se pudo deshabilitar esa herramienta.",
    };
  }
}
