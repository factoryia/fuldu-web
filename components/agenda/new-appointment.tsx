"use client";

import { useState } from "react";
import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { AppointmentDialog } from "./appointment-dialog";

/**
 * Boton que abre el dialogo de nueva cita.
 *
 * El formulario vive en el Dialog: una accion puntual no debe ocupar media
 * pantalla encima del calendario.
 */
export function NewAppointment({ businessId }: { businessId: string }) {
  const [abierto, setAbierto] = useState(false);

  return (
    <>
      <Button onClick={() => setAbierto(true)}>
        <Plus aria-hidden />
        Nueva cita
      </Button>

      {abierto && (
        <AppointmentDialog businessId={businessId} onClose={() => setAbierto(false)} />
      )}
    </>
  );
}
