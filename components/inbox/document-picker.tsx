"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Paperclip, Send, X } from "lucide-react";

import { cn } from "@/lib/utils";
import { sendDocumentAction } from "@/lib/actions/inbox";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { KnowledgeDocument } from "@/types";

/**
 * Manda uno de los documentos del negocio sin buscarlo en el computador.
 *
 * El agente ya podia hacerlo -la herramienta enviar_documento-, y una persona
 * no: tenia que tener el menu o el RUT guardado en su maquina y adjuntarlo a
 * mano cada vez.
 *
 * Solo salen los marcados como enviables en Conocimiento. Los demas son notas
 * internas del negocio y no estan pensados para que los lea un cliente; que no
 * aparezcan aqui es lo que impide mandarlos por error.
 */
export function DocumentPicker({
  conversationId,
  documents,
  disabled,
}: {
  conversationId: string;
  documents: KnowledgeDocument[];
  disabled?: boolean;
}) {
  const [abierto, setAbierto] = useState(false);
  const [elegido, setElegido] = useState<KnowledgeDocument | null>(null);
  const [caption, setCaption] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const panel = useRef<HTMLDivElement>(null);

  const enviables = documents.filter((d) => d.sendable && d.hasFile);

  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: MouseEvent) => {
      if (panel.current && !panel.current.contains(e.target as Node)) cerrar();
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      cerrar();
    };
    document.addEventListener("mousedown", fuera);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", fuera);
      document.removeEventListener("keydown", escape);
    };
  }, [abierto]);

  function cerrar() {
    setAbierto(false);
    setElegido(null);
    setCaption("");
    setError(null);
  }

  function enviar() {
    if (!elegido) return;
    startTransition(async () => {
      const r = await sendDocumentAction(conversationId, elegido.id, caption);
      if (r.ok) cerrar();
      else setError(r.message);
    });
  }

  return (
    <div className="relative" ref={panel}>
      <button
        type="button"
        onClick={() => setAbierto((v) => !v)}
        disabled={disabled}
        title={
          enviables.length === 0
            ? "No tienes documentos marcados para enviar"
            : "Enviar un documento del negocio"
        }
        aria-label="Enviar un documento del negocio"
        className={cn(
          "flex size-8 items-center justify-center rounded-lg transition-colors disabled:opacity-40",
          abierto
            ? "bg-primary/12 text-primary"
            : "text-muted-foreground hover:bg-accent hover:text-foreground",
        )}
      >
        <Paperclip className="size-[17px]" strokeWidth={1.7} aria-hidden />
      </button>

      {abierto && (
        <div
          role="dialog"
          aria-label={elegido ? elegido.title : "Documentos del negocio"}
          className="absolute bottom-10 left-0 z-30 w-[min(24rem,calc(100vw-3rem))] rounded-xl border border-border bg-popover p-3 shadow-md"
        >
          <div className="mb-2 flex items-center justify-between gap-3">
            <h3 className="text-sm font-medium">
              {elegido ? elegido.title : "Documentos del negocio"}
            </h3>
            <button
              type="button"
              onClick={cerrar}
              className="text-muted-foreground hover:text-foreground"
              aria-label="Cerrar"
            >
              <X className="size-4" aria-hidden />
            </button>
          </div>

          {error && (
            <div className="mb-2">
              <Alert variant="error">{error}</Alert>
            </div>
          )}

          {!elegido &&
            (enviables.length === 0 ? (
              <p className="py-3 text-xs text-muted-foreground">
                Ninguno de tus documentos esta marcado para enviar. Ve a Conocimiento,
                abre el que quieras mandar y marcalo como enviable.
              </p>
            ) : (
              <ul className="max-h-64 space-y-1 overflow-y-auto">
                {enviables.map((d) => (
                  <li key={d.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setElegido(d);
                        setError(null);
                      }}
                      className="w-full rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-accent"
                    >
                      <span className="block truncate text-sm">{d.title}</span>
                      {d.sendDescription && (
                        <span className="block truncate text-[11px] text-muted-foreground">
                          {d.sendDescription}
                        </span>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            ))}

          {elegido && (
            <div className="space-y-3">
              <Input
                value={caption}
                placeholder="Mensaje que lo acompana (opcional)"
                onChange={(e) => setCaption(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    enviar();
                  }
                }}
              />

              <p className="text-[11px] text-muted-foreground">
                Al enviarlo, la conversacion pasa a ti y el agente deja de contestarla.
              </p>

              <div className="flex items-center gap-2">
                <Button type="button" size="sm" loading={pending} onClick={enviar}>
                  {!pending && <Send aria-hidden />}
                  Enviar
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setElegido(null)}
                  disabled={pending}
                >
                  Cambiar
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
