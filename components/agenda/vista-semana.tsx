"use client";

import { cn } from "@/lib/utils";
import type { Appointment } from "@/types";
import { DIAS, claveDia, esHoy, hora, semanaDe } from "./calendario";
import { claseColorCita } from "./colores";

/**
 * La semana, en siete columnas.
 *
 * No dibuja una rejilla horaria de 24 filas a proposito: un negocio no atiende
 * de madrugada y esa rejilla deja tres cuartas partes de la pantalla vacias
 * para que se lean cuatro citas. Las citas se apilan por orden dentro de su
 * dia, que es como se consultan.
 */
export function VistaSemana({
  referencia,
  citas,
  onCita,
}: {
  referencia: Date;
  citas: Appointment[];
  onCita?: (cita: Appointment) => void;
}) {
  const dias = semanaDe(referencia);

  const porDia = new Map<string, Appointment[]>();
  for (const c of citas) {
    const k = claveDia(c.startsAt);
    porDia.set(k, [...(porDia.get(k) ?? []), c]);
  }

  return (
    <div className="overflow-x-auto">
      <div className="grid min-w-[720px] grid-cols-7 overflow-hidden rounded-xl border border-border">
        {dias.map((dia, i) => {
          const delDia = porDia.get(claveDia(dia)) ?? [];
          const hoy = esHoy(dia);

          return (
            <div
              key={i}
              className={cn(
                "min-h-[240px] border-r border-border last:border-r-0",
                hoy && "bg-primary/[0.04]",
              )}
            >
              <div
                className={cn(
                  "border-b border-border px-2 py-2 text-center",
                  hoy ? "bg-primary/10" : "bg-secondary/40",
                )}
              >
                <div className="text-[11px] uppercase tracking-[0.04em] text-muted-foreground">
                  {DIAS[i]}
                </div>
                <div
                  className={cn(
                    "text-sm tabular-nums",
                    hoy ? "font-semibold text-primary" : "text-foreground",
                  )}
                >
                  {dia.getDate()}
                </div>
              </div>

              <div className="flex flex-col gap-1 p-1.5">
                {delDia.length === 0 && (
                  <span className="px-1 py-2 text-center text-[11px] text-subtle">—</span>
                )}

                {delDia.map((c) => {
                  const tint = c.active ? claseColorCita(c.color) : null;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => onCita?.(c)}
                      className={cn(
                        "rounded-md border px-1.5 py-1 text-left transition-colors",
                        tint
                          ? cn(tint, "hover:opacity-90")
                          : c.active
                            ? "border-primary/25 bg-primary/10 hover:bg-primary/20"
                            : "border-border bg-secondary opacity-60",
                      )}
                    >
                      <span className="block text-[11px] font-medium tabular-nums">
                        {hora(c.startsAt)}
                      </span>
                      <span
                        className={cn(
                          "block truncate text-[11px]",
                          !c.active && "line-through",
                        )}
                      >
                        {c.title}
                      </span>
                      <span className="block truncate text-[10.5px] text-muted-foreground">
                        {c.displayName}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
