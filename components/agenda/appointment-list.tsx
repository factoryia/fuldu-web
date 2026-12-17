"use client";

import { clockTime } from "@/lib/format";
import { CalendarDays, Clock, MessageCircle } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { APPOINTMENT_STATUS_LABEL, type Appointment } from "@/types";
import { cn } from "@/lib/utils";
import { claseBordeCita, claseSwatch } from "./colores";

/**
 * Las citas agrupadas por dia.
 *
 * La agrupacion se hace al pintar y no en el backend: el servidor no sabe en
 * que zona esta quien mira, y "que dia cae" depende de eso. Aqui el navegador
 * ya lo sabe. Cancelar / no asistio viven en el dialogo de la cita.
 */
export function AppointmentList({
  appointments,
  onCita,
}: {
  appointments: Appointment[];
  businessId: string;
  onCita?: (cita: Appointment) => void;
}) {
  if (appointments.length === 0) {
    return (
      <EmptyState
        icon={CalendarDays}
        title="No hay citas"
        description="Agenda una desde aqui, o deja que tus agentes las agenden solos cuando un cliente las pida por WhatsApp."
      />
    );
  }

  const porDia = new Map<string, Appointment[]>();
  for (const cita of appointments) {
    const dia = new Date(cita.startsAt).toLocaleDateString("es-CO", {
      weekday: "long",
      day: "numeric",
      month: "long",
    });
    porDia.set(dia, [...(porDia.get(dia) ?? []), cita]);
  }

  return (
    <div className="space-y-7">
      {Array.from(porDia.entries()).map(([dia, citas]) => (
        <section key={dia}>
          <h2 className="mb-2 text-xs font-medium uppercase tracking-[0.04em] text-muted-foreground">
            {dia}
          </h2>

          <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border">
            {citas.map((cita) => {
              const borde = cita.active ? claseBordeCita(cita.color) : null;
              const contenido = (
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {cita.color && cita.active && (
                      <span
                        className={cn("size-2.5 shrink-0 rounded-full", claseSwatch(cita.color))}
                        aria-hidden
                      />
                    )}
                    <span className="inline-flex items-center gap-1.5 text-sm font-medium tabular-nums">
                      <Clock className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
                      {hora(cita.startsAt)} – {hora(cita.endsAt)}
                    </span>

                    {!cita.active && (
                      <Badge variant={cita.status === "NO_SHOW" ? "warning" : "neutral"}>
                        {APPOINTMENT_STATUS_LABEL[cita.status]}
                      </Badge>
                    )}

                    {cita.conversationId && (
                      <span
                        className="inline-flex items-center gap-1 text-[11px] text-muted-foreground"
                        title="La agendo un agente desde una conversacion"
                      >
                        <MessageCircle className="size-3" aria-hidden />
                        desde el chat
                      </span>
                    )}
                  </div>

                  <p className={cita.active ? "text-sm" : "text-sm line-through opacity-60"}>
                    {cita.title}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">{cita.displayName}</p>
                  {cita.notes && (
                    <p className="text-xs text-muted-foreground">{cita.notes}</p>
                  )}
                </div>
              );

              return (
                <li key={cita.id}>
                  {onCita ? (
                    <button
                      type="button"
                      onClick={() => onCita(cita)}
                      className={cn(
                        "flex w-full items-start justify-between gap-4 px-4 py-3 text-left transition-colors hover:bg-accent/40",
                        borde && cn("border-l-4", borde),
                      )}
                    >
                      {contenido}
                    </button>
                  ) : (
                    <div
                      className={cn(
                        "flex items-start justify-between gap-4 px-4 py-3",
                        borde && cn("border-l-4", borde),
                      )}
                    >
                      {contenido}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

/** De 12 y con am/pm, igual que el resto: "8:30 am", nunca "08:30". */
function hora(iso: string) {
  return clockTime(iso);
}
