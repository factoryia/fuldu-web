"use client";

import { startTransition, useActionState, useState, type FormEvent } from "react";
import { Check } from "lucide-react";

import {
  saveVoiceLearningAction,
  type VoiceLearningState,
} from "@/lib/actions/aprendizaje-automatico";
import { emailDateTime } from "@/lib/format";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { VoiceLearningSettings } from "@/types";

const initial: VoiceLearningState = {};

/**
 * El aprendizaje automatico: si el agente aprende solo como habla el dueno, y
 * a que hora lo hace cada dia.
 *
 * El estado que se ensena -proximo y ultimo repaso- es el que devolvio el
 * servidor, no lo que se tecleo: despues de guardar se pinta lo que quedo
 * guardado. La hora sigue editable con el interruptor apagado: se guarda para
 * cuando se vuelva a encender.
 */
export function AprendizajeAutomaticoForm({
  businessId,
  settings: guardados,
}: {
  businessId: string;
  settings: VoiceLearningSettings;
}) {
  const [state, formAction, pending] = useActionState(
    saveVoiceLearningAction.bind(null, businessId),
    initial,
  );

  const settings = state.settings ?? guardados;
  const [enabled, setEnabled] = useState(guardados.enabled);
  const [runAt, setRunAt] = useState(guardados.runAt);

  // onSubmit y no action={...}: con action, React devuelve el formulario a sus
  // valores iniciales al terminar la accion. Despues de un error la casilla
  // volvia a salir marcada mientras lo elegido era apagarla, y reintentar
  // mandaba lo contrario sin que nadie lo viera.
  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    startTransition(() => formAction(datos));
  }

  return (
    <form onSubmit={enviar} className="space-y-6">
      {state.error && <Alert variant="error">{state.error}</Alert>}
      {state.savedAt && !state.error && (
        <Alert variant="success">
          Guardado. El cambio aplica desde la siguiente vuelta, sin reiniciar nada.
        </Alert>
      )}

      <section className="rounded-xl border border-border bg-card">
        <header className="border-b border-border p-4 sm:p-6">
          <h2 className="text-sm font-medium">Aprendizaje automatico</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Una vez al dia, el agente lee los chats en los que el dueno hablo con un cliente y
            aprende como le escribe a cada uno.
          </p>
        </header>

        <div className="space-y-5 p-4 sm:p-6">
          <EstadoActual settings={settings} />

          <label className="flex cursor-pointer items-start gap-2.5">
            <input
              type="checkbox"
              name="enabled"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
              className="mt-0.5 size-4 shrink-0 accent-primary"
            />
            <span>
              <span className="block text-sm">Activar aprendizaje automatico</span>
              <span className="block text-xs text-muted-foreground">
                Apagado, el agente deja de aprender por su cuenta. Aprender de este chat sigue
                funcionando igual.
              </span>
            </span>
          </label>

          <div className="max-w-xs">
            <Field
              label="Hora del repaso diario"
              htmlFor="runAt"
              hint={`Hora de Colombia (${settings.timeZone}). Si no la cambias, ${horaLegible(settings.defaultRunAt)}.`}
              error={state.fieldErrors?.runAt}
            >
              <Input
                name="runAt"
                type="time"
                step={60}
                value={runAt}
                onChange={(e) => setRunAt(e.target.value)}
                required
              />
            </Field>
          </div>

          <Alert variant="info">
            Solo aprende de los chats en los que <strong>el dueno</strong> hablo con un cliente:
            mas de 3 mensajes suyos, sin contar el saludo. Cuentan los que escribe desde fuldu y
            desde el WhatsApp del negocio; los de un asesor o los de la IA no. Un chat que dejes de
            aprender u olvides en Conocimiento, Como hablas, no se vuelve a leer solo.
          </Alert>
        </div>
      </section>

      <div className="flex items-center gap-3">
        <Button type="submit" loading={pending}>
          {!pending && <Check aria-hidden />}
          Guardar cambios
        </Button>
      </div>
    </form>
  );
}

/** Lo que el dueno necesita saber de un vistazo: si esta andando, cuando toca y como le fue. */
function EstadoActual({ settings }: { settings: VoiceLearningSettings }) {
  return (
    <div className="space-y-1.5 rounded-lg border border-border bg-muted/40 px-4 py-3 text-[13px]">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-medium">Estado actual</span>
        {settings.enabled ? (
          <Badge variant="success">Activo, a las {horaLegible(settings.runAt)}</Badge>
        ) : (
          <Badge variant="neutral">Apagado</Badge>
        )}
      </div>

      <p className="text-muted-foreground">{proximo(settings)}</p>
      <p className="text-muted-foreground">{ultimo(settings)}</p>
    </div>
  );
}

function proximo(s: VoiceLearningSettings): string {
  if (!s.enabled || !s.nextRunAt) return "No aprende solo mientras este apagado.";
  if (s.runPending) return "El repaso de hoy esta pendiente: corre en los proximos minutos.";
  return `Proximo repaso: ${emailDateTime(s.nextRunAt)}.`;
}

function ultimo(s: VoiceLearningSettings): string {
  if (!s.lastRunStartedAt) return "Todavia no ha corrido ningun repaso.";
  const cuando = emailDateTime(s.lastRunStartedAt);
  if (s.lastRunUnfinished) {
    return `El ultimo repaso empezo el ${cuando} y no ha terminado. Si se interrumpio, lo pendiente lo toma el siguiente.`;
  }
  const chats = s.lastRunLearned === 1 ? "1 chat aprendido" : `${s.lastRunLearned} chats aprendidos`;
  const errores = s.lastRunFailed > 0 ? `, ${s.lastRunFailed} con error (se reintentan en el siguiente)` : "";
  return `Ultimo repaso: ${cuando}, ${chats}${errores}.`;
}

/** "02:00" -> "2:00 am", como se dice la hora en el resto de la aplicacion. */
export function horaLegible(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return hhmm;
  const sufijo = h < 12 ? "am" : "pm";
  const doce = h % 12 === 0 ? 12 : h % 12;
  return `${doce}:${String(m).padStart(2, "0")} ${sufijo}`;
}
