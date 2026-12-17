"use client";

import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { setCupoIaAction } from "@/lib/actions/plataforma";
import { toast } from "@/lib/toast";

/**
 * Cuanto puede gastar en IA al mes cada negocio de este plan, en dolares.
 *
 * Vacio es sin tope, que es como estaban todos antes de que existiera el cupo.
 * Aplica desde ya y al mes en curso: bajarlo puede dejar a algun negocio sin
 * IA en el acto, y por eso se dice a cuantos negocios afecta.
 */
export function CupoIaDelPlan({
  planId,
  actual,
  negocios,
}: {
  planId: string;
  /** El cupo de hoy en dolares; null si no tiene tope. */
  actual: number | null;
  negocios: number;
}) {
  const [valor, setValor] = useState(actual === null ? "" : String(actual));
  const [guardando, guardar] = useTransition();

  const limpio = valor.trim().replace(",", ".");
  const usd = limpio === "" ? null : Number(limpio);
  const valido = usd === null || (Number.isFinite(usd) && usd >= 0);
  const cambio = usd !== actual;

  function guardarCupo(e: React.FormEvent) {
    e.preventDefault();
    guardar(async () => {
      const r = await setCupoIaAction(planId, usd);
      if (r.error) {
        toast.error(r.error);
        return;
      }
      toast.success(usd === null ? "El plan queda sin tope de IA." : `Cupo de IA: ${usd} dolares al mes.`);
    });
  }

  return (
    <section className="mb-6 rounded-xl border border-border bg-card p-4 sm:p-5">
      <h2 className="text-sm font-medium">Cupo de IA</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Cuanto puede gastar en IA cada negocio de este plan al mes, con la llave
        de mezzi. Al acabarse, su agente deja de contestar hasta que se le recargue
        o conecte su propia llave. Vacio es sin tope.
      </p>

      <form onSubmit={guardarCupo} className="mt-4 flex flex-wrap items-end gap-3">
        <Field
          label="Dolares al mes"
          htmlFor="cupo-ia"
          error={valido ? undefined : "Escribe un numero de dolares, o dejalo vacio."}
          className="w-40"
        >
          <Input
            id="cupo-ia"
            inputMode="decimal"
            placeholder="Sin tope"
            value={valor}
            aria-invalid={!valido}
            onChange={(e) => setValor(e.target.value)}
          />
        </Field>
        <Button type="submit" disabled={guardando || !valido || !cambio}>
          {guardando ? "Guardando..." : "Guardar"}
        </Button>
      </form>

      {cambio && negocios > 0 && (
        <p className="mt-3 text-xs text-muted-foreground">
          Aplica desde ya a {negocios === 1 ? "1 negocio" : `${negocios} negocios`}, contando lo
          que ya gastaron este mes.
        </p>
      )}
    </section>
  );
}
