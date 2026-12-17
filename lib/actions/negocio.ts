"use server";

import { revalidatePath } from "next/cache";

import {
  BackendError,
  saveCategory,
  saveIdentity,
  uploadFile,
} from "@/lib/api";

const RUTA = "/ajustes";

export interface NegocioState {
  error?: string;
  fieldErrors?: Record<string, string>;
  savedAt?: number;
}

const MAX_LOGO_BYTES = 2 * 1024 * 1024;
const LOGO_TYPES = ["image/png", "image/jpeg", "image/webp"];

/**
 * Guarda identidad y rubro desde Ajustes, sin redirigir al asistente.
 *
 * El logo se manda siempre: si el campo llega vacio, el backend lo interpreta
 * como "sin logo" y pisa el que ya estaba. Por eso, si no hay archivo nuevo,
 * se reenvia la clave guardada (o vacio si la persona la quito).
 */
export async function saveNegocioAction(
  _prev: NegocioState,
  formData: FormData,
): Promise<NegocioState> {
  const legalType = String(formData.get("legalType") ?? "");
  const taxId = String(formData.get("taxId") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();
  const category = String(formData.get("category") ?? "");
  const logo = formData.get("logo");
  const existingKey = String(formData.get("logoKey") ?? "").trim();

  const fieldErrors: Record<string, string> = {};
  if (legalType !== "NATURAL" && legalType !== "COMPANY") {
    fieldErrors.legalType = "Elige una opcion";
  }
  if (taxId.length < 5) fieldErrors.taxId = "Escribe el numero completo";
  if (!name) fieldErrors.name = "Obligatorio";
  if (!category) fieldErrors.category = "Elige a que se dedica tu negocio";

  if (logo instanceof File && logo.size > 0) {
    if (!LOGO_TYPES.includes(logo.type)) {
      fieldErrors.logo = "Usa PNG, JPG o WEBP. El SVG no se admite por seguridad.";
    } else if (logo.size > MAX_LOGO_BYTES) {
      fieldErrors.logo = "Maximo 2 MB";
    }
  }

  if (Object.keys(fieldErrors).length > 0) return { fieldErrors };

  let logoKey = existingKey;
  try {
    if (logo instanceof File && logo.size > 0) {
      logoKey = (await uploadFile(logo)).key;
    }
    await saveIdentity({ legalType, taxId, name, logoKey });
    await saveCategory(category, formData.getAll("modules").map(String));
  } catch (e) {
    if (e instanceof BackendError && /archivo|tipo|file|vacio/i.test(e.message)) {
      return { fieldErrors: { logo: e.message } };
    }
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo guardar. Intenta de nuevo." };
  }

  revalidatePath(RUTA);
  revalidatePath("/", "layout");
  return { savedAt: Date.now() };
}
