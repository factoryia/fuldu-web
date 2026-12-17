import { Suspense } from "react";

import { getAgentState } from "@/lib/api";
import { AgentSwitch } from "@/components/inbox/agent-switch";

/**
 * Interruptor del agente, fuera del camino critico del hilo.
 *
 * Pedirlo junto a mensajes bloqueaba la apertura del chat. Con Suspense el
 * hilo pinta ya y el interruptor aparece cuando llega.
 */
export async function AgentSwitchSlot({ conversationId }: { conversationId: string }) {
  const estado = await getAgentState(conversationId).catch(() => null);
  if (!estado) return null;
  // La key es el estado: el interruptor guarda el suyo y, sin ella, un
  // refresco -el aviso de que alguien puso el canal en "Persona" o tomo el
  // chat- traia el estado nuevo y el boton seguia ensenando el viejo.
  return (
    <AgentSwitch
      key={`${estado.on}|${estado.reason ?? ""}|${estado.until ?? ""}`}
      conversationId={conversationId}
      estado={estado}
    />
  );
}

export function AgentSwitchFallback() {
  return <span className="inline-block h-9 w-[9.5rem] animate-pulse rounded-lg bg-muted" />;
}

export function AgentSwitchLazy({ conversationId }: { conversationId: string }) {
  return (
    <Suspense fallback={<AgentSwitchFallback />}>
      <AgentSwitchSlot conversationId={conversationId} />
    </Suspense>
  );
}
