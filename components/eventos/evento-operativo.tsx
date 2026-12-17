"use client";

import { PartyPopper, Sparkles } from "lucide-react";

import { clockTime } from "@/lib/format";
import {
  EVENT_ATTENDANCE_LABEL,
  RESERVATION_SOURCE_LABEL,
  type Evento,
  type Reservation,
} from "@/types";

export interface ContadoresEvento {
  reservas: number;
  personas: number;
  conDecoracion: number;
  sinDecoracion: number;
  agente: number;
  manuales: number;
  canceladas: number;
  enPie: number;
}

export function contarReservasDelEvento(reservas: Reservation[]): ContadoresEvento {
  const activas = reservas.filter((r) => r.active);
  return {
    reservas: reservas.length,
    personas: activas.reduce((s, r) => s + r.partySize, 0),
    conDecoracion: activas.filter((r) => r.decoration).length,
    sinDecoracion: activas.filter((r) => !r.decoration).length,
    agente: reservas.filter((r) => r.source === "AGENT").length,
    manuales: reservas.filter((r) => r.source !== "AGENT").length,
    canceladas: reservas.filter((r) => r.status === "CANCELLED").length,
    enPie: activas.length,
  };
}

/**
 * Vista operativa de un evento: condicion, contadores y reservas asociadas.
 */
export function EventoOperativo({
  evento,
  reservas,
}: {
  evento: Evento;
  reservas: Reservation[];
}) {
  const c = contarReservasDelEvento(reservas);
  const ordenadas = [...reservas].sort(
    (a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime(),
  );

  return (
    <div className="mt-3 space-y-3 border-t border-border pt-3">
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {evento.attendanceCondition && (
          <span>
            <span className="font-medium text-foreground">Condicion:</span>{" "}
            {EVENT_ATTENDANCE_LABEL[evento.attendanceCondition]}
          </span>
        )}
        <span>
          <span className="font-medium text-foreground">Reservas:</span> {c.enPie} en pie
          {c.canceladas > 0 ? ` · ${c.canceladas} canceladas` : ""}
        </span>
        <span>
          <span className="font-medium text-foreground">Personas:</span> {c.personas}
        </span>
        <span>
          <span className="font-medium text-foreground">Decoracion:</span> {c.conDecoracion} /{" "}
          {c.sinDecoracion} sin
        </span>
        <span>
          <span className="font-medium text-foreground">Origen:</span> {c.agente} agente ·{" "}
          {c.manuales} manuales
        </span>
      </div>

      {evento.agentInstruction && (
        <p className="text-xs text-muted-foreground">
          <span className="font-medium text-foreground">Instruccion:</span>{" "}
          {evento.agentInstruction}
        </p>
      )}

      {ordenadas.length === 0 ? (
        <p className="text-sm text-muted-foreground">Todavia no hay reservas ligadas a este evento.</p>
      ) : (
        <ul className="space-y-1.5">
          {ordenadas.map((r) => (
            <li
              key={r.id}
              className={`flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-sm ${
                r.active ? "" : "text-muted-foreground line-through"
              }`}
            >
              <span className="tabular-nums font-medium">{clockTime(r.startsAt)}</span>
              <span>{r.displayName}</span>
              <span className="text-xs text-muted-foreground">
                {r.partySize}p · {RESERVATION_SOURCE_LABEL[r.source]}
              </span>
              {r.decoration && (
                <Sparkles className="size-3 text-muted-foreground" aria-label="Decoracion" />
              )}
              {!r.active && (
                <span className="text-[11px] no-underline">{r.status === "NO_SHOW" ? "No vino" : "Cancelada"}</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Resumen corto de reservas del evento (tarjeta o celda de tabla). */
export function ResumenEventoBadge({ reservas }: { reservas: Reservation[] }) {
  const c = contarReservasDelEvento(reservas);
  if (c.reservas === 0) {
    return <span className="text-xs text-muted-foreground">—</span>;
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
      <PartyPopper className="size-3.5" aria-hidden />
      {c.enPie} {c.enPie === 1 ? "reserva" : "reservas"} · {c.personas} personas
    </span>
  );
}
