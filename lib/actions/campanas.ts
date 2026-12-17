"use server";

import { revalidatePath } from "next/cache";

import {
  activarCampana,
  BackendError,
  createCampana,
  deleteCampana,
  updateCampana,
} from "@/lib/api";

export interface CampanaState {
  error?: string;
  fieldErrors?: Record<string, string>;
  guardadoAt?: number;
}

const RUTA = "/campanas";
const MAX_ENFOQUE = 2000;

/** Crea o edita una campaña desde el mismo formulario. */
export async function guardarCampanaAction(
  businessId: string,
  ruleId: string | null,
  _prev: CampanaState,
  formData: FormData,
): Promise<CampanaState> {
  const name = String(formData.get("name") ?? "").trim();
  const keyword = String(formData.get("keyword") ?? "").trim();
  const agentId = String(formData.get("agentId") ?? "").trim() || null;
  const focus = String(formData.get("focus") ?? "").trim();

  const fieldErrors: Record<string, string> = {};
  if (!name) fieldErrors.name = "Ponle un nombre a la campaña";
  if (!keyword) fieldErrors.keyword = "Escribe la palabra que aparece en el anuncio";
  if (focus.length > MAX_ENFOQUE) fieldErrors.focus = "Maximo 2000 caracteres";
  if (Object.keys(fieldErrors).length > 0) return { fieldErrors };

  try {
    const input = { name, keyword, agentId, focus };
    if (ruleId) {
      await updateCampana(businessId, ruleId, input);
    } else {
      await createCampana(businessId, input);
    }
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo guardar la campaña. Intenta de nuevo." };
  }

  revalidatePath(RUTA);
  return { guardadoAt: Date.now() };
}

export async function activarCampanaAction(
  businessId: string,
  ruleId: string,
  active: boolean,
): Promise<CampanaState> {
  try {
    await activarCampana(businessId, ruleId, active);
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo cambiar el estado de la campaña." };
  }
  revalidatePath(RUTA);
  return { guardadoAt: Date.now() };
}

export async function borrarCampanaAction(businessId: string, ruleId: string): Promise<CampanaState> {
  try {
    await deleteCampana(businessId, ruleId);
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo borrar la campaña." };
  }
  revalidatePath(RUTA);
  return { guardadoAt: Date.now() };
}
