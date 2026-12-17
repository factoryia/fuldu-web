"use server";

import {
  BackendError,
  escribirEnElChatDePrueba,
  mensajesDelChatDePrueba,
  nuevaConversacionDePrueba,
  type MensajeDePrueba,
} from "@/lib/api";

export type ResultadoDelChat<T> = { ok: true; valor: T } | { ok: false; message: string };

const CONVERSACION = /^prueba-[a-z0-9-]{6,64}$/;

function fallo(e: unknown, porDefecto: string): { ok: false; message: string } {
  return { ok: false, message: e instanceof BackendError ? e.message : porDefecto };
}

/** Una conversacion nueva: el cliente de prueba empieza de cero, sin el carrito de la anterior. */
export async function nuevaConversacionDePruebaAction(businessId: string): Promise<ResultadoDelChat<string>> {
  try {
    return { ok: true, valor: (await nuevaConversacionDePrueba(businessId)).conversacion };
  } catch (e) {
    return fallo(e, "No se pudo abrir el chat de prueba.");
  }
}

export async function escribirEnElChatDePruebaAction(
  businessId: string,
  conversacion: string,
  texto: string,
): Promise<ResultadoDelChat<MensajeDePrueba[]>> {
  const limpio = texto.trim();
  if (!limpio) return { ok: false, message: "Escribe un mensaje." };
  if (limpio.length > 4096) return { ok: false, message: "El mensaje es demasiado largo." };
  if (!CONVERSACION.test(conversacion)) return { ok: false, message: "Esa no es una conversacion de prueba." };
  try {
    return { ok: true, valor: await escribirEnElChatDePrueba(businessId, conversacion, limpio) };
  } catch (e) {
    return fallo(e, "No se pudo enviar el mensaje.");
  }
}

export async function mensajesDelChatDePruebaAction(
  businessId: string,
  conversacion: string,
): Promise<ResultadoDelChat<MensajeDePrueba[]>> {
  if (!CONVERSACION.test(conversacion)) return { ok: false, message: "Esa no es una conversacion de prueba." };
  try {
    return { ok: true, valor: await mensajesDelChatDePrueba(businessId, conversacion) };
  } catch (e) {
    return fallo(e, "No se pudieron leer los mensajes.");
  }
}
