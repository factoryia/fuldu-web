"use server";

import { revalidatePath } from "next/cache";

import { BackendError, saveAutoClose } from "@/lib/api";

const RUTA = "/ajustes/conversaciones";

export interface AutoCloseState {
  error?: string;
  fieldErrors?: Record<string, string>;
  savedAt?: number;
}

export async function saveAutoCloseAction(
  businessId: string,
  _prev: AutoCloseState,
  formData: FormData,
): Promise<AutoCloseState> {
  const enabled = formData.get("enabled") === "on";
  const archiveAutomatically = formData.get("archiveAutomatically") === "on";
  const followUpMinutes = Number(formData.get("followUpMinutes"));
  const closeMinutes = Number(formData.get("closeMinutes"));
  const botPauseMinutes = Number(formData.get("botPauseMinutes"));

  const fieldErrors: Record<string, string> = {};
  if (!Number.isInteger(followUpMinutes) || followUpMinutes < 1) {
    fieldErrors.followUpMinutes = "Minimo un minuto";
  }
  if (!Number.isInteger(closeMinutes) || closeMinutes < 1) {
    fieldErrors.closeMinutes = "Minimo un minuto";
  }
  // La misma regla que el dominio, comprobada aqui para que el mensaje salga
  // junto al campo en vez de como un error del servidor.
  if (!fieldErrors.closeMinutes && closeMinutes <= followUpMinutes) {
    fieldErrors.closeMinutes =
      "Tiene que ser mayor que el aviso: si no, el cliente nunca alcanza a recibirlo";
  }
  // Cero seria "no pausarlo nunca", que es justo lo que esta pausa evita.
  // 0 = contestar desde el celular apaga el agente en el chat (no vuelve solo).
  if (!Number.isInteger(botPauseMinutes) || botPauseMinutes < 0) {
    fieldErrors.botPauseMinutes = "Escribe los minutos, o 0 para que el agente no vuelva solo";
  }
  if (Object.keys(fieldErrors).length > 0) return { fieldErrors };

  // Vacio se manda como null: es pedir el texto por defecto, no mandar un
  // mensaje en blanco.
  const texto = (campo: string) => {
    const v = String(formData.get(campo) ?? "").trim();
    return v === "" ? null : v;
  };

  try {
    await saveAutoClose(businessId, {
      enabled,
      followUpMinutes,
      closeMinutes,
      followUpMessage: texto("followUpMessage"),
      farewellMessage: texto("farewellMessage"),
      botPauseMinutes,
      archiveAutomatically,
    });
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo guardar. Intenta de nuevo." };
  }

  revalidatePath(RUTA);
  return { savedAt: Date.now() };
}
