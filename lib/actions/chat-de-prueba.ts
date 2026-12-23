"use server";

import {
  BackendError,
  escribirEnElChatDePrueba,
  listConversationsPage,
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

/** Una prueba ya hecha, como sale en "Pruebas anteriores". */
export interface PruebaAnterior {
  id: string;
  /** La referencia con la que se abre y se sigue escribiendo: "prueba-...". */
  conversacion: string;
  /** Lo ultimo que se dijo. Null si no era texto. */
  ultimo: string | null;
  cuando: string;
}

export interface PaginaDePruebas {
  pruebas: PruebaAnterior[];
  hayMas: boolean;
  /** Desde donde sigue la pagina siguiente. */
  cursor: { before: string; beforeId: string } | null;
}

/**
 * Las pruebas ya hechas, de la mas reciente a la mas vieja: los mismos hilos de
 * la lista "Pruebas" de la bandeja. El servidor pide PUT_AGENTES.
 */
export async function pruebasAnterioresAction(
  businessId: string,
  cursor?: { before: string; beforeId: string },
): Promise<ResultadoDelChat<PaginaDePruebas>> {
  try {
    const pagina = await listConversationsPage(businessId, { pruebas: true, limit: 20, counts: false, ...cursor });
    const ultima = pagina.items[pagina.items.length - 1];
    return {
      ok: true,
      valor: {
        pruebas: pagina.items
          .filter((c) => CONVERSACION.test(c.contactRef))
          .map((c) => ({
            id: c.id,
            conversacion: c.contactRef,
            ultimo: c.lastMessagePreview,
            cuando: c.lastMessageAt,
          })),
        hayMas: pagina.hasMore && ultima !== undefined,
        cursor: ultima ? { before: ultima.lastMessageAt, beforeId: ultima.id } : null,
      },
    };
  } catch (e) {
    return fallo(e, "No se pudieron leer las pruebas anteriores.");
  }
}
