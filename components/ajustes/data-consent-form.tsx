"use client";

import { useActionState, useState } from "react";
import { ShieldCheck } from "lucide-react";

import { saveDataConsentAction, type DataConsentState } from "@/lib/actions/data-consent";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { DataConsentSettings } from "@/types";

const initial: DataConsentState = {};

/**
 * Autorizacion de tratamiento de datos, por negocio.
 *
 * La vista previa de la derecha muestra la pregunta tal y como le llega al
 * cliente. No se arma aqui: viene del backend, que es quien decide donde va el
 * enlace. Reconstruir esa regla en el navegador seria garantizar que algun dia
 * la pantalla ensene una cosa y el cliente reciba otra.
 */
export function DataConsentForm({
  businessId,
  settings,
}: {
  businessId: string;
  settings: DataConsentSettings;
}) {
  const [state, formAction, pending] = useActionState(
    saveDataConsentAction.bind(null, businessId),
    initial,
  );

  const [enabled, setEnabled] = useState(settings.enabled);

  return (
    <form action={formAction} className="space-y-6">
      {state.error && <Alert variant="error">{state.error}</Alert>}
      {state.savedAt && !state.error && (
        <Alert variant="success">
          Guardado. Aplica al siguiente cliente que escriba por primera vez.
        </Alert>
      )}

      <section className="rounded-xl border border-border bg-card">
        <header className="border-b border-border p-4 sm:p-6">
          <h2 className="text-sm font-medium">Autorizacion de tratamiento de datos</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Ley 1581 de 2012 (habeas data). Con esto activo, a quien escribe por primera
            vez se le pide autorizacion antes de que el agente conteste.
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
              <span className="block text-sm">Pedir autorizacion antes de atender</span>
              <span className="block text-xs text-muted-foreground">
                Se pregunta una sola vez por persona. Quien ya autorizo no vuelve a
                verlo, ni siquiera en conversaciones nuevas.
              </span>
            </span>
          </label>

          <Field
            label="Enlace a tu politica de tratamiento de datos"
            htmlFor="policyUrl"
            hint="Si lo dejas vacio se pregunta igual, pero la autorizacion deja de estar informada."
            error={state.fieldErrors?.policyUrl}
          >
            <Input
              name="policyUrl"
              type="url"
              inputMode="url"
              placeholder="https://tunegocio.com/politica-de-datos"
              defaultValue={settings.policyUrl ?? ""}
              disabled={!enabled}
            />
          </Field>

          <Field
            label="La pregunta"
            htmlFor="requestMessage"
            hint="Vacio = el texto por defecto. Escribe {enlace} donde quieras que aparezca el enlace; si no lo pones, va al final."
          >
            <textarea
              id="requestMessage"
              name="requestMessage"
              rows={6}
              placeholder={settings.defaultRequestMessage}
              defaultValue={settings.requestMessage ?? ""}
              disabled={!enabled}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none transition-colors placeholder:text-subtle focus-visible:border-primary disabled:opacity-50"
            />
          </Field>

          <div className="grid gap-4 lg:grid-cols-2">
            <Field
              label="Cuando acepta"
              htmlFor="acceptedMessage"
              hint="Vacio = el texto por defecto."
            >
              <textarea
                id="acceptedMessage"
                name="acceptedMessage"
                rows={3}
                placeholder={settings.defaultAcceptedMessage}
                defaultValue={settings.acceptedMessage ?? ""}
                disabled={!enabled}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none transition-colors placeholder:text-subtle focus-visible:border-primary disabled:opacity-50"
              />
            </Field>

            <Field
              label="Cuando no acepta"
              htmlFor="declinedMessage"
              hint="Vacio = el texto por defecto."
            >
              <textarea
                id="declinedMessage"
                name="declinedMessage"
                rows={3}
                placeholder={settings.defaultDeclinedMessage}
                defaultValue={settings.declinedMessage ?? ""}
                disabled={!enabled}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none transition-colors placeholder:text-subtle focus-visible:border-primary disabled:opacity-50"
              />
            </Field>
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card p-4 sm:p-6">
        <h3 className="flex items-center gap-2 text-sm font-medium">
          <ShieldCheck className="size-4 text-muted-foreground" aria-hidden />
          Lo que ve el cliente ahora mismo
        </h3>

        <div className="mt-3 max-w-md whitespace-pre-wrap rounded-2xl rounded-tl-sm border border-border bg-muted/40 px-4 py-3 text-sm">
          {settings.preview}
        </div>

        <p className="mt-3 text-xs text-muted-foreground">
          Se guarda quien autorizo, cuando, y el texto exacto que leyo. Si manana cambias
          estas palabras, lo ya autorizado conserva las de su dia: sin eso, la fecha sola
          no demuestra nada.
        </p>
      </section>

      <Alert variant="info">
        Esto solo decide si contesta el <strong>agente</strong>. El mensaje del cliente
        entra a la bandeja igual y una persona del equipo puede responderle cuando quiera.
        A quien responde que no, no se le vuelve a insistir.
      </Alert>

      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>
          {pending ? "Guardando..." : "Guardar cambios"}
        </Button>
      </div>
    </form>
  );
}
