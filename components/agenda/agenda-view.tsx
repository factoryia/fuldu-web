"use client";

import { useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, List, Plus } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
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
  /** El dia para el que se esta creando una cita desde su modal. */
  const [nuevaEn, setNuevaEn] = useState<Date | null>(null);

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
                  ? "bg-primary-solid text-primary-foreground"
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
        // La llave repite la entrada al cambiar de mes.
        <div key={titulo} className="motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2 motion-safe:duration-300">
          <VistaMes
            referencia={referencia}
            citas={appointments}
            onDia={setDiaAbierto}
            onCita={setCitaAbierta}
          />
        </div>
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

      {/* Tocar un dia abre sus citas en un modal. */}
      {vista === "mes" && diaAbierto && (
        <Dialog title={diaEnPalabras(diaAbierto)} onClose={() => setDiaAbierto(null)} size="lg">
          <div className="space-y-4">
            {delDiaAbierto.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-4 text-muted-foreground">
                <CalendarDays className="size-8" aria-hidden />
                <p className="text-sm">Dia libre</p>
              </div>
            ) : (
              <AppointmentList appointments={delDiaAbierto} businessId={businessId} onCita={setCitaAbierta} />
            )}
            <Button className="w-full" onClick={() => setNuevaEn(diaAbierto)}>
              <Plus aria-hidden />
              Nueva cita
            </Button>
          </div>
        </Dialog>
      )}

      {nuevaEn && (
        <AppointmentDialog businessId={businessId} dia={nuevaEn} onClose={() => setNuevaEn(null)} />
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

function diaEnPalabras(d: Date): string {
  const texto = d.toLocaleDateString("es-CO", { weekday: "long", day: "numeric", month: "long" });
  return texto.charAt(0).toUpperCase() + texto.slice(1);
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
