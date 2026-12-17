"use server";

import { revalidatePath } from "next/cache";

import { BackendError, saveAppearance } from "@/lib/api";
import { ACENTOS } from "@/lib/apariencia";

export interface AparienciaState {
  error?: string;
  fieldErrors?: Record<string, string>;
  savedAt?: number;
}

const HEX = /^#[0-9A-Fa-f]{6}$/;
const PERMITIDOS = new Set<string>(ACENTOS.map((c) => c.hex));

export async function saveAparienciaAction(
  _prev: AparienciaState,
  formData: FormData,
): Promise<AparienciaState> {
  const accentColor = String(formData.get("accentColor") ?? "").trim().toLowerCase();
  const displayName = String(formData.get("displayName") ?? "").trim();

  const fieldErrors: Record<string, string> = {};
  if (accentColor && (!HEX.test(accentColor) || !PERMITIDOS.has(accentColor))) {
    fieldErrors.accentColor = "Elige un color de la paleta";
  }
  if (displayName.length > 40) {
    fieldErrors.displayName = "Maximo 40 caracteres";
  }
  if (Object.keys(fieldErrors).length > 0) return { fieldErrors };

  try {
    await saveAppearance({ accentColor, displayName });
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo guardar. Intenta de nuevo." };
  }

  revalidatePath("/ajustes/apariencia");
  revalidatePath("/", "layout");
  return { savedAt: Date.now() };
}
