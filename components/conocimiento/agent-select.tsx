"use client";

import { useState, useTransition } from "react";
import { Bot } from "lucide-react";

import { setAgentAction } from "@/lib/actions/knowledge";
import { SelectNative } from "@/components/ui/select-native";
import type { AiAgent, KnowledgeDocument } from "@/types";

/**
 * Que agente usa este documento: todos, o uno solo.
 *
 * Para negocios con un agente por flujo. El caso que lo pidio: The Body Shop
 * tiene un agente al detal y otro mayorista, y su PDF de condiciones
 * mayoristas era el unico documento que hablaba de pagos y envios. Con el
 * conocimiento compartido, al cliente que preguntaba como pagar un shampoo le
 * llegaban el pedido minimo y la factura con NIT.
 *
 * Con un solo agente no hay nada que elegir y no aparece, salvo que el
 * documento ya este asignado (por ejemplo, a un agente que se borro): ahi se
 * ensena para poder devolverlo a todos.
 */
export function AgentSelect({
  businessId,
  document,
  agents,
}: {
  businessId: string;
  document: KnowledgeDocument;
  agents: AiAgent[];
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (agents.length < 2 && !document.agentId) return null;

  // Asignado a un agente que ya no esta: el documento no lo usa nadie.
  const huerfano = document.agentId !== null && !agents.some((a) => a.id === document.agentId);

  function guardar(agentId: string) {
    startTransition(async () => {
      const r = await setAgentAction(businessId, document.id, agentId || null);
      setError(r.ok ? null : r.message);
    });
  }

  return (
    <span className="flex flex-wrap items-center gap-2">
      <label className="inline-flex items-center gap-1 text-xs text-muted-foreground">
        <Bot className="size-3.5" aria-hidden />
        Lo usa
        <SelectNative
          aria-label={`Agente que usa ${document.title}`}
          className="h-8 w-56 text-xs"
          value={document.agentId ?? ""}
          disabled={pending}
          onChange={(e) => guardar(e.target.value)}
          title="Solo ese agente responde con este documento y puede enviarlo. Los demas no lo ven."
        >
          <option value="">Todos los agentes</option>
          {agents.map((a) => (
            <option key={a.id} value={a.id}>
              Solo {a.name}
            </option>
          ))}
          {huerfano && <option value={document.agentId ?? ""}>Un agente que ya no existe</option>}
        </SelectNative>
      </label>
      {huerfano && (
        <span className="text-[11px] text-destructive">Ningun agente lo esta usando</span>
      )}
      {error && <span className="text-[11px] text-destructive">{error}</span>}
    </span>
  );
}
