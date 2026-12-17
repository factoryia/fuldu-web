"use client";

import { startTransition, useActionState, useId, useState, type FormEvent } from "react";
import { Check, ListChecks } from "lucide-react";

import {
  saveDailySummarySourcesAction,
  type DailySummarySourcesState,
} from "@/lib/actions/resumen-diario";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import type { DailySummarySources } from "@/types";

const initial: DailySummarySourcesState = {};

/**
 * Que informacion puede usar el resumen diario: agenda, notas, PQRS...
 *
 * La lista viene del backend tal cual, con lo que este negocio puede usar
 * segun sus modulos: aqui no se decide que fuentes existen ni cuales aplican.
 * Solo se pintan las disponibles; las demas ni se ofrecen, y pedirlas a mano
 * responde 400.
 *
 * Es un formulario aparte del de la hora y los destinatarios porque se guarda
 * aparte: cada boton guarda lo suyo y no pisa lo del otro. Lo que se marca se
 * lleva en el cliente sobre lo que trae la pagina, como en los destinatarios,
 * para que una revalidacion no borre lo que se lleva elegido sin guardar.
 */
export function FuentesDelResumenForm({
  businessId,
  fuentes,
}: {
  businessId: string;
  fuentes: DailySummarySources;
}) {
  const [state, formAction, pending] = useActionState(
    saveDailySummarySourcesAction.bind(null, businessId),
    initial,
  );
  const [tocadas, setTocadas] = useState<Record<string, boolean>>({});
  const id = useId();

  const disponibles = fuentes.sources.filter((f) => f.available);
  const elegidas = new Set(fuentes.selectedSources);
  const marcada = (clave: string) => tocadas[clave] ?? elegidas.has(clave);

  // onSubmit y no action={...}, por lo mismo que en el formulario de arriba:
  // despues de un error, lo marcado tiene que seguir como se dejo.
  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    startTransition(() => formAction(datos));
  }

  return (
    <form onSubmit={enviar} className="space-y-5">
      <h3 id={`${id}-titulo`} className="text-sm font-medium">
        Informacion incluida
      </h3>

      {state.error && <Alert variant="error">{state.error}</Alert>}
      {state.savedAt && !state.error && <Alert variant="success">Guardado.</Alert>}

      <fieldset aria-labelledby={`${id}-titulo`} className="space-y-2">
        <p className="text-xs text-muted-foreground">
          Elige que informacion puede usar el asistente para armar el resumen. Solo salen las
          que tu negocio tiene disponibles.
        </p>

        {disponibles.length === 0 ? (
          <EmptyState
            icon={ListChecks}
            title="Sin informacion para elegir"
            description="Tu negocio no tiene ninguna fuente de informacion disponible para el resumen diario."
          />
        ) : (
          <ul className="divide-y divide-border rounded-2xl border border-border">
            {disponibles.map((f) => (
              <li key={f.key}>
                <label className="flex cursor-pointer items-start gap-3 px-4 py-3">
                  <input
                    type="checkbox"
                    name="sources"
                    value={f.key}
                    checked={marcada(f.key)}
                    onChange={(e) => {
                      const valor = e.target.checked;
                      setTocadas((t) => ({ ...t, [f.key]: valor }));
                    }}
                    className="mt-0.5 size-4 shrink-0 accent-primary"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium">{f.name}</span>
                    <span className="block text-xs text-muted-foreground">{f.description}</span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
        )}
      </fieldset>

      <Button type="submit" loading={pending}>
        {!pending && <Check aria-hidden />}
        Guardar informacion incluida
      </Button>
    </form>
  );
}
