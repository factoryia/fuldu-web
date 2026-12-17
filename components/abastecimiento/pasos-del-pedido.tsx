"use client";

import { cn } from "@/lib/utils";

export type PasoDelPedido = "contar" | "revisar";

/**
 * Los tres pasos del pedido de la sede: contar lo manual, revisar y confirmar
 * (mockups 1 y 2, 12 nov 2026). Contar y Revisar se pueden abrir en cualquier
 * orden; Confirmar solo dice si el pedido ya se envio.
 */
export function PasosDelPedido({
  actual,
  faltanPorContar,
  enviado,
  alCambiar,
}: {
  actual: PasoDelPedido;
  faltanPorContar: number;
  enviado: boolean;
  alCambiar: (paso: PasoDelPedido) => void;
}) {
  const pasos: { id: PasoDelPedido; texto: string }[] = [
    {
      id: "contar",
      texto: faltanPorContar === 0 ? "1 · Contar: listo" : "1 · Contar",
    },
    { id: "revisar", texto: "2 · Revisar" },
  ];
  return (
    <nav aria-label="Pasos del pedido" className="flex flex-wrap gap-2">
      {pasos.map((p) => {
        const aqui = !enviado && p.id === actual;
        const listo = p.id === "contar" && faltanPorContar === 0;
        return (
          <button
            key={p.id}
            type="button"
            aria-current={aqui ? "step" : undefined}
            onClick={() => alCambiar(p.id)}
            className={cn(
              "h-9 flex-1 whitespace-nowrap rounded-lg px-2 text-xs font-medium transition-colors sm:flex-none sm:px-3 sm:text-sm",
              aqui
                ? "bg-foreground text-background"
                : listo
                  ? "bg-[var(--success)]/12 text-[var(--success)]"
                  : "bg-muted text-muted-foreground hover:text-foreground",
            )}
          >
            {p.texto}
          </button>
        );
      })}
      <span
        aria-current={enviado ? "step" : undefined}
        className={cn(
          "flex h-9 flex-1 items-center justify-center whitespace-nowrap rounded-lg px-2 text-xs font-medium sm:flex-none sm:px-3 sm:text-sm",
          enviado
            ? "bg-[var(--success)]/12 text-[var(--success)]"
            : "bg-muted text-muted-foreground",
        )}
      >
        {enviado ? "3 · Confirmado" : "3 · Confirmar"}
      </span>
    </nav>
  );
}
