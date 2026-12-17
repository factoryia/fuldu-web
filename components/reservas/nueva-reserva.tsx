"use client";

import { useActionState, useState } from "react";
import { Plus } from "lucide-react";

import {
  createReservationAction,
  type ReservationFormState,
} from "@/lib/actions/reservas";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { pesos } from "@/lib/reservas-decoracion";
import {
  RESERVATION_SOURCE_LABEL,
  type DecorationPackage,
  type ReservationSource,
} from "@/types";

const INICIAL: ReservationFormState = {};

/** Origenes que el equipo elige a mano. AGENT lo pone el bot, no el formulario. */
const ORIGENES_MANUALES: ReservationSource[] = [
  "MANUAL",
  "CALL",
  "WALK_IN",
  "COURTESY",
];

/**
 * + Nueva reserva desde Mezzi, en un modal: abierta en la pagina empujaba el
 * tablero hacia abajo y parecia otra seccion.
 *
 * Misma fila que crea el agente: lo que cambia es el origen. Si incumple una
 * regla, no se salta en silencio: hay que marcar excepcion autorizada y
 * dejar el motivo (quien autoriza es quien registra).
 */
export function NewReservation({
  businessId,
  paquetes = [],
}: {
  businessId: string;
  paquetes?: DecorationPackage[];
}) {
  const [abierto, setAbierto] = useState(false);
  const [excepcion, setExcepcion] = useState(false);
  const action = createReservationAction.bind(null, businessId);
  const [state, formAction, pending] = useActionState(action, INICIAL);

  // Guardada: se cierra. Se compara en el render y no en un efecto, para no
  // pintar una vuelta con el modal todavia abierto.
  const [guardadaEn, setGuardadaEn] = useState(state.savedAt);
  if (state.savedAt !== guardadaEn) {
    setGuardadaEn(state.savedAt);
    setAbierto(false);
    setExcepcion(false);
  }

  const cerrar = () => {
    setAbierto(false);
    setExcepcion(false);
  };

  return (
    <>
      <Button onClick={() => setAbierto(true)}>
        <Plus aria-hidden />
        Nueva reserva
      </Button>

      {abierto && (
        <Dialog
          title="Nueva reserva"
          description="Llamadas, conocidos, invitados o lo que entre por el local."
          onClose={cerrar}
          size="lg"
        >
          <form action={formAction} className="w-full space-y-4">
            {state.error && <Alert variant="error">{state.error}</Alert>}

            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Nombre"
                htmlFor="guestName"
                error={state.fieldErrors?.guestName}
              >
                <Input
                  id="guestName"
                  name="guestName"
                  placeholder="Andrea Lopez"
                  defaultValue={state.values?.guestName}
                />
              </Field>

              <Field
                label="Telefono o contacto"
                htmlFor="contactRef"
                error={state.fieldErrors?.contactRef}
              >
                <Input
                  id="contactRef"
                  name="contactRef"
                  placeholder="573001112233"
                  defaultValue={state.values?.contactRef}
                />
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <Field
                label="Dia"
                htmlFor="fecha"
                error={state.fieldErrors?.fecha}
              >
                <Input
                  id="fecha"
                  name="fecha"
                  type="date"
                  defaultValue={state.values?.fecha}
                />
              </Field>

              <Field
                label="Hora"
                htmlFor="hora"
                error={state.fieldErrors?.hora}
              >
                <Input
                  id="hora"
                  name="hora"
                  type="time"
                  defaultValue={state.values?.hora}
                />
              </Field>

              <Field
                label="Personas"
                htmlFor="partySize"
                error={state.fieldErrors?.partySize}
              >
                <Input
                  id="partySize"
                  name="partySize"
                  type="number"
                  min={1}
                  max={100}
                  defaultValue={state.values?.partySize ?? "2"}
                />
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Origen"
                htmlFor="source"
                error={state.fieldErrors?.source}
              >
                <select
                  id="source"
                  name="source"
                  defaultValue={state.values?.source ?? "MANUAL"}
                  className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {ORIGENES_MANUALES.map((o) => (
                    <option key={o} value={o}>
                      {RESERVATION_SOURCE_LABEL[o]}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Decoracion" htmlFor="decoracion">
                <select
                  id="decoracion"
                  name="decoracion"
                  defaultValue={state.values?.decoracion ?? ""}
                  className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
                >
                  <option value="">Sin decoracion</option>
                  <option value="si">
                    Con decoracion (sin paquete elegido)
                  </option>
                  {paquetes
                    .filter((p) => p.active)
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} · {pesos(p.priceCents)}
                      </option>
                    ))}
                </select>
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Motivo"
                htmlFor="occasion"
                hint="Opcional. Cumpleanos, aniversario..."
              >
                <Input
                  id="occasion"
                  name="occasion"
                  maxLength={80}
                  defaultValue={state.values?.occasion}
                />
              </Field>
              <Field
                label="Indicaciones especiales"
                htmlFor="notes"
                hint="Opcional. Alergias, restricciones, pedidos para la atencion."
              >
                <Input
                  id="notes"
                  name="notes"
                  maxLength={1000}
                  defaultValue={state.values?.notes}
                />
              </Field>
            </div>

            <div className="rounded-xl border border-border bg-muted/40 p-3 space-y-3">
              <label
                htmlFor="excepcion"
                className="flex cursor-pointer items-start gap-2 text-sm"
              >
                <input
                  id="excepcion"
                  name="excepcion"
                  type="checkbox"
                  checked={excepcion}
                  onChange={(e) => setExcepcion(e.target.checked)}
                  className="mt-0.5 size-4 rounded border-border"
                />
                <span>
                  <span className="font-medium">
                    Registrar como excepcion autorizada
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    Si incumple una regla (aforo, horario, evento). Quien
                    registra autoriza.
                  </span>
                </span>
              </label>

              {excepcion && (
                <Field
                  label="Motivo de la excepcion"
                  htmlFor="exceptionReason"
                  error={state.fieldErrors?.exceptionReason}
                >
                  <Input
                    id="exceptionReason"
                    name="exceptionReason"
                    placeholder="Cliente frecuente; lo autorizo el dueno"
                    defaultValue={state.values?.exceptionReason}
                  />
                </Field>
              )}
            </div>

            <div className="flex justify-end gap-2 border-t border-border pt-4">
              <Button type="button" variant="ghost" onClick={cerrar}>
                Cancelar
              </Button>
              <Button type="submit" loading={pending}>
                Guardar reserva
              </Button>
            </div>
          </form>
        </Dialog>
      )}
    </>
  );
}
