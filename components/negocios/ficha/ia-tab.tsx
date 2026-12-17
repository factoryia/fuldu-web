"use client";

import { useState, useTransition } from "react";
import { Wallet } from "lucide-react";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { BarraDeCupo } from "@/components/ia/barra-de-cupo";
import { recargarIaAction } from "@/lib/actions/plataforma";
import { toast } from "@/lib/toast";
import type { ConsumoIa, RecargaIa } from "@/types";

/**
 * El cupo de IA del negocio, visto desde la plataforma, y las recargas.
 *
 * El cupo mensual no se toca aqui: es del plan, y se cambia en la ficha del
 * plan para todos sus negocios a la vez. Lo que es de este negocio en concreto
 * son las recargas, que no vencen y se gastan cuando el cupo no alcanza.
 */
export function IaTab({
  businessId,
  consumo,
  recargas,
}: {
  businessId: string;
  consumo: ConsumoIa;
  recargas: RecargaIa[];
}) {
  const [monto, setMonto] = useState("");
  const [nota, setNota] = useState("");
  const [guardando, guardar] = useTransition();

  const usd = Number(monto.replace(",", "."));

  function recargar(e: React.FormEvent) {
    e.preventDefault();
    guardar(async () => {
      const r = await recargarIaAction(businessId, usd, nota);
      if (r.error) {
        toast.error(r.error);
        return;
      }
      setMonto("");
      setNota("");
      toast.success(`Se recargaron ${usd} dolares de IA.`);
    });
  }

  return (
    <div className="space-y-4">
      <BarraDeCupo consumo={consumo} paraLaPlataforma />

      <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
        <h2 className="text-sm font-medium">Recargar saldo de IA</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          No vence: se usa cuando se acaba el cupo del plan, este mes o cualquier
          otro. No cobra nada; el cobro, si lo hay, va por fuera.
        </p>

        <form onSubmit={recargar} className="mt-4 grid gap-3 sm:grid-cols-[10rem_1fr_auto] sm:items-end">
          <Field label="Dolares" htmlFor="recarga-usd">
            <Input
              id="recarga-usd"
              inputMode="decimal"
              placeholder="10"
              value={monto}
              onChange={(e) => setMonto(e.target.value)}
            />
          </Field>
          <Field label="Nota (opcional)" htmlFor="recarga-nota">
            <Input
              id="recarga-nota"
              maxLength={200}
              placeholder="Pago por transferencia del 26 de septiembre"
              value={nota}
              onChange={(e) => setNota(e.target.value)}
            />
          </Field>
          <Button type="submit" disabled={guardando || !(usd > 0)}>
            {guardando ? "Recargando..." : "Recargar"}
          </Button>
        </form>
      </section>

      <section className="rounded-xl border border-border bg-card">
        <h2 className="px-4 pt-4 text-sm font-medium sm:px-5">Recargas</h2>
        {recargas.length === 0 ? (
          <EmptyState
            icon={Wallet}
            title="Sin recargas"
            description="Este negocio solo tiene el cupo de su plan."
          />
        ) : (
          <ul className="mt-2 divide-y divide-border">
            {recargas.map((r) => (
              <li key={r.id} className="flex items-baseline justify-between gap-3 px-4 py-2.5 sm:px-5">
                <div className="min-w-0">
                  <p className="text-sm tabular-nums">{dolares(r.usd)}</p>
                  {r.nota && <p className="truncate text-xs text-muted-foreground">{r.nota}</p>}
                </div>
                <time className="shrink-0 text-xs text-muted-foreground" dateTime={r.creadoEn}>
                  {new Intl.DateTimeFormat("es-CO", { dateStyle: "medium" }).format(new Date(r.creadoEn))}
                </time>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function dolares(valor: number): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(valor);
}
