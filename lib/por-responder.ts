import { conversationCanal } from "@/lib/cuentas";
import { agenteContestaEnElChat, type AgentesDeLaBandeja } from "@/lib/inbox-agente";
import { estadoVentanaWhatsApp } from "@/lib/whatsapp-window";
import type { Conversation } from "@/types";

/** Lo que un agente puede tardar en contestar antes de darlo por perdido. */
const PACIENCIA_MS = 15 * 60 * 1000;

/**
 * Los chats que le tocan a una persona, el que mas espera primero.
 *
 * Un chat que lleva un agente no cuenta recien llegado: esta por contestarlo,
 * y proponer otra respuesta encima le mandaria dos al cliente. Si a los quince
 * minutos sigue sin respuesta, algo paso y ya es de alguien.
 *
 * Los que no se pueden contestar con un texto van al final: un WhatsApp de hace
 * un mes no puede tapar al cliente que escribio hoy.
 */
export function porResponder(
  conversaciones: Conversation[],
  agentes: AgentesDeLaBandeja,
  ahora = Date.now(),
): Conversation[] {
  return conversaciones
    .filter((c) => c.status === "OPEN" && c.lastMessageDirection === "INBOUND")
    .filter((c) => {
      if (c.assignedTo || !agenteContestaEnElChat(c, agentes)) return true;
      return ahora - new Date(c.lastMessageAt).getTime() >= PACIENCIA_MS;
    })
    .sort(
      (a, b) =>
        Number(impedimento(a, ahora) !== null) - Number(impedimento(b, ahora) !== null) ||
        new Date(a.lastMessageAt).getTime() - new Date(b.lastMessageAt).getTime(),
    );
}

/**
 * Por que no se puede contestar con un texto desde aqui, o null si se puede.
 *
 * El correo lleva asunto y destinatario, y un WhatsApp con la ventana cerrada
 * solo admite plantilla: los dos se resuelven dentro del chat.
 */
export function impedimento(c: Conversation, ahora = Date.now()): string | null {
  if (conversationCanal(c) === "gmail") return "Es un correo: respóndelo desde el chat";
  if (estadoVentanaWhatsApp(c, ahora) === "cerrada") return "Pasaron 24 horas: necesita una plantilla";
  return null;
}
