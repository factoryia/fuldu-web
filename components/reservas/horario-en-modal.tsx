"use client";

import { useState } from "react";
import { Clock } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { HorarioForm } from "./horario-form";
import { ReglasForm } from "./reglas-form";
import type { HorarioDelNegocio, ReglasDeReserva } from "@/types";

/**
 * El horario de atencion, detras de un boton.
 *
 * Estaba abierto en toda la pantalla de Reservas y era lo unico que habia
 * ahi: siete filas de dias, los dias cerrados y ni una sola reserva. Pero el
 * horario se toca una vez -al abrir el negocio, o cuando cambia la
 * temporada-, y lo que hace falta mirar todos los dias es quien reservo.
 */
export function HorarioEnModal({
  businessId,
  horario,
  reglas,
  puede = { semana: true, bloquear: true, quitar: true },
  puedeReglas = true,
}: {
  businessId: string;
  horario: HorarioDelNegocio;
  /** null si no se pudieron leer: se muestra solo el horario. */
  reglas: ReglasDeReserva | null;
  /** PUT, POST y DELETE de HORARIO (permisos v2). */
  puede?: { semana: boolean; bloquear: boolean; quitar: boolean };
  /** PUT_AJUSTES_RESERVAS. */
  puedeReglas?: boolean;
}) {
  const [abierto, setAbierto] = useState(false);

  return (
    <>
      <Button type="button" variant="secondary" onClick={() => setAbierto(true)}>
        <Clock className="size-4" aria-hidden />
        Horario y reglas
      </Button>

      {abierto && (
        <Dialog
          title="Horario y reglas"
          description="Cuando abres, que dias no y hasta donde se reserva. El agente no reserva nada fuera de esto."
          onClose={() => setAbierto(false)}
          size="lg"
        >
          <div className="w-full space-y-5">
            <HorarioForm businessId={businessId} horario={horario} puede={puede} />
            {reglas && (
              <fieldset disabled={!puedeReglas} className="contents">
                <ReglasForm businessId={businessId} reglas={reglas} />
              </fieldset>
            )}
          </div>
        </Dialog>
      )}
    </>
  );
}
