"use client";

import { useActionState, useState } from "react";
import { Check } from "lucide-react";

import {
  saveDeactivationAction,
  type DeactivationState,
} from "@/lib/actions/deactivation";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { DeactivationSettings } from "@/types";

const initial: DeactivationState = {};

/**
 * Cuando se esconden solas las conversaciones abandonadas.
 *
 * Es un formulario aparte del cierre automatico, no una seccion mas dentro de
 * el, porque son dos decisiones distintas: aquel le escribe al cliente y se
 * mide en minutos; esto no manda nada y se mide en meses. Compartir el boton
 * de guardar haria que encender uno pareciera encender el otro.
 */
export function DeactivationForm({
  businessId,
  settings,
}: {
  businessId: string;
  settings: DeactivationSettings;
}) {
  const [state, formAction, pending] = useActionState(
    saveDeactivationAction.bind(null, businessId, settings.minDays, settings.maxDays),
    initial,
  );

  // El campo se apaga con el interruptor, igual que en el cierre automatico:
  // configurar el plazo de algo apagado invita a creer que ya esta corriendo.
  const [enabled, setEnabled] = useState(settings.enabled);

  return (
    <form action={formAction} className="space-y-6 mt-8">
      {state.error && <Alert variant="error">{state.error}</Alert>}
      {state.savedAt && !state.error && (
        <Alert variant="success">Guardado. El cambio aplica en la siguiente vuelta.</Alert>
      )}

      <section className="rounded-xl border border-border bg-card">
        <header className="border-b border-border p-4 sm:p-6">
          <h2 className="text-sm font-medium">Conversaciones abandonadas</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Los saludos sueltos que nunca llegaron a ser una conversacion.
          </p>
        </header>

        <div className="space-y-5 p-4 sm:p-6">
          <label className="flex cursor-pointer items-start gap-2.5">
            <input
              type="checkbox"
              name="deactivationEnabled"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
              className="mt-0.5 size-4 shrink-0 accent-primary"
            />
            <span>
              <span className="block text-sm">Esconder las conversaciones abandonadas</span>
              <span className="block text-xs text-muted-foreground">
                Un cliente que escribio <strong>una sola vez</strong> y nunca volvio. Deja
                de verse en la bandeja y tambien en Archivados.
              </span>
            </span>
          </label>

          <div className="max-w-xs">
            <Field
              label="Esconderlas tras"
              htmlFor="days"
              hint="Dias desde el unico mensaje del cliente."
              error={state.fieldErrors?.days}
            >
              <Input
                name="days"
                type="number"
                min={settings.minDays}
                max={settings.maxDays}
                defaultValue={settings.days}
                disabled={!enabled}
                required
              />
            </Field>
          </div>

          <Alert variant="info">
            No se borra nada. La conversacion, sus mensajes y sus etiquetas siguen ahi, y{" "}
            <strong>vuelve sola a la bandeja</strong> en cuanto ese cliente escriba de
            nuevo —o en cuanto le escribas tu—, con todo su historial. Nunca se esconde un
            chat en el que el cliente escribio mas de una vez, ni uno que lleve una
            persona, ni uno con un seguimiento apuntado, una cita por delante o una
            etiqueta de <strong>No archivar</strong>. Tampoco uno en el que el cliente
            escribio y <strong>nadie alcanzo a contestarle</strong>: ese no se fue, sigue
            esperando, y tiene que verse.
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
