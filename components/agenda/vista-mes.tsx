"use client";

import { cn } from "@/lib/utils";
import type { Appointment } from "@/types";
import { DIAS, claveDia, esHoy, hora, rejillaDelMes } from "./calendario";
import { claseColorCita } from "./colores";

/**
 * El mes completo.
 *
 * Cada dia muestra hasta dos citas y un "+N" si hay mas. Apilar seis en una
 * celda de mes no se lee: la vista de mes sirve para ver DONDE hay carga, y
 * para el detalle esta la de semana. El clic en el dia abre la lista; el clic
 * en una cita abre el dialogo de edicion.
 */
export function VistaMes({
  referencia,
  citas,
  onDia,
  onCita,
}: {
  referencia: Date;
  citas: Appointment[];
  onDia: (dia: Date) => void;
  onCita?: (cita: Appointment) => void;
}) {
  const dias = rejillaDelMes(referencia);
  const mesActual = referencia.getMonth();

  const porDia = new Map<string, Appointment[]>();
  for (const c of citas) {
    const k = claveDia(c.startsAt);
    porDia.set(k, [...(porDia.get(k) ?? []), c]);
  }

  return (
    <div className="overflow-hidden rounded-xl border border-border">
      <div className="grid grid-cols-7 border-b border-border bg-secondary/40">
        {DIAS.map((d) => (
          <div
            key={d}
            className="px-2 py-1.5 text-center text-[11px] font-medium uppercase tracking-[0.04em] text-muted-foreground"
          >
            {d}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7">
        {dias.map((dia, i) => {
          const delMes = dia.getMonth() === mesActual;
          const delDia = porDia.get(claveDia(dia)) ?? [];
          const hoy = esHoy(dia);

          return (
            <div
              key={i}
              role="button"
              tabIndex={0}
              onClick={() => onDia(dia)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onDia(dia);
                }
              }}
              className={cn(
                "min-h-[92px] cursor-pointer border-b border-r border-border p-1.5 text-left align-top transition-colors last:border-r-0 hover:bg-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                // Los dias de fuera del mes se apagan en vez de ocultarse: la
                // semana tiene siete dias siempre, y un hueco vacio confunde.
                !delMes && "bg-secondary/20",
                (i + 1) % 7 === 0 && "border-r-0",
              )}
            >
              <span
                className={cn(
                  "inline-flex size-6 items-center justify-center rounded-full text-xs tabular-nums",
                  hoy && "bg-primary-solid font-semibold text-primary-foreground",
                  !hoy && delMes && "text-foreground",
                  !hoy && !delMes && "text-subtle",
                )}
              >
                {dia.getDate()}
              </span>

              <span className="mt-1 flex flex-col gap-0.5">
                {delDia.slice(0, 2).map((c) => {
                  const tint = c.active ? claseColorCita(c.color) : null;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onCita?.(c);
                      }}
                      className={cn(
                        "truncate rounded border px-1 py-px text-left text-[10.5px] leading-tight",
                        tint
                          ? tint
                          : c.active
                            ? "border-transparent bg-primary/12 text-primary"
                            : "border-transparent bg-secondary text-subtle line-through",
                        !c.active && "opacity-60 line-through",
                      )}
                      title={`${hora(c.startsAt)} · ${c.title} · ${c.displayName}`}
                    >
                      {hora(c.startsAt)} {c.title}
                    </button>
                  );
                })}
                {delDia.length > 2 && (
                  <span className="px-1 text-[10.5px] text-muted-foreground">
                    +{delDia.length - 2} mas
                  </span>
                )}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
