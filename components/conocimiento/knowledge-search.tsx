"use client";

import { useState, useTransition } from "react";
import { Search } from "lucide-react";

import { searchKnowledgeAction } from "@/lib/actions/knowledge";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { KnowledgeSearchResult } from "@/types";

/**
 * Busca en el conocimiento sin pasar por el agente.
 *
 * Es la herramienta de diagnostico: cuando un agente responde mal, aqui se ve
 * si el problema es que no encuentra la informacion o que, encontrandola,
 * responde mal. Sin esto solo queda adivinar.
 */
export function KnowledgeSearch({ businessId }: { businessId: string }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<KnowledgeSearchResult[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <section className="rounded-xl border border-border p-5">
      <div className="flex items-center gap-2">
        <Search className="size-4 text-muted-foreground" aria-hidden />
        <h2 className="text-sm font-medium">Comprobar que encuentra</h2>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">
        Escribe una pregunta de cliente y mira que fragmentos recupera. Si no sale lo que
        esperabas, falta informacion o esta escrita de otra forma.
      </p>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!query.trim()) return;
          setError(null);
          startTransition(async () => {
            const r = await searchKnowledgeAction(businessId, query);
            if (r.error) {
              setError(r.error);
              setResults(null);
            } else {
              setResults(r.results ?? []);
            }
          });
        }}
        className="mt-4 flex gap-2"
      >
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Hacen envios los sabados?"
        />
        <Button type="submit" loading={pending} disabled={!query.trim()}>
          Buscar
        </Button>
      </form>

      {error && (
        <Alert variant="error" className="mt-4">
          {error}
        </Alert>
      )}

      {results && (
        <div className="mt-4">
          {results.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No encontro nada. Anade esa informacion como nota o documento.
            </p>
          ) : (
            <ul className="space-y-2">
              {results.map((r, i) => (
                <li key={i} className="rounded-lg border border-border p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-medium">
                      {r.documentTitle ?? "Sin titulo"}
                    </span>
                    <span
                      className={`shrink-0 text-[11px] ${
                        r.relevant ? "text-[var(--success)]" : "text-subtle"
                      }`}
                    >
                      {r.relevant ? "lo usaria" : "lo descartaria"} ·{" "}
                      {(r.score * 100).toFixed(0)}%
                    </span>
                  </div>
                  <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-muted-foreground">
                    {r.text}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
