"use client";

import { useState, useTransition } from "react";
import { Sparkles, X } from "lucide-react";

import { resumirConversacionAction } from "@/lib/actions/inbox";
import { cn } from "@/lib/utils";

/**
 * El resumen del chat, para quien lo abre y no lo ha leido.
 *
 * Es para el equipo: no escribe nada en la conversacion ni se le envia al
 * cliente. Se pide al pulsar y no al abrir el hilo, porque cada resumen cuesta
 * una llamada al modelo y la mayoria de los chats se leen de un vistazo.
 */
export function ConversationSummary({ conversationId }: { conversationId: string }) {
  const [abierto, setAbierto] = useState(false);
  const [resumen, setResumen] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function pedir() {
    if (abierto) {
      setAbierto(false);
      return;
    }
    setAbierto(true);
    // El resumen de un chat que no ha cambiado no cambia: se pide una vez y se
    // guarda mientras el hilo siga abierto.
    if (resumen || pending) return;
    setError(null);
    startTransition(async () => {
      const r = await resumirConversacionAction(conversationId);
      if (r.ok) setResumen(r.summary);
      else setError(r.message);
    });
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={pedir}
        title="Resumir esta conversacion"
        aria-expanded={abierto}
        className={cn(
          "flex size-9 items-center justify-center rounded-lg transition-colors",
          abierto ? "bg-accent text-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground",
        )}
      >
        <Sparkles className="size-[18px]" strokeWidth={1.7} aria-hidden />
        <span className="sr-only">Resumir esta conversacion</span>
      </button>

      {abierto && (
        <div className="absolute right-0 top-11 z-20 w-80 rounded-xl border border-border bg-card p-3 shadow-md">
          <div className="flex items-start justify-between gap-2">
            <p className="text-xs font-medium text-muted-foreground">Resumen del chat</p>
            <button
              type="button"
              onClick={() => setAbierto(false)}
              className="text-muted-foreground hover:text-foreground"
              aria-label="Cerrar"
            >
              <X className="size-3.5" aria-hidden />
            </button>
          </div>

          {pending && <p className="mt-2 text-sm text-muted-foreground">Leyendo la conversacion...</p>}
          {error && <p className="mt-2 text-sm text-destructive">{error}</p>}
          {resumen && <p className="mt-2 whitespace-pre-line text-sm">{resumen}</p>}

          <p className="mt-3 text-[11px] text-subtle">
            Lo lee el equipo. No se le envia nada al cliente.
          </p>
        </div>
      )}
    </div>
  );
}
