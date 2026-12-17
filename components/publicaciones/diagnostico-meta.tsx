"use client";

import { useActionState } from "react";
import { Stethoscope } from "lucide-react";

import { diagnosticarAction, type DiagnosticoState } from "@/lib/actions/comentarios";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

const inicial: DiagnosticoState = {};

/**
 * Que le deja hacer Meta a cada canal conectado.
 *
 * Existe por una pregunta que no se puede contestar desde dentro: si una
 * publicacion llega sin foto, sin texto y con el autor en blanco, ¿es que no
 * los tiene, o es que Meta no nos los da? La API contesta 200 y omite lo que
 * no puede dar, asi que los dos casos se ven identicos. Aqui se le pregunta
 * directamente y se ensena la respuesta cruda.
 *
 * Los permisos salen tal como los nombra Meta, sin traducir. Es lo unico que
 * sirve para buscarlos en su consola, que es donde se arreglan.
 */
export function DiagnosticoMeta({ businessId }: { businessId: string }) {
  const [state, revisar, revisando] = useActionState(
    diagnosticarAction.bind(null, businessId),
    inicial,
  );

  return (
    <form action={revisar} className="space-y-3">
      <Button type="submit" variant="ghost" size="sm" disabled={revisando}>
        <Stethoscope className="size-4" aria-hidden />
        {revisando ? "Preguntando a Meta..." : "¿Por que falta informacion?"}
      </Button>

      {state.error && <Alert variant="error">{state.error}</Alert>}

      {state.canales?.length === 0 && (
        <Alert variant="info">
          No hay ningun canal de Facebook o Instagram conectado y activo.
        </Alert>
      )}

      {state.canales?.map((c) => (
        <div key={`${c.canal}-${c.cuenta}`} className="rounded-lg border border-border bg-card p-3">
          <p className="text-sm font-medium">
            {c.canal}
            <span className="ml-2 font-normal text-muted-foreground">{c.cuenta}</span>
          </p>

          <p className="mt-1 text-sm text-muted-foreground">{c.prueba}</p>

          <p className="mt-2 text-xs text-muted-foreground">
            Permisos que Meta reconoce:{" "}
            {c.permisos.length === 0 ? "ninguno" : c.permisos.join(", ")}
          </p>
        </div>
      ))}
    </form>
  );
}
