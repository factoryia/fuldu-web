"use client";

import { useEffect } from "react";

import { markReadAction } from "@/lib/actions/inbox";
import { anotarLecturaPropia } from "./lectura-propia";

/** Aviso local: la fila deja de verse en negrita sin esperar al refresco. */
export const INBOX_LEIDO = "inbox:leido";

/**
 * Lo que se marco como leido en esta pestana, y cuando.
 *
 * Existe porque el aviso local se puede perder: la lista de la bandeja carga
 * aparte (Suspense) y, si se abre un chat directo por URL, el chat se monta y
 * avisa ANTES de que la lista exista para oirlo. La lista lee esto al montarse
 * y no se le escapa ninguno.
 */
const marcadas = new Map<string, number>();

export function anotarLeida(conversationId: string, cuando = Date.now()) {
  marcadas.set(conversationId, cuando);
}

export function leidasEnEstaPestana(): Map<string, number> {
  return new Map(marcadas);
}

/**
 * Marca la conversacion como vista al abrirla.
 *
 * Va en un componente propio y no en la pagina porque la pagina es de
 * servidor, y marcar como leido es un efecto de "alguien esta mirando esto",
 * no de "alguien pidio estos datos". Meterlo en el render del servidor lo
 * dispararia tambien cuando algo precargue la ruta sin que nadie la vea.
 *
 * Se dispara una vez por conversacion. El servidor ademas no escribe si ya
 * estaba leida, asi que repetirlo no cuesta nada.
 *
 * La lista se actualiza en dos pasos ligeros: un evento local quita la
 * negrita al instante. El eco del WebSocket se ignora (lectura-propia): si
 * hiciera router.refresh() volveria a pedir el layout entero (~15 s).
 */
export function MarkRead({ conversationId }: { conversationId: string }) {
  useEffect(() => {
    anotarLecturaPropia(conversationId);
    anotarLeida(conversationId);
    window.dispatchEvent(new CustomEvent(INBOX_LEIDO, { detail: { id: conversationId } }));
    void markReadAction(conversationId);
  }, [conversationId]);

  return null;
}
