"use client";

import { useActionState } from "react";

import { draftAgentAction, type DraftState } from "@/lib/actions/agents";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { AgentCapabilities } from "./agent-capabilities";
import type { AccionVisible } from "@/lib/agente-acciones";
import type { AgentChannel, AgentDraft } from "@/types";

const initial: DraftState = {};

/**
 * El paso de "cuentamelo con tus palabras".
 *
 * Existe porque el formulario de un agente empieza en un cuadro de texto vacio
 * que dice "Comportamiento", y ahi es donde el dueno de un negocio se queda
 * parado: sabe como quiere atender, no como se le escribe eso a una maquina.
 *
 * Acepta las dos formas de llegar: contarlo aqui, o pegar lo que ya le escribio
 * una IA que conoce el negocio. En los dos casos el borrador se arma con las
 * acciones reales de este agente, no con las que esa IA invente.
 *
 * Lo que sale NO se guarda: precarga el formulario para que el dueno lo lea.
 */
export function DescribeAgent({
  businessId,
  businessName,
  acciones,
  onDraft,
  channel = null,
  sinLista = false,
  herramientasElegidas = null,
}: {
  businessId: string;
  businessName: string;
  acciones: AccionVisible[];
  onDraft: (draft: AgentDraft) => void;
  /** Para que canal es: el borrador de uno de Instagram habla de comentarios y DM. */
  channel?: AgentChannel | null;
  /** Cuando la lista de capacidades ya se ve al lado, no se repite aqui. */
  sinLista?: boolean;
  /**
   * Las herramientas manuales elegidas en el alta (fase 4): el borrador solo
   * describe esas. null = no se pueden elegir; el backend usa las que apliquen.
   */
  herramientasElegidas?: ReadonlySet<string> | null;
}) {
  const [state, formAction, pending] = useActionState(
    async (prev: DraftState, formData: FormData) => {
      const r = await draftAgentAction(businessId, prev, formData);
      if (r.draft) onDraft(r.draft);
      return r;
    },
    initial,
  );

  return (
    <div className="space-y-5">
      {!sinLista && (
        <AgentCapabilities acciones={acciones} businessName={businessName} channel={channel} />
      )}

      <form action={formAction} className="space-y-4">
        {state.error && <Alert variant="error">{state.error}</Alert>}
        <input type="hidden" name="channel" value={channel ?? ""} />
        {herramientasElegidas && (
          <>
            <input type="hidden" name="conHerramientas" value="1" />
            {[...herramientasElegidas].map((k) => (
              <input key={k} type="hidden" name="tools" value={k} />
            ))}
          </>
        )}

        <div className="space-y-1.5">
          <label htmlFor="description" className="text-sm font-medium">
            Cuentale que debe hacer, o pega lo que ya te escribio otra IA
          </label>
          <p className="text-xs text-muted-foreground">
            Un parrafo basta: que atiende, que no, y cuando pasar a una persona.
            Si ya se lo contaste a ChatGPT o Claude, pega aqui su respuesta.
          </p>
          <textarea
            id="description"
            name="description"
            rows={7}
            minLength={40}
            required
            disabled={pending}
            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none transition-colors placeholder:text-muted-foreground/60 focus-visible:border-ring disabled:opacity-60"
            placeholder={
              "Ejemplo: Atendemos pensiones y Crea Patrimonio. Que resuelva dudas " +
              "de productos, simule cuando tenga edad y aporte, y si piden un " +
              "descuento o estan molestos, que lo pase a una persona."
            }
          />
        </div>

        <Button type="submit" loading={pending}>
          {pending ? "Armando el agente..." : "Armar el agente"}
        </Button>
      </form>
    </div>
  );
}
