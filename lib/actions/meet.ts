"use server";

import { revalidatePath } from "next/cache";

import { activarMeet, BackendError, disconnectIntegration } from "@/lib/api";

export interface MeetState {
  error?: string;
  hechoAt?: number;
}

/** Activa Meet. No hay dialogo de Google: usa el permiso del calendario. */
export async function activarMeetAction(businessId: string): Promise<MeetState> {
  try {
    await activarMeet(businessId);
  } catch (e) {
    // El backend explica el unico motivo real -falta el calendario- con esas
    // palabras. Sustituirlo por un generico haria perder la unica pista util.
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo activar. Intenta de nuevo." };
  }
  revalidatePath("/ajustes/complementos/meet");
  revalidatePath("/ajustes/complementos");
  return { hechoAt: Date.now() };
}

export async function desactivarMeetAction(businessId: string): Promise<MeetState> {
  try {
    await disconnectIntegration(businessId, "google_meet");
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo desactivar. Intenta de nuevo." };
  }
  revalidatePath("/ajustes/complementos/meet");
  revalidatePath("/ajustes/complementos");
  return { hechoAt: Date.now() };
}
