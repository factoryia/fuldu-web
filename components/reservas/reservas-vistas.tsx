"use client";

import { useEffect, useState } from "react";
import { CalendarDays, Columns3 } from "lucide-react";

import { cn } from "@/lib/utils";
import { CalendarioDeReservas } from "@/components/reservas/calendario-de-reservas";
import { TableroDeReservas } from "@/components/reservas/tablero-de-reservas";
import { ReservasContexto } from "@/components/reservas/editar-reserva";
import type { DecorationPackage, Evento, Reservation } from "@/types";

type Vista = "tablero" | "calendario";

/**
 * Reservas se abre en el tablero (el dia del restaurante, por estado); el
 * calendario queda para mirar el mes. Agenda es otra cosa: citas con hueco
 * exclusivo, en calendario.
 */
export function ReservasVistas({
  businessId,
  reservas: iniciales,
  eventos,
  paquetes = [],
  puedeEditar = false,
  puedeEstado = true,
}: {
  businessId: string;
  reservas: Reservation[];
  eventos: Evento[];
  paquetes?: DecorationPackage[];
  /** PUT_RESERVAS: editar dia, hora, personas y decoracion. */
  puedeEditar?: boolean;
  /** STATUS_RESERVAS: mover de estado, no vino, cancelar. */
  puedeEstado?: boolean;
}) {
  const [vista, setVista] = useState<Vista>("tablero");
  const [reservas, setReservas] = useState(iniciales);
  // Al revalidar la pagina (crear una reserva, por ejemplo) llegan las nuevas.
  useEffect(() => setReservas(iniciales), [iniciales]);

  const cambio = (nueva: Reservation) => setReservas((rs) => rs.map((r) => (r.id === nueva.id ? nueva : r)));

  return (
    <ReservasContexto.Provider value={{ businessId, paquetes, puedeEditar, puedeEstado, onCambio: cambio }}>
    <div className="space-y-4">
      <div className="flex rounded-lg border border-border p-0.5 w-fit" role="tablist" aria-label="Vista de reservas">
        {(
          [
            { id: "tablero", label: "Tablero", icon: Columns3 },
            { id: "calendario", label: "Calendario", icon: CalendarDays },
          ] as const
        ).map((v) => (
          <button
            key={v.id}
            type="button"
            role="tab"
            aria-selected={vista === v.id}
            onClick={() => setVista(v.id)}
            className={cn(
              "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm transition-colors",
              vista === v.id ? "bg-secondary font-medium" : "text-muted-foreground hover:text-foreground",
            )}
          >
            <v.icon className="size-4" aria-hidden />
            {v.label}
          </button>
        ))}
      </div>

      {vista === "tablero" ? (
        <TableroDeReservas businessId={businessId} reservas={reservas} eventos={eventos} onCambio={setReservas} />
      ) : (
        <CalendarioDeReservas businessId={businessId} reservas={reservas} eventos={eventos} />
      )}
    </div>
    </ReservasContexto.Provider>
  );
}
