"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { Ban, UserX } from "lucide-react";

import {
  cancelAppointmentAction,
  markNoShowAction,
  saveAppointmentAction,
  scheduleAppointmentAction,
  type AppointmentFormState,
} from "@/lib/actions/agenda";
import { cn } from "@/lib/utils";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { Appointment } from "@/types";
import { COLORES_CITA, claseSwatch } from "./colores";

const INICIAL: AppointmentFormState = {};
const DURACIONES = [15, 30, 45, 60, 90, 120];

/**
 * Crear o editar una cita en el mismo dialogo.
 *
 * En edicion, el detalle (motivo, involucrado, color) va por PUT y la hora
 * por reschedule solo si cambio: una cita que ya empezo sigue pudiendo
 * corregir el titulo sin chocar con la validacion de fecha.
 */
export function AppointmentDialog({
  businessId,
  cita,
  onClose,
}: {
  businessId: string;
  /** Sin cita = crear. Con cita = editar. */
  cita?: Appointment | null;
  onClose: () => void;
}) {
  const editando = Boolean(cita);

  const crear = scheduleAppointmentAction.bind(null, businessId);
  const guardar = cita
    ? saveAppointmentAction.bind(
        null,
        businessId,
        cita.id,
        cita.startsAt,
        cita.durationMin,
      )
    : crear;

  const [state, formAction, pending] = useActionState(guardar, INICIAL);
  const [color, setColor] = useState(cita?.color ?? "");
  const [accionPendiente, startAccion] = useTransition();

  useEffect(() => {
    if (state.savedAt) onClose();
  }, [state.savedAt, onClose]);

  const v = state.values;
  const fechaDefecto = v?.fecha ?? (cita ? fechaLocal(cita.startsAt) : "");
  const horaDefecto = v?.hora ?? (cita ? horaLocal(cita.startsAt) : "");
  const duracionDefecto =
    v?.durationMin ?? (cita ? String(cita.durationMin) : "30");

  return (
    <Dialog
      title={editando ? "Cita" : "Nueva cita"}
      description={
        editando
          ? "Hora, involucrado, motivo y color. La hora es la tuya."
          : "La hora es la tuya: se guarda tal como la ves aqui."
      }
      onClose={onClose}
      size="lg"
    >
      <form action={formAction} className="space-y-4">
        {state.error && <Alert variant="error">{state.error}</Alert>}

        <Field label="Motivo" htmlFor="title" error={state.fieldErrors?.title}>
          <Input
            id="title"
            name="title"
            placeholder="Revision de poliza"
            defaultValue={v?.title ?? cita?.title ?? ""}
            autoFocus
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nombre" htmlFor="contactName" hint="Quien asiste.">
            <Input
              id="contactName"
              name="contactName"
              defaultValue={v?.contactName ?? cita?.contactName ?? ""}
            />
          </Field>

          <Field
            label="Telefono"
            htmlFor="contactRef"
            error={state.fieldErrors?.contactRef}
          >
            <Input
              id="contactRef"
              name="contactRef"
              placeholder="573001112233"
              defaultValue={v?.contactRef ?? cita?.contactRef ?? ""}
            />
          </Field>
        </div>

        <Field
          label="Correo"
          htmlFor="inviteeEmail"
          hint="Opcional. Si hay reunion en calendario, se invita a este correo."
        >
          <Input
            id="inviteeEmail"
            name="inviteeEmail"
            type="email"
            placeholder="cliente@empresa.com"
            defaultValue={v?.inviteeEmail ?? cita?.inviteeEmail ?? ""}
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Dia" htmlFor="fecha" error={state.fieldErrors?.fecha}>
            <Input
              id="fecha"
              name="fecha"
              type="date"
              defaultValue={fechaDefecto}
            />
          </Field>

          <Field label="Hora" htmlFor="hora" error={state.fieldErrors?.hora}>
            <Input
              id="hora"
              name="hora"
              type="time"
              defaultValue={horaDefecto}
            />
          </Field>

          <Field label="Dura" htmlFor="durationMin">
            <select
              id="durationMin"
              name="durationMin"
              defaultValue={duracionDefecto}
              className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring"
            >
              {DURACIONES.map((m) => (
                <option key={m} value={m}>
                  {m} min
                </option>
              ))}
            </select>
          </Field>
        </div>

        <div className="space-y-1.5">
          <p className="text-sm font-medium leading-none">Color</p>
          <input type="hidden" name="color" value={color} />
          <div className="flex flex-wrap gap-2" role="group" aria-label="Color de la cita">
            <button
              type="button"
              onClick={() => setColor("")}
              className={cn(
                "size-7 rounded-full border-2 border-dashed border-border transition-colors",
                !color && "ring-2 ring-ring ring-offset-2 ring-offset-card",
              )}
              title="Sin color"
              aria-label="Sin color"
            />
            {COLORES_CITA.map((c) => (
              <button
                key={c.clave}
                type="button"
                onClick={() => setColor(c.clave)}
                title={c.label}
                aria-label={c.label}
                className={cn(
                  "size-7 rounded-full transition-shadow",
                  claseSwatch(c.clave),
                  color === c.clave && "ring-2 ring-ring ring-offset-2 ring-offset-card",
                )}
              />
            ))}
          </div>
          <p className="text-xs text-muted-foreground">Opcional. Se ve en el calendario.</p>
        </div>

        <Field label="Nota" htmlFor="notes" hint="Opcional. La ve tu equipo, no el cliente.">
          <Input id="notes" name="notes" defaultValue={v?.notes ?? cita?.notes ?? ""} />
        </Field>

        {cita && cita.inCalendar === false && (
          // Una cita que no llego al calendario es la que el dueno no ve en su
          // Outlook o Google: MVL, 16 de octubre de 2026.
          <p className="text-xs text-muted-foreground">
            Solo en la agenda de mezzi: no esta en Google Calendar ni en Outlook. Si tienes uno conectado en
            Ajustes &gt; Complementos y deberia estar ahi, revisa que siga conectado.
          </p>
        )}
        {cita?.inviteeEmail && (
          <p className="text-xs text-muted-foreground">Invitacion enviada a {cita.inviteeEmail}</p>
        )}
        {cita?.meetUrl && (
          <p className="text-xs text-muted-foreground">
            Reunion:{" "}
            <a
              href={cita.meetUrl}
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-2 hover:text-foreground"
            >
              abrir enlace
            </a>
          </p>
        )}

        <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:items-center sm:justify-between">
          {editando && cita?.active ? (
            <div className="flex gap-1">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                loading={accionPendiente}
                title="El cliente no aparecio"
                onClick={() =>
                  startAccion(() => {
                    void markNoShowAction(businessId, cita.id).then((r) => {
                      if (r.ok) onClose();
                    });
                  })
                }
              >
                {!accionPendiente && <UserX aria-hidden />}
                No vino
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                loading={accionPendiente}
                onClick={() =>
                  startAccion(() => {
                    void cancelAppointmentAction(businessId, cita.id).then((r) => {
                      if (r.ok) onClose();
                    });
                  })
                }
              >
                {!accionPendiente && <Ban aria-hidden />}
                Cancelar cita
              </Button>
            </div>
          ) : (
            <span />
          )}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={onClose}>
              Cerrar
            </Button>
            <Button type="submit" loading={pending}>
              {editando ? "Guardar" : "Agendar"}
            </Button>
          </div>
        </div>
      </form>
    </Dialog>
  );
}

function fechaLocal(iso: string): string {
  const d = new Date(iso);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function horaLocal(iso: string): string {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}
