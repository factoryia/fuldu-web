"use client";

import { useState } from "react";
import { Check, MessageSquare, PanelTop } from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatUsd } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Wallet } from "@/types";

const PAQUETES: readonly {
  usd: number;
  cents: number;
  hint: string;
  destacado?: boolean;
}[] = [
  { usd: 10, cents: 1_000, hint: "Para probar envios" },
  { usd: 25, cents: 2_500, hint: "El mas usado", destacado: true },
  { usd: 50, cents: 5_000, hint: "Varias plantillas al mes" },
  { usd: 100, cents: 10_000, hint: "Equipo que escribe todos los dias" },
];

/**
 * Saldo y paquetes de recarga.
 *
 * Meta cobra cada conversacion que se inicia y cada plantilla. Ese costo se
 * cubre aqui. El cobro con tarjeta se conecta despues: recargar deja el
 * paquete elegido a la vista, listo para esa pasarela.
 */
export function SaldoPanel({ wallet }: { wallet: Wallet }) {
  const [elegido, setElegido] = useState<(typeof PAQUETES)[number]>(PAQUETES[1]);

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-2xl border border-primary/15 bg-primary/[0.07] p-5 sm:p-6">
        <p className="text-xs font-medium text-muted-foreground">Saldo actual</p>
        <p className="mt-1 text-3xl font-semibold tabular-nums tracking-tight">
          {formatUsd(wallet.cents)}
        </p>
        <p className="mt-2 max-w-lg text-sm text-muted-foreground">
          Cubre lo que Meta cobra por cada conversacion de WhatsApp y por cada
          plantilla. El plan no incluye esos envios: limita cuantos numeros
          puedes conectar.
        </p>
      </section>

      <section>
        <h2 className="text-sm font-medium">Recargar</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Elige un paquete. El cobro con tarjeta se conecta a continuacion:
          cuando este listo, recargas desde aqui.
        </p>

        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {PAQUETES.map((p) => {
            const activo = elegido.usd === p.usd;
            return (
              <li key={p.usd}>
                <button
                  type="button"
                  onClick={() => setElegido(p)}
                  className={cn(
                    "flex w-full items-start justify-between gap-3 rounded-xl border p-4 text-left transition-colors",
                    activo
                      ? "border-primary/40 bg-primary/[0.07]"
                      : "border-border bg-card hover:bg-accent/40",
                  )}
                >
                  <span>
                    <span className="block text-lg font-semibold tabular-nums">
                      {formatUsd(p.cents)}
                    </span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">{p.hint}</span>
                  </span>
                  {p.destacado && (
                    <span className="rounded-md bg-background px-1.5 py-0.5 text-[11px] font-medium">
                      Sugerido
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button type="button" disabled title="El cobro con tarjeta se conecta a continuacion">
            Recargar {formatUsd(elegido.cents)}
          </Button>
          <p className="text-xs text-muted-foreground">
            El saldo ya esta en tu cuenta. Falta la pasarela para sumar fondos.
          </p>
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card p-4 sm:p-6">
        <h2 className="text-sm font-medium">En que se gasta</h2>
        <ul className="mt-3 space-y-3 text-sm">
          <li className="flex gap-3">
            <MessageSquare className="mt-0.5 size-4 shrink-0 text-muted-foreground" strokeWidth={1.7} aria-hidden />
            <span>
              <span className="font-medium">Conversacion de WhatsApp.</span>{" "}
              <span className="text-muted-foreground">
                Meta cobra cuando tu negocio escribe primero, o cuando se abre
                una ventana nueva con un cliente.
              </span>
            </span>
          </li>
          <li className="flex gap-3">
            <PanelTop className="mt-0.5 size-4 shrink-0 text-muted-foreground" strokeWidth={1.7} aria-hidden />
            <span>
              <span className="font-medium">Plantilla.</span>{" "}
              <span className="text-muted-foreground">
                Cada envio de una plantilla aprobada tiene costo. Sin saldo no
                se puede escribir fuera de la ventana de 24 horas.
              </span>
            </span>
          </li>
          <li className="flex gap-3">
            <Check className="mt-0.5 size-4 shrink-0 text-muted-foreground" strokeWidth={1.7} aria-hidden />
            <span>
              <span className="font-medium">Lo que no cobra.</span>{" "}
              <span className="text-muted-foreground">
                Leer, el correo y las respuestas dentro de la ventana abierta
                no descuentan de este saldo.
              </span>
            </span>
          </li>
        </ul>
      </section>
    </div>
  );
}
