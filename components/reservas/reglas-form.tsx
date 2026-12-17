"use client";

import { useActionState, useEffect, useState } from "react";
import { SlidersHorizontal } from "lucide-react";

import { guardarReglasAction, type HorarioState } from "@/lib/actions/horario";
import { toast } from "@/lib/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ReglasDeReserva } from "@/types";

const inicial: HorarioState = {};

const numeroClass = "h-9 w-[6.75rem] shadow-none tabular-nums";

const DIAS = [
  { id: "MONDAY", label: "Lunes" },
  { id: "TUESDAY", label: "Martes" },
  { id: "WEDNESDAY", label: "Miércoles" },
  { id: "THURSDAY", label: "Jueves" },
  { id: "FRIDAY", label: "Viernes" },
  { id: "SATURDAY", label: "Sábado" },
  { id: "SUNDAY", label: "Domingo" },
] as const;

/**
 * Hasta cuando se pide reserva para el mismo dia, con cuanta anticipacion y
 * para cuantos se reserva.
 *
 * La hora limite es para PEDIR, no la hora de la reserva: hasta las 7:00 pm
 * se reserva para esa noche a las 8, 9 o 10. Puede ser distinta por dia (el
 * fin de semana hasta las 8). Vacio es "sin limite propio", y asi se quita
 * una regla.
 */
export function ReglasForm({
  businessId,
  reglas,
}: {
  businessId: string;
  reglas: ReglasDeReserva;
}) {
  const [estado, guardar, guardando] = useActionState(
    guardarReglasAction.bind(null, businessId),
    inicial,
  );

  // Controlados por lo mismo que el horario: React 19 vacia los campos no
  // controlados al terminar la accion, y se borraria lo recien escrito.
  const [conCorte, setConCorte] = useState(reglas.lastBookingTime != null);
  const [conPorDia, setConPorDia] = useState(Object.keys(reglas.sameDayLimits ?? {}).length > 0);
  const [porDia, setPorDia] = useState<Record<string, string>>(
    Object.fromEntries(Object.entries(reglas.sameDayLimits ?? {}).map(([d, h]) => [d, (h ?? "").slice(0, 5)])),
  );
  const [corte, setCorte] = useState(reglas.lastBookingTime?.slice(0, 5) ?? "19:00");
  const [dias, setDias] = useState(reglas.maxDaysAhead?.toString() ?? "");
  const [personas, setPersonas] = useState(reglas.maxPartySize?.toString() ?? "");

  useEffect(() => {
    if (estado.error) toast.error(estado.error);
    else if (estado.guardadoAt) toast.success("Reglas guardadas.");
  }, [estado]);

  return (
    <form action={guardar} className="overflow-hidden rounded-xl border border-border">
      <header className="border-b border-border px-4 py-3">
        <h3 className="flex items-center gap-2 text-sm font-medium">
          <SlidersHorizontal className="size-4 text-muted-foreground" aria-hidden />
          Reglas de reserva
        </h3>
        <p className="mt-0.5 text-xs text-muted-foreground">
          El agente no reserva por fuera de esto. Un campo vacio no limita.
        </p>
      </header>

      <ul className="divide-y divide-border">
        <li className="flex items-center justify-between gap-3 px-4 py-2.5">
          <label className="flex min-w-0 cursor-pointer items-center gap-3">
            <input
              type="checkbox"
              name="conCorte"
              checked={conCorte}
              onChange={(e) => setConCorte(e.target.checked)}
              className="size-4 shrink-0 rounded border-input accent-[var(--primary)]"
            />
            <span className="text-sm">
              <span className={conCorte ? "font-medium" : "text-muted-foreground"}>
                Hora límite para reservar el mismo día
              </span>
              <span className="block text-xs text-muted-foreground">
                Hasta esa hora se pide reserva para esa noche, a cualquier hora del horario.
                Después, esa noche es por orden de llegada; para otros días se reserva normal.
              </span>
            </span>
          </label>
          {conCorte ? (
            <Input
              type="time"
              name="lastBookingTime"
              aria-label="Hora límite general"
              value={corte}
              onChange={(e) => setCorte(e.target.value)}
              className={numeroClass}
            />
          ) : (
            <span className="shrink-0 text-sm text-muted-foreground">Sin límite</span>
          )}
        </li>

        {conCorte && (
          <li className="space-y-2 px-4 py-2.5">
            <label className="flex cursor-pointer items-center gap-3 text-sm">
              <input
                type="checkbox"
                name="conPorDia"
                checked={conPorDia}
                onChange={(e) => setConPorDia(e.target.checked)}
                className="size-4 shrink-0 rounded border-input accent-[var(--primary)]"
              />
              <span>
                Distinta por día
                <span className="block text-xs text-muted-foreground">
                  Ej.: lunes a miércoles hasta las 7:00 pm, viernes a domingo hasta las 8:00 pm.
                  Vacío = usa la general.
                </span>
              </span>
            </label>
            {conPorDia && (
              <div className="grid grid-cols-2 gap-2 pl-7 sm:grid-cols-4">
                {DIAS.map(({ id, label }) => (
                  <label key={id} className="space-y-1 text-xs text-muted-foreground">
                    <span>{label}</span>
                    <Input
                      type="time"
                      name={`limite_${id}`}
                      aria-label={`Hora límite del ${label.toLowerCase()}`}
                      value={porDia[id] ?? ""}
                      placeholder={corte}
                      onChange={(e) => setPorDia((p) => ({ ...p, [id]: e.target.value }))}
                      className="h-9 shadow-none tabular-nums"
                    />
                  </label>
                ))}
              </div>
            )}
          </li>
        )}

        <li className="flex items-center justify-between gap-3 px-4 py-2.5">
          <label htmlFor="maxDaysAhead" className="min-w-0 text-sm">
            <span className="font-medium">Anticipacion maxima</span>
            <span className="block text-xs text-muted-foreground">
              Dias hacia adelante que se puede reservar
            </span>
          </label>
          <div className="flex shrink-0 items-center gap-2">
            <Input
              id="maxDaysAhead"
              type="number"
              name="maxDaysAhead"
              min={0}
              max={366}
              inputMode="numeric"
              placeholder="Sin limite"
              value={dias}
              onChange={(e) => setDias(e.target.value)}
              className={numeroClass}
            />
            <span className="w-14 text-xs text-muted-foreground">dias</span>
          </div>
        </li>

        <li className="flex items-center justify-between gap-3 px-4 py-2.5">
          <label htmlFor="maxPartySize" className="min-w-0 text-sm">
            <span className="font-medium">Maximo por reserva</span>
            <span className="block text-xs text-muted-foreground">
              Grupos mas grandes los coordina tu equipo
            </span>
          </label>
          <div className="flex shrink-0 items-center gap-2">
            <Input
              id="maxPartySize"
              type="number"
              name="maxPartySize"
              min={1}
              max={100}
              inputMode="numeric"
              placeholder="Sin limite"
              value={personas}
              onChange={(e) => setPersonas(e.target.value)}
              className={numeroClass}
            />
            <span className="w-14 text-xs text-muted-foreground">personas</span>
          </div>
        </li>
      </ul>

      <div className="flex items-center justify-end border-t border-border bg-muted/40 px-4 py-3">
        <Button type="submit" loading={guardando}>
          Guardar reglas
        </Button>
      </div>
    </form>
  );
}
