"use client";

import { useState, useTransition } from "react";
import { Send, X } from "lucide-react";

import { setSendableAction } from "@/lib/actions/knowledge";
import { cn } from "@/lib/utils";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { KnowledgeDocument } from "@/types";

/**
 * Decide si el agente puede mandarle este documento a un cliente.
 *
 * Marcarlo pide una descripcion y no se puede saltar. No es burocracia: esa
 * frase es lo unico que el modelo lee para decidir si es lo que el cliente
 * pide, y sin ella un archivo llamado "doc_final_v2.pdf" es indistinguible de
 * cualquier otro. Desmarcarlo, en cambio, es inmediato: quitar algo de
 * circulacion no puede costar mas que ponerlo.
 */
export function SendableToggle({
  businessId,
  document,
}: {
  businessId: string;
  document: KnowledgeDocument;
}) {
  const [abierto, setAbierto] = useState(false);
  const [descripcion, setDescripcion] = useState(document.sendDescription ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (!document.hasFile) {
    return (
      <span
        className="text-[11px] text-subtle"
        title="Es una nota escrita, no un archivo: no hay nada que enviar"
      >
        —
      </span>
    );
  }

  function guardar(sendable: boolean) {
    startTransition(async () => {
      const r = await setSendableAction(businessId, document.id, sendable, descripcion);
      if (r.ok) {
        setAbierto(false);
        setError(null);
      } else {
        setError(r.message);
      }
    });
  }

  if (document.sendable) {
    return (
      <span className="flex items-center gap-2">
        <span
          className="inline-flex items-center gap-1 rounded border border-primary/30 bg-primary/10 px-1.5 py-px text-[10px] font-medium text-primary"
          title={document.sendDescription ?? undefined}
        >
          <Send className="size-2.5" strokeWidth={2.2} aria-hidden />
          Se puede enviar
        </span>
        <Button variant="ghost" size="sm" loading={pending} onClick={() => guardar(false)}>
          Quitar
        </Button>
      </span>
    );
  }

  if (!abierto) {
    return (
      <Button variant="ghost" size="sm" onClick={() => setAbierto(true)}>
        <Send aria-hidden />
        Permitir enviar
      </Button>
    );
  }

  return (
    <div className="w-full max-w-sm space-y-2 rounded-lg border border-border bg-card p-3">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          Describelo para el agente: es lo que lee para saber si es lo que el cliente pide.
        </p>
        <button
          type="button"
          onClick={() => setAbierto(false)}
          className="text-muted-foreground hover:text-foreground"
          aria-label="Cerrar"
        >
          <X className="size-3.5" aria-hidden />
        </button>
      </div>

      {error && <Alert variant="error">{error}</Alert>}

      <Input
        value={descripcion}
        onChange={(e) => setDescripcion(e.target.value)}
        maxLength={300}
        placeholder="Menu de platos y precios al publico"
        className="text-sm"
      />

      <div className="flex gap-2">
        <Button
          size="sm"
          loading={pending}
          disabled={!descripcion.trim()}
          onClick={() => guardar(true)}
        >
          Permitir
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setAbierto(false)}>
          Cancelar
        </Button>
      </div>
    </div>
  );
}
