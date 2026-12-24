"use server";

import { revalidatePath } from "next/cache";

import { BackendError, getConversation, sendReply, suggestReply } from "@/lib/api";
import { impedimento } from "@/lib/por-responder";

/**
 * Una respuesta escrita por la IA que espera el visto bueno de una persona.
 *
 * `hasta` es el ultimo mensaje que tenia el chat al redactarla. Viaja de ida y
 * vuelta para no enviar una respuesta a algo que ya no es lo ultimo que se dijo.
 */
export interface Propuesta {
  texto: string;
  hasta: string;
}

export type ResultadoDeProponer = { propuesta: Propuesta; error?: undefined } | { propuesta?: undefined; error: string };

const CAMBIO = "El chat cambió desde que se preparó esta respuesta. Pide otra o abre el chat.";

/** Redacta la respuesta de un chat. NO envia nada. */
export async function proponerRespuestaAction(conversationId: string): Promise<ResultadoDeProponer> {
  try {
    // El chat se lee ANTES de redactar: si llega algo mientras tanto, `hasta`
    // queda viejo y el envio se detiene, que es lo que tiene que pasar.
    const chat = await getConversation(conversationId);
    if (chat.lastMessageDirection === "OUTBOUND") return { error: "Este chat ya tiene respuesta." };
    const { suggestion } = await suggestReply(conversationId);
    if (!suggestion?.trim()) return { error: "La IA no supo qué responder. Abre el chat para contestar." };
    return { propuesta: { texto: suggestion.trim(), hasta: chat.lastMessageAt } };
  } catch (e) {
    return {
      error:
        e instanceof BackendError && (e.status === 403 || e.status === 404)
          ? "No tienes acceso a este chat."
          : "La IA no pudo proponer una respuesta ahora. Intenta de nuevo.",
    };
  }
}

/** Envia lo que la persona aprobo, solo si el chat sigue donde estaba. */
export async function enviarPropuestaAction(
  conversationId: string,
  texto: string,
  hasta: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const contenido = texto.trim();
  if (!contenido) return { ok: false, error: "La respuesta está vacía." };

  try {
    const chat = await getConversation(conversationId);
    if (chat.lastMessageAt !== hasta || chat.lastMessageDirection === "OUTBOUND") {
      return { ok: false, error: CAMBIO };
    }
    const motivo = impedimento(chat);
    if (motivo) return { ok: false, error: `${motivo}.` };
    await sendReply(conversationId, contenido, {});
  } catch (e) {
    if (e instanceof BackendError) {
      return {
        ok: false,
        error: e.status === 502 ? "El proveedor no aceptó el mensaje. No se envió; intenta de nuevo." : e.message,
      };
    }
    return { ok: false, error: "No se pudo confirmar el envío. Abre el chat antes de intentarlo otra vez." };
  }

  revalidatePath(`/inbox/${conversationId}`);
  revalidatePath("/inbox");
  revalidatePath("/inicio");
  return { ok: true };
}
