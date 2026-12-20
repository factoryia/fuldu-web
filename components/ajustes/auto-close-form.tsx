"use client";

import { useActionState, useState } from "react";
import { Check } from "lucide-react";

import { saveAutoCloseAction, type AutoCloseState } from "@/lib/actions/auto-close";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { AutoCloseSettings } from "@/types";

const initial: AutoCloseState = {};

/**
 * Que hace el bot cuando el cliente deja de responder.
 *
 * Los dos tiempos cuentan desde el ultimo mensaje DEL CLIENTE o la ultima
 * intervencion de una PERSONA del equipo (contestar desde la bandeja o el
 * celular, encender el agente, devolverselo). Lo que escribe el bot no
 * reinicia nada — si lo reiniciara, un bot que manda dos mensajes seguidos
 * mantendria el chat abierto el solo.
 */
export function AutoCloseForm({
  businessId,
  settings,
}: {
  businessId: string;
  settings: AutoCloseSettings;
}) {
  const [state, formAction, pending] = useActionState(
    saveAutoCloseAction.bind(null, businessId),
    initial,
  );

  // Los campos se apagan con el interruptor: configurar tiempos de algo que no
  // esta encendido invita a pensar que ya esta funcionando.
  const [enabled, setEnabled] = useState(settings.enabled);
  const [archivar, setArchivar] = useState(settings.archiveAutomatically ?? true);

  return (
    <form action={formAction} className="space-y-6">
      {state.error && <Alert variant="error">{state.error}</Alert>}
      {state.savedAt && !state.error && (
        <Alert variant="success">Guardado. El cambio aplica en la siguiente vuelta.</Alert>
      )}

      <section className="rounded-xl border border-border bg-card">
        <header className="border-b border-border p-4 sm:p-6">
          <h2 className="text-sm font-medium">Cierre automatico de conversaciones</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Que hace el bot cuando el cliente deja de responder.
          </p>
        </header>

        <div className="space-y-5 p-4 sm:p-6">
          <label className="flex cursor-pointer items-start gap-2.5">
            <input
              type="checkbox"
              name="enabled"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
              className="mt-0.5 size-4 shrink-0 accent-primary"
            />
            <span>
              <span className="block text-sm">Preguntar y despedirse cuando el cliente se queda callado</span>
              <span className="block text-xs text-muted-foreground">
                El reloj empieza en el último mensaje del cliente o en tu última respuesta.
              </span>
            </span>
          </label>

          {/*
            Aparte del interruptor de arriba porque son dos decisiones: una es
            si se le pregunta al cliente que se quedo callado, otra si el chat
            se va a Archivados. MvL queria lo primero sin lo segundo: etiqueta
            sus chats por etapa y los encontraba archivados cuando todavia
            tenia que retomarlos.
          */}
          <label className="flex cursor-pointer items-start gap-2.5">
            <input
              type="checkbox"
              name="archiveAutomatically"
              checked={archivar}
              disabled={!enabled}
              onChange={(e) => setArchivar(e.target.checked)}
              className="mt-0.5 size-4 shrink-0 accent-primary disabled:opacity-50"
            />
            {/* Un checkbox deshabilitado no viaja en el formulario, y leido
                como "apagado" guardaria que no se archiva solo con el cierre
                apagado. Se manda aparte para conservar lo que habia. */}
            {!enabled && archivar && (
              <input type="hidden" name="archiveAutomatically" value="on" />
            )}
            <span>
              <span className="block text-sm">Pasar el chat a Archivados al terminar</span>
              <span className="block text-xs text-muted-foreground">
                Si lo apagas, solo se le pregunta «¿sigues ahí?» y el chat se queda en la bandeja.
              </span>
            </span>
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Preguntar «¿sigues ahi?» a los"
              htmlFor="followUpMinutes"
              hint="Minutos de silencio del cliente."
              error={state.fieldErrors?.followUpMinutes}
            >
              <Input
                name="followUpMinutes"
                type="number"
                min={1}
                max={4320}
                defaultValue={settings.followUpMinutes}
                disabled={!enabled}
                required
              />
            </Field>

            <Field
              label="Despedirse y cerrar a los"
              htmlFor="closeMinutes"
              hint="Minutos de silencio del cliente."
              error={state.fieldErrors?.closeMinutes}
            >
              <Input
                name="closeMinutes"
                type="number"
                min={1}
                max={4320}
                defaultValue={settings.closeMinutes}
                disabled={!enabled}
                required
              />
            </Field>
          </div>

          <div className="border-t border-border pt-5">
            <h3 className="text-sm font-medium">Cuando tu contestas desde el celular</h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Si respondes desde WhatsApp en tu celular, el asistente se hace a un lado para no hablar encima de ti. Esto pasa siempre.
            </p>

            <div className="mt-4 max-w-xs">
              <Field
                label="El asistente espera"
                htmlFor="botPauseMinutes"
                hint="Minutos desde tu última respuesta. Con 0, no vuelve solo en ese chat."
                error={state.fieldErrors?.botPauseMinutes}
              >
                <Input
                  name="botPauseMinutes"
                  type="number"
                  min={0}
                  max={4320}
                  defaultValue={settings.botPauseMinutes}
                  required
                />
              </Field>
            </div>
          </div>

          <Alert variant="info">
            Nunca se cierra un chat que lleve una persona, ni uno donde el cliente esté esperando tu respuesta.
          </Alert>
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card">
        <header className="border-b border-border p-4 sm:p-6">
          <h2 className="text-sm font-medium">Mensajes</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Dejalos vacios para usar los textos por defecto.
          </p>
        </header>

        <div className="space-y-5 p-4 sm:p-6">
          <Field
            label="Mensaje de seguimiento"
            htmlFor="followUpMessage"
            hint="Se envia al cumplirse el primer tiempo."
          >
            <textarea
              id="followUpMessage"
              name="followUpMessage"
              rows={3}
              disabled={!enabled}
              defaultValue={settings.followUpMessage ?? ""}
              placeholder={settings.defaultFollowUpMessage}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none transition-colors placeholder:text-subtle focus-visible:border-primary disabled:opacity-50"
            />
          </Field>

          <Field
            label="Mensaje de despedida"
            htmlFor="farewellMessage"
            hint="Se envia justo antes de cerrar el caso."
          >
            <textarea
              id="farewellMessage"
              name="farewellMessage"
              rows={3}
              disabled={!enabled}
              defaultValue={settings.farewellMessage ?? ""}
              placeholder={settings.defaultFarewellMessage}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none transition-colors placeholder:text-subtle focus-visible:border-primary disabled:opacity-50"
            />
          </Field>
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
