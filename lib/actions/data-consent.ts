"use server";

import { revalidatePath } from "next/cache";

import { BackendError, saveDataConsent } from "@/lib/api";

const RUTA = "/ajustes/tratamiento-de-datos";

export interface DataConsentState {
  error?: string;
  fieldErrors?: Record<string, string>;
  savedAt?: number;
}

export async function saveDataConsentAction(
  businessId: string,
  _prev: DataConsentState,
  formData: FormData,
): Promise<DataConsentState> {
  const enabled = formData.get("enabled") === "on";

  // Vacio se manda como null: es pedir el texto por defecto, no preguntar en
  // blanco.
  const texto = (campo: string) => {
    const v = String(formData.get(campo) ?? "").trim();
    return v === "" ? null : v;
  };

  const policyUrl = texto("policyUrl");

  // La misma regla que el dominio, comprobada aqui para que el mensaje salga
  // junto al campo y no como un error del servidor.
  if (policyUrl && !/^https?:\/\//i.test(policyUrl)) {
    return { fieldErrors: { policyUrl: "Tiene que empezar por http:// o https://" } };
  }

  try {
    await saveDataConsent(businessId, {
      enabled,
      requestMessage: texto("requestMessage"),
      acceptedMessage: texto("acceptedMessage"),
      declinedMessage: texto("declinedMessage"),
      policyUrl,
    });
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo guardar. Intenta de nuevo." };
  }

  revalidatePath(RUTA);
  return { savedAt: Date.now() };
}
