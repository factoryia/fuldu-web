"use client";

import { useState, useTransition } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { anotarSaldoDeIaAction } from "@/lib/actions/plataforma";
import type { CuentaDeIa } from "@/lib/api";
import { toast } from "@/lib/toast";

const usd = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);

function numero(texto: string): number | null {
  const limpio = texto.trim().replace(",", ".");
  if (limpio === "") return null;
  const n = Number(limpio);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

/**
 * Una cuenta de OpenAI: cuanto le queda, mas o menos, y donde se anota el
 * saldo despues de recargar.
 *
 * El numero es un estimado y la tarjeta lo dice: OpenAI no deja leer el saldo
 * real, asi que sale de lo anotado menos lo que fuldu ha medido desde entonces.
 */
export function SaldoDeCuenta({ cuenta }: { cuenta: CuentaDeIa }) {
  const [saldo, setSaldo] = useState("");
  const [minimo, setMinimo] = useState(cuenta.anotada ? String(cuenta.minimoUsd) : "");
  const [guardando, guardar] = useTransition();

  const saldoNuevo = numero(saldo);
  const minimoNuevo = minimo.trim() === "" ? 0 : numero(minimo);
  const valido = saldoNuevo !== null && minimoNuevo !== null;

  function anotar(e: React.FormEvent) {
    e.preventDefault();
    if (saldoNuevo === null || minimoNuevo === null) return;
    guardar(async () => {
      const r = await anotarSaldoDeIaAction(cuenta.cuenta, saldoNuevo, minimoNuevo);
      if (r.error) {
        toast.error(r.error);
        return;
      }
      setSaldo("");
      toast.success(`Saldo de ${cuenta.nombre} anotado: ${usd(saldoNuevo)}.`);
    });
  }

  return (
    <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-medium">{cuenta.nombre}</h2>
        {cuenta.baja && <Badge variant="warning">Por debajo del minimo</Badge>}
      </div>

      {cuenta.anotada ? (
        <>
          <p className="mt-3 text-2xl font-semibold tabular-nums">
            {usd(cuenta.estimadoUsd)}
            <span className="ml-2 text-sm font-normal text-muted-foreground">estimado</span>
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Anotaste {usd(cuenta.saldoUsd)}
            {cuenta.anotadoEn &&
              ` el ${new Date(cuenta.anotadoEn).toLocaleString("es-CO", {
                dateStyle: "medium",
                timeStyle: "short",
                timeZone: "America/Bogota",
              })}`}{" "}
            y desde entonces se han gastado {usd(cuenta.gastadoUsd)}.{" "}
            {cuenta.minimoUsd > 0
              ? `Llega un correo cuando baje de ${usd(cuenta.minimoUsd)}.`
              : "No tiene minimo: no llega correo de saldo bajo."}
          </p>
        </>
      ) : (
        <p className="mt-3 text-sm text-muted-foreground">
          Todavia no has anotado el saldo de esta cuenta. Sin eso no se puede avisar antes de que
          se acabe.
        </p>
      )}

      <form onSubmit={anotar} className="mt-4 flex flex-wrap items-end gap-3">
        <Field label="Saldo que ves hoy en OpenAI (USD)" htmlFor={`saldo-${cuenta.cuenta}`} className="w-56">
          <Input
            id={`saldo-${cuenta.cuenta}`}
            inputMode="decimal"
            placeholder="Ej. 50"
            value={saldo}
            onChange={(e) => setSaldo(e.target.value)}
          />
        </Field>
        <Field label="Avisarme por debajo de (USD)" htmlFor={`minimo-${cuenta.cuenta}`} className="w-52">
          <Input
            id={`minimo-${cuenta.cuenta}`}
            inputMode="decimal"
            placeholder="Sin aviso"
            value={minimo}
            onChange={(e) => setMinimo(e.target.value)}
          />
        </Field>
        <Button type="submit" disabled={guardando || !valido}>
          {guardando ? "Guardando..." : "Anotar saldo"}
        </Button>
      </form>
    </section>
  );
}
