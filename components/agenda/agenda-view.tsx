"use client";

import { useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, List } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import type { Appointment } from "@/types";
import { AppointmentDialog } from "./appointment-dialog";
import { AppointmentList } from "./appointment-list";
import { VistaMes } from "./vista-mes";
import { VistaSemana } from "./vista-semana";
import { lunesDe, mismoDia, nombreMes } from "./calendario";

type Vista = "mes" | "semana" | "lista";

const VISTAS: { id: Vista; label: string }[] = [
  { id: "mes", label: "Mes" },
  { id: "semana", label: "Semana" },
  { id: "lista", label: "Lista" },
];

/**
 * La agenda con sus tres vistas.
 *
 * El cambio de vista y de fecha se resuelve en el cliente sobre las citas que
 * ya trajo el servidor. Pedirlas otra vez a cada flecha haria que moverse por
 * el calendario -que es lo que mas se hace aqui- costara una vuelta de red
 * cada vez.
 */
export function AgendaView({
  appointments,
  businessId,
}: {
  appointments: Appointment[];
  businessId: string;
}) {
  const [vista, setVista] = useState<Vista>("mes");
  const [referencia, setReferencia] = useState(() => new Date());
  const [diaAbierto, setDiaAbierto] = useState<Date | null>(null);
  const [citaAbierta, setCitaAbierta] = useState<Appointment | null>(null);

  function mover(pasos: number) {
    const d = new Date(referencia);
    if (vista === "semana") d.setDate(d.getDate() + pasos * 7);
    else d.setMonth(d.getMonth() + pasos);
    setReferencia(d);
    setDiaAbierto(null);
  }

  function hoy() {
    setReferencia(new Date());
    setDiaAbierto(null);
  }

  // En lista se muestra todo lo que hay; en las otras, lo del periodo pintado.
  const delDiaAbierto = diaAbierto
    ? appointments.filter((c) => mismoDia(new Date(c.startsAt), diaAbierto))
    : [];

  const titulo =
    vista === "semana"
      ? rangoSemana(referencia)
      : nombreMes(referencia);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1">
          {vista !== "lista" && (
            <>
              <Button variant="ghost" size="sm" onClick={() => mover(-1)} aria-label="Anterior">
                <ChevronLeft aria-hidden />
              </Button>
              <Button variant="ghost" size="sm" onClick={() => mover(1)} aria-label="Siguiente">
                <ChevronRight aria-hidden />
              </Button>
              <Button variant="outline" size="sm" onClick={hoy}>
                Hoy
              </Button>
              <span className="ml-2 text-sm font-medium capitalize">{titulo}</span>
            </>
          )}
        </div>

        <div
          className="flex rounded-lg border border-border p-0.5"
          role="tablist"
          aria-label="Vista de la agenda"
        >
          {VISTAS.map((v) => (
            <button
              key={v.id}
              type="button"
              role="tab"
              aria-selected={vista === v.id}
              onClick={() => {
                setVista(v.id);
                setDiaAbierto(null);
              }}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium transition-colors",
                vista === v.id
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-accent",
              )}
            >
              {v.id === "lista" ? (
                <List className="size-3.5" aria-hidden />
              ) : (
                <CalendarDays className="size-3.5" aria-hidden />
              )}
              {v.label}
            </button>
          ))}
        </div>
      </div>

      {vista === "mes" && (
        <VistaMes
          referencia={referencia}
          citas={appointments}
          onDia={setDiaAbierto}
          onCita={setCitaAbierta}
        />
      )}

      {vista === "semana" && (
        <VistaSemana
          referencia={referencia}
          citas={appointments}
          onCita={setCitaAbierta}
        />
      )}

      {vista === "lista" && (
        <AppointmentList
          appointments={appointments}
          businessId={businessId}
          onCita={setCitaAbierta}
        />
      )}

      {/*
        Al pulsar un dia del mes se despliega su detalle debajo, en vez de
        abrir un dialogo. Un dialogo tapa el calendario justo cuando lo que se
        quiere es comparar ese dia con los de al lado. El clic en una cita
        abre el dialogo de edicion.
      */}
      {vista === "mes" && diaAbierto && (
        <section className="rounded-xl border border-border p-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h3 className="text-sm font-medium capitalize">
              {diaAbierto.toLocaleDateString("es-CO", {
                weekday: "long",
                day: "numeric",
                month: "long",
              })}
            </h3>
            <Button variant="ghost" size="sm" onClick={() => setDiaAbierto(null)}>
              Cerrar
            </Button>
          </div>

          {delDiaAbierto.length === 0 ? (
            <p className="py-2 text-sm text-muted-foreground">Sin citas este dia.</p>
          ) : (
            <AppointmentList
              appointments={delDiaAbierto}
              businessId={businessId}
              onCita={setCitaAbierta}
            />
          )}
        </section>
      )}

      {citaAbierta && (
        <AppointmentDialog
          businessId={businessId}
          cita={citaAbierta}
          onClose={() => setCitaAbierta(null)}
        />
      )}
    </div>
  );
}

function rangoSemana(referencia: Date): string {
  const inicio = lunesDe(referencia);
  const fin = new Date(inicio);
  fin.setDate(inicio.getDate() + 6);

  const mismoMes = inicio.getMonth() === fin.getMonth();
  const f = (d: Date, conMes: boolean) =>
    d.toLocaleDateString("es-CO", conMes ? { day: "numeric", month: "short" } : { day: "numeric" });

  return `${f(inicio, !mismoMes)} – ${f(fin, true)}`;
}
