"use server";

import { revalidatePath } from "next/cache";

import {
  BackendError,
  forgetVoiceProfile,
  learnFromConversation,
  rebuildStyle,
  setVoiceLearning,
  writeStyle,
  writeVoiceProfile,
  type EstiloDelNegocio,
  type PerfilDeVoz,
} from "@/lib/api";

const RUTA = "/conocimiento/como-hablamos";

export interface Resultado {
  error?: string;
  estilo?: EstiloDelNegocio;
}

export interface ResultadoPerfil {
  error?: string;
  perfil?: PerfilDeVoz;
}

/**
 * Aprende de un chat: lo lee entero y escribe como le hablas a esa persona.
 *
 * Devuelve el perfil para ensenarlo ahi mismo. Decir "guardado" sin ensenar
 * que se aprendio es lo que hacia pensar que el sistema no hacia nada.
 */
export async function aprenderDeLaConversacion(
  businessId: string,
  conversationId: string,
): Promise<ResultadoPerfil> {
  try {
    const perfil = await learnFromConversation(businessId, conversationId);
    revalidatePath(RUTA);
    revalidatePath("/inbox");
    return { perfil };
  } catch (e) {
    return {
      error: e instanceof BackendError ? e.message : "No se pudo aprender de este chat.",
    };
  }
}

export async function cambiarAprendizaje(
  businessId: string,
  profileId: string,
  learning: boolean,
): Promise<ResultadoPerfil> {
  try {
    const perfil = await setVoiceLearning(businessId, profileId, learning);
    revalidatePath(RUTA);
    return { perfil };
  } catch (e) {
    return { error: e instanceof BackendError ? e.message : "No se pudo cambiar." };
  }
}

export async function escribirPerfil(
  businessId: string,
  profileId: string,
  text: string,
): Promise<ResultadoPerfil> {
  try {
    const perfil = await writeVoiceProfile(businessId, profileId, text);
    revalidatePath(RUTA);
    return { perfil };
  } catch (e) {
    return { error: e instanceof BackendError ? e.message : "No se pudo guardar el perfil." };
  }
}

export async function olvidarPerfil(
  businessId: string,
  profileId: string,
): Promise<{ error?: string }> {
  try {
    await forgetVoiceProfile(businessId, profileId);
    revalidatePath(RUTA);
    return {};
  } catch (e) {
    return { error: e instanceof BackendError ? e.message : "No se pudo olvidar." };
  }
}

export async function reconstruir(businessId: string): Promise<Resultado> {
  return intentar(() => rebuildStyle(businessId), "reescribir la voz");
}

export async function escribir(businessId: string, text: string): Promise<Resultado> {
  return intentar(() => writeStyle(businessId, text), "guardar la voz");
}

async function intentar(
  llamada: () => Promise<EstiloDelNegocio>,
  que: string,
): Promise<Resultado> {
  try {
    const estilo = await llamada();
    revalidatePath(RUTA);
    return { estilo };
  } catch (e) {
    // El mensaje del backend dice el motivo y que hacer; se pasa tal cual.
    return { error: e instanceof BackendError ? e.message : `No se pudo ${que}.` };
  }
}
