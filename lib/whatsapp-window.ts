import { conversationCanal } from "@/lib/cuentas";
import type { Conversation } from "@/types";

/** Estado de la ventana gratis de WhatsApp (24 h desde el ultimo inbound). */
export type EstadoVentanaWhatsApp = "abierta" | "por_cerrar" | "cerrada";

const HORA_MS = 60 * 60 * 1000;
const VENTANA_MS = 24 * HORA_MS;
/** Aviso con 3 horas de anticipo, igual que la alarma de la campana. */
const ANTICIPO_MS = 3 * HORA_MS;

/**
 * Si este hilo sigue pudiendo recibir texto libre por WhatsApp.
 *
 * Solo aplica a WhatsApp (Meta / YCloud). En el resto de canales no hay esa
 * regla y se devuelve null.
 */
export function estadoVentanaWhatsApp(
  conversation: Conversation,
  ahora = Date.now(),
): EstadoVentanaWhatsApp | null {
  if (conversationCanal(conversation) !== "whatsapp") return null;

  const inbound = conversation.lastInboundAt;
  if (!inbound) return "cerrada";

  const edad = ahora - new Date(inbound).getTime();
  if (Number.isNaN(edad) || edad >= VENTANA_MS) return "cerrada";
  if (edad >= VENTANA_MS - ANTICIPO_MS) return "por_cerrar";
  return "abierta";
}

/** Minutos que quedan de ventana, si aun esta abierta o por cerrar. */
export function minutosRestantesVentana(
  conversation: Conversation,
  ahora = Date.now(),
): number | null {
  const inbound = conversation.lastInboundAt;
  if (!inbound) return null;
  const cierra = new Date(inbound).getTime() + VENTANA_MS;
  const resto = Math.ceil((cierra - ahora) / 60_000);
  return resto > 0 ? resto : 0;
}
