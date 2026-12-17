"use client";

import { useState, useTransition } from "react";
import { BookOpen, Send, Sparkles } from "lucide-react";

import { previewAgentAction } from "@/lib/actions/agents";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { AgentPreview } from "@/types";

const SUGERENCIAS = [
  "A que hora abren?",
  "Cuanto cuesta el envio?",
  "Quiero hacer una devolucion",
];

/**
 * Prueba el agente sin enviar nada a ningun cliente.
 *
 * Ademas de la respuesta se muestra el contexto que uso. Es lo que convierte
 * "mi agente contesta mal" en algo accionable: si la lista sale vacia, falta
 * conocimiento; si trae el fragmento correcto y aun asi responde mal, el
 * problema esta en el comportamiento o en el tono.
 */
export function AgentPreviewBox({
  businessId,
  agentId,
}: {
  businessId: string;
  agentId: string;
}) {
  const [message, setMessage] = useState("");
  const [result, setResult] = useState<AgentPreview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const probar = (texto: string) => {
    if (!texto.trim()) return;
    setError(null);
    startTransition(async () => {
      const r = await previewAgentAction(businessId, agentId, texto);
      if (r.error) {
        setError(r.error);
        setResult(null);
      } else {
        setResult(r.preview ?? null);
      }
    });
  };

  return (
    <section className="rounded-xl border border-border p-5">
      <div className="flex items-center gap-2">
        <Sparkles className="size-4 text-primary" aria-hidden />
        <h3 className="text-sm font-medium">Probar el agente</h3>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">
        Escribe lo que preguntaria un cliente. No se envia nada a nadie.
      </p>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          probar(message);
        }}
        className="mt-4 flex gap-2"
      >
        <Input
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Hola, tienen envio a domicilio?"
          maxLength={2000}
        />
        <Button type="submit" loading={pending} disabled={!message.trim()}>
          <Send aria-hidden />
          Probar
        </Button>
      </form>

      {!result && !error && (
        <div className="mt-3 flex flex-wrap gap-2">
          {SUGERENCIAS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => {
                setMessage(s);
                probar(s);
              }}
              className="rounded-full border border-border px-3 py-1 text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      {error && (
        <Alert variant="error" className="mt-4">
          {error}
        </Alert>
      )}

      {result && (
        <div className="mt-5 space-y-4">
          <div>
            <p className="text-xs font-medium text-muted-foreground">Respuesta</p>
            <div className="mt-2 flex justify-end">
              <p className="max-w-[85%] whitespace-pre-wrap rounded-2xl bg-chat-out px-3.5 py-2.5 text-sm leading-relaxed text-chat-out-foreground">
                {result.reply}
              </p>
            </div>
          </div>

          <div className="border-t border-border pt-3">
            <div className="flex items-center gap-1.5">
              <BookOpen className="size-3.5 text-muted-foreground" aria-hidden />
              <p className="text-xs font-medium text-muted-foreground">
                {result.context.length === 0
                  ? "No encontro nada en tu base de conocimiento"
                  : `Uso ${result.context.length} fragmento${result.context.length > 1 ? "s" : ""} de tu conocimiento`}
              </p>
            </div>

            {result.context.length === 0 ? (
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                Por eso responde de forma generica. Sube un documento o escribe una nota con
                esta informacion y vuelve a probar.
              </p>
            ) : (
              <ul className="mt-2 space-y-2">
                {result.context.map((c, i) => (
                  <li key={i} className="rounded-lg border border-border p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-medium">
                        {c.documentTitle ?? "Sin titulo"}
                      </span>
                      <span
                        className={`shrink-0 text-[11px] ${
                          c.relevant ? "text-[var(--success)]" : "text-subtle"
                        }`}
                      >
                        {c.relevant ? "usado" : "descartado"} · {(c.score * 100).toFixed(0)}%
                      </span>
                    </div>
                    <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-muted-foreground">
                      {c.text}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
