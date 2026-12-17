"use server";

import { revalidatePath } from "next/cache";

import { BackendError, savePqrsEmail } from "@/lib/api";
import type { PqrsEmailConfig } from "@/types";

const RUTA = "/ajustes/correos-pqrs";

/**
 * Guarda remitente y reglas juntos.
 *
 * Las filas sin correo destino se descartan aqui, antes de viajar: una regla
 * sin destinatario que casa antes que otra buena se traga la PQRS en
 * silencio, y el backend la rechazaria entera con razon.
 */
export async function savePqrsEmailAction(businessId: string, config: PqrsEmailConfig) {
  const limpio: PqrsEmailConfig = {
    ...config,
    rules: config.rules
      .map((r) => ({
        ...r,
        toEmails: r.toEmails.trim(),
        ccEmails: r.ccEmails?.trim() || null,
        cityMatch: r.cityMatch?.trim() || null,
      }))
      .filter((r) => r.toEmails.length > 0),
  };

  try {
    const guardado = await savePqrsEmail(businessId, limpio);
    revalidatePath(RUTA);
    return { ok: true as const, config: guardado };
  } catch (e) {
    return {
      ok: false as const,
      message: e instanceof BackendError ? e.message : "No se pudo guardar.",
    };
  }
}
