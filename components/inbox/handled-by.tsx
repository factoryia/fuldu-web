import { Bot, User } from "lucide-react";

import type { Conversation } from "@/types";

interface Props {
  conversation: Conversation;
  currentUserId: string;
  /** Nombre de cada miembro del equipo, para no mostrar un identificador. */
  teamNames: Record<string, string>;
  /**
   * Si a este chat le contesta un agente solo. Depende de su CANAL -el
   * interruptor "Agente / Persona" y los agentes que lo atienden-, no de que
   * el negocio tenga alguno encendido: ver agenteContestaEnElChat.
   */
  aiActive: boolean;
}

/**
 * Quien lleva esta conversacion ahora mismo.
 *
 * Es la pregunta que se hace cualquiera al abrir la bandeja, y hasta ahora no
 * tenia respuesta a la vista: habia que entrar al hilo y deducirlo por quien
 * habia escrito lo ultimo.
 *
 * Dos estados, no tres. Que no haya ningun agente contestando es cierto y es
 * importante, pero repetirlo en todas las filas de la bandeja lo convierte en
 * ruido, y un aviso que sale siempre acaba sin mirarse: sin agente, la fila
 * no marca nada.
 */
export function HandledBy({ conversation, currentUserId, teamNames, aiActive }: Props) {
  if (conversation.status === "RESOLVED") {
    return null;
  }

  if (conversation.assignedTo) {
    const mia = conversation.assignedTo === currentUserId;
    const nombre = mia ? "Tu" : (teamNames[conversation.assignedTo] ?? "Un companero");

    return (
      <span
        className="inline-flex shrink-0 items-center gap-1 rounded border border-border px-1.5 py-px text-[10px] font-medium text-muted-foreground"
        title={mia ? "La estas atendiendo tu" : `La atiende ${nombre}`}
      >
        <User className="size-2.5" strokeWidth={2.2} aria-hidden />
        {nombre}
      </span>
    );
  }

  if (aiActive) {
    return (
      <span
        className="inline-flex shrink-0 items-center gap-1 rounded border border-primary/30 bg-primary/10 px-1.5 py-px text-[10px] font-medium text-primary"
        title="La lleva un agente. En cuanto escribas, pasa a ti."
      >
        <Bot className="size-2.5" strokeWidth={2.2} aria-hidden />
        Agente
      </span>
    );
  }

  // Sin agente que conteste no se marca nada: ni el canal en "Persona" ni un
  // canal sin agentes que lo atiendan son de un agente.
  return null;
}
