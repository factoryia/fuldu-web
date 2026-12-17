"use client";

import { useActionState, useEffect, useState } from "react";
import { CalendarPlus } from "lucide-react";

import { agendarSoporteAction, type AgendarState } from "@/lib/actions/soporte";
import { duracionLegible } from "@/lib/soporte";
import { toast } from "@/lib/toast";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SelectNative } from "@/components/ui/select-native";
import type { SupportStaff } from "@/types";

const initial: AgendarState = {};

/** Las duraciones que se usan de verdad. Cualquier otra se teclea en minutos. */
const DURACIONES = [30, 60, 90, 120, 180, 240];

/**
 * Pone fecha a una solicitud de soporte.
 *
 * Modal y no una pantalla aparte: agendar es una accion puntual sobre algo que
 * ya se esta mirando, y llevarse al usuario a otra ruta le quitaria de delante
 * justo el texto del cliente que necesita para decidir cuanto va a durar.
 *
 * <b>La fecha y la hora van por separado</b> y se unen en la accion, con la
 * zona del navegador. Un solo campo {@code datetime-local} habria sido menos
 * codigo y peor: en movil abre un selector distinto por navegador, y el que sale
 * en Firefox de escritorio no tiene reloj.
 *
 * <b>El responsable se puede cambiar.</b> Por defecto es quien agenda, que es
 * el caso normal; el desplegable existe porque quien reparte el trabajo no
 * siempre es quien lo hace. El backend comprueba que la cuenta elegida sea de
 * plataforma, asi que este desplegable es una comodidad, no la reja.
 */
export function AgendarSoporte({
  requestId,
  staff,
  yaAgendada,
  abierta,
}: {
  requestId: string;
  staff: SupportStaff[];
  /** Si ya tiene una cita en pie. El backend lo rechazaria igual. */
  yaAgendada: boolean;
  /** Si la solicitud sigue viva. Una cerrada ya no admite fecha. */
  abierta: boolean;
}) {
  const [pedido, setPedido] = useState(false);
  const [state, formAction, pending] = useActionState(
    agendarSoporteAction.bind(null, requestId),
    initial,
  );

  /*
    El dialogo se cierra solo cuando el envio sale bien, sin setState dentro de
    un efecto y sin leer una ref al pintar —las dos cosas que React desaconseja
    y que el linter corta—.

    Se recuerda que marca de guardado habia al abrirlo. Mientras siga siendo la
    misma, el envio no ha terminado bien y el dialogo sigue en pantalla; en
    cuanto la accion devuelve una marca nueva, la comparacion pasa a ser falsa y
    el dialogo desaparece en el mismo render. Las dos escrituras de estado
    ocurren al pulsar el boton, que es donde deben estar.
  */
  const [marcaAlAbrir, setMarcaAlAbrir] = useState<number | undefined>(undefined);
  const abierto = pedido && state.savedAt === marcaAlAbrir;

  // El aviso si es un efecto, porque es lo que es: un empujon a algo de fuera.
  useEffect(() => {
    if (!state.savedAt || state.error) return;
    toast("Mantenimiento agendado. El negocio ya ve la fecha.", "success");
  }, [state.savedAt, state.error]);

  function abrir() {
    setMarcaAlAbrir(state.savedAt);
    setPedido(true);
  }

  /*
    Los dos casos en los que no hay nada que agendar se apagan aqui, con el
    motivo en el titulo.

    El backend los rechaza igual —una solicitud cerrada no admite fecha, y dos
    citas vivas las impide un indice unico—, pero enterarse por un error rojo
    despues de rellenar el formulario es peor que no poder pulsar el boton.
  */
  if (!abierta) {
    return (
      <Button variant="outline" disabled title="Esta solicitud ya esta cerrada">
        <CalendarPlus aria-hidden />
        Sin nada que agendar
      </Button>
    );
  }

  if (yaAgendada) {
    return (
      <Button variant="outline" disabled title="Cancela la cita en pie antes de crear otra">
        <CalendarPlus aria-hidden />
        Ya tiene fecha
      </Button>
    );
  }

  return (
    <>
      <Button onClick={abrir}>
        <CalendarPlus aria-hidden />
        Agendar mantenimiento
      </Button>

      {abierto && (
        <Dialog
          title="Agendar mantenimiento"
          description="El negocio vera la fecha en su pantalla de soporte en cuanto guardes."
          onClose={() => setPedido(false)}
          size="lg"
        >
          <form action={formAction} className="space-y-4">
            {state.error && <Alert variant="error">{state.error}</Alert>}

            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Dia" htmlFor="fecha" error={state.fieldErrors?.fecha}>
                <Input
                  name="fecha"
                  type="date"
                  required
                  defaultValue={state.values?.fecha ?? ""}
                  disabled={pending}
                />
              </Field>

              <Field label="Hora" htmlFor="hora" error={state.fieldErrors?.hora}>
                <Input
                  name="hora"
                  type="time"
                  required
                  defaultValue={state.values?.hora ?? ""}
                  disabled={pending}
                />
              </Field>

              <Field
                label="Duracion"
                htmlFor="durationMin"
                error={state.fieldErrors?.durationMin}
              >
                <SelectNative
                  name="durationMin"
                  defaultValue={state.values?.durationMin ?? "60"}
                  disabled={pending}
                >
                  {/* Con el mismo formateador que el resto de la pantalla: si
                      el desplegable dice "90 min" y el historial "1 h 30 min",
                      parecen dos cosas distintas. */}
                  {DURACIONES.map((m) => (
                    <option key={m} value={m}>
                      {duracionLegible(m)}
                    </option>
                  ))}
                </SelectNative>
              </Field>
            </div>

            <Field
              label="Responsable"
              htmlFor="assigneeUserId"
              hint="Quien va a entrar a hacerlo. Vacio = tu."
            >
              <SelectNative
                name="assigneeUserId"
                defaultValue={state.values?.assigneeUserId ?? ""}
                disabled={pending}
              >
                <option value="">Yo</option>
                {staff.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </SelectNative>
            </Field>

            <Field
              label="Que se va a hacer"
              htmlFor="description"
              hint="Lo lee soporte, no el cliente: escribe el plan, no la respuesta."
              error={state.fieldErrors?.description}
            >
              <textarea
                key={state.savedAt ?? "nuevo"}
                id="description"
                name="description"
                rows={4}
                maxLength={4000}
                required
                placeholder="Ejemplo: revisar la suscripcion del webhook de WhatsApp y volver a registrar los eventos."
                defaultValue={state.values?.description ?? ""}
                disabled={pending}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none transition-colors placeholder:text-subtle focus-visible:border-primary disabled:opacity-50"
              />
            </Field>

            <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" onClick={() => setPedido(false)}>
                Cancelar
              </Button>
              <Button type="submit" loading={pending}>
                {pending ? "Agendando..." : "Agendar"}
              </Button>
            </div>
          </form>
        </Dialog>
      )}
    </>
  );
}
