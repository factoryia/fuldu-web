"use client";

import { MessageCard } from "./message-card";
import { MessageForm } from "./message-form";
import { useRef, useEffect } from "react";
import { MessageLoading } from "./message-loading";
import { baseDelPedido, origenesFueraDeOrden, versionesSinOrigen } from "@/lib/sitios";
import type { SiteFragmentRef as Fragment, SiteMessage, SiteModel, SiteUsage } from "@/types";

interface Props {
  businessId: string;
  projectId: string;
  /** El chat; lo consulta ProjectView cada 5 s (en Nextly, refetchInterval). */
  messages: SiteMessage[];
  /** Hay una version generandose (`working` o un ultimo mensaje del usuario). */
  generando: boolean;
  models: SiteModel[];
  usage: SiteUsage | null;
  puedeEditar: boolean;
  activeFragment: Fragment | null;
  setActiveFragment: (fragment: Fragment | null) => void;
  onEnviado: (message: SiteMessage) => void;
}

export const MessagesContainer = ({
  businessId,
  projectId,
  messages,
  generando,
  models,
  usage,
  puedeEditar,
  activeFragment,
  setActiveFragment,
  onEnviado,
}: Props) => {
  const bottomRef = useRef<HTMLDivElement>(null);
  const lastAssistantMessageIdRef = useRef<string | null>(null);

  // Auto-set active fragment from last assistant message
  useEffect(() => {
    // La ultima respuesta que dejo version (si la ultima fue un error, la de antes).
    const lastAssistantMessage = messages.findLast((message) => message.role === "ASSISTANT" && message.fragment);
    if (lastAssistantMessage?.fragment && lastAssistantMessage.id !== lastAssistantMessageIdRef.current) {
      setActiveFragment(lastAssistantMessage.fragment);
      lastAssistantMessageIdRef.current = lastAssistantMessage.id;
    }
  }, [messages, setActiveFragment]);

  // Scroll to bottom on new messages (jsdom no tiene scrollIntoView)
  useEffect(() => {
    bottomRef.current?.scrollIntoView?.({ behavior: "smooth", block: "end" });
  }, [messages.length, generando]);

  // El modelo del ultimo pedido, para seguir con el mismo.
  const modeloPreferido = messages.findLast((m) => m.role === "USER")?.model ?? null;
  // El cambio sale de la version que se esta viendo, no siempre de la ultima.
  const base = baseDelPedido(activeFragment, messages);
  const origenes = origenesFueraDeOrden(messages);
  const sinOrigen = versionesSinOrigen(messages);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto">
        <ol aria-label="Conversación" className="space-y-6 px-4 py-5">
          {messages.map((message) => (
            <li key={message.id} data-rol={message.role}>
              <MessageCard
                content={message.content}
                role={message.role}
                fragment={message.fragment}
                origen={message.fragment ? (origenes.get(message.fragment.id) ?? null) : null}
                puedeEstarIncompleta={!!message.fragment && sinOrigen.has(message.fragment.id)}
                isActiveFragment={!!message.fragment && activeFragment?.id === message.fragment.id}
                onFragmentClick={() => message.fragment && setActiveFragment(message.fragment)}
                type={message.type}
              />
            </li>
          ))}
          {generando && (
            <li>
              <MessageLoading />
            </li>
          )}
        </ol>
        <div ref={bottomRef} />
      </div>

      <div className="shrink-0 p-3 pt-2">
        <MessageForm
          businessId={businessId}
          projectId={projectId}
          models={models}
          usage={puedeEditar ? usage : null}
          generando={generando}
          modeloPreferido={modeloPreferido}
          puedeEditar={puedeEditar}
          base={base}
          onEnviado={onEnviado}
        />
      </div>
    </div>
  );
};

export default MessagesContainer;
