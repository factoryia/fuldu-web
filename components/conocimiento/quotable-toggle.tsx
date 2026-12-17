"use client";

import { useState, useTransition } from "react";
import { BookOpen, BookX } from "lucide-react";

import { setQuotableAction } from "@/lib/actions/knowledge";
import { Button } from "@/components/ui/button";
import type { KnowledgeDocument } from "@/types";

/**
 * Decide si el agente se apoya en este documento para responder.
 *
 * Es una decision distinta de "se puede enviar", y por eso es otro control.
 * El caso que lo pidio: MvL subio las Condiciones Generales del seguro y su
 * agente empezo a contestarlo todo desde ahi. Un clausulado es largo y denso,
 * gana casi cualquier busqueda por parecido y ahoga al material comercial.
 * Antes la unica salida era borrarlo, y con el se iba tambien la posibilidad
 * de mandarselo al cliente que lo pide, que es justo lo que si se queria.
 *
 * Solo aparece apagado, como aviso, o encendido cuando alguien lo apago: un
 * documento normal no necesita anunciar que hace lo que todos hacen.
 */
export function QuotableToggle({
  businessId,
  document,
}: {
  businessId: string;
  document: KnowledgeDocument;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function guardar(quotable: boolean) {
    startTransition(async () => {
      const r = await setQuotableAction(businessId, document.id, quotable);
      setError(r.ok ? null : r.message);
    });
  }

  if (document.quotable) {
    return (
      <Button
        variant="ghost"
        size="sm"
        loading={pending}
        onClick={() => guardar(false)}
        title="El agente dejara de responder con este documento. Se conserva entero y se
               puede seguir enviando."
      >
        <BookX aria-hidden />
        No responder con el
      </Button>
    );
  }

  return (
    <span className="flex flex-wrap items-center gap-2">
      <span
        className="inline-flex items-center gap-1 rounded border border-border bg-muted px-1.5 py-px text-[10px] font-medium text-muted-foreground"
        title="Sigue guardado y se puede enviar, pero el agente no contesta apoyandose en el"
      >
        <BookX className="size-2.5" strokeWidth={2.2} aria-hidden />
        No se usa para responder
      </span>
      <Button variant="ghost" size="sm" loading={pending} onClick={() => guardar(true)}>
        <BookOpen aria-hidden />
        Volver a usarlo
      </Button>
      {error && <span className="text-[11px] text-destructive">{error}</span>}
    </span>
  );
}
