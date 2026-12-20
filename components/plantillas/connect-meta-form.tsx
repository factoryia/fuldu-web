"use client";

import { useActionState, useEffect } from "react";
import { Link2, ShieldCheck } from "lucide-react";

import { connectMetaAction, type ConnectMetaState } from "@/lib/actions/templates";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

const initialState: ConnectMetaState = {};

/**
 * Conexion con la cuenta de WhatsApp Business del negocio.
 *
 * Se pide aqui y no en la pantalla de integracion porque son cosas distintas:
 * la integracion dice por donde entran los mensajes, y esto identifica la
 * cuenta del negocio en Meta, que es lo unico que permite administrar sus
 * plantillas.
 */
export function ConnectMetaForm({
  businessId,
  onConectada,
}: {
  businessId: string;
  /** Si se cambia la cuenta desde un dialogo: se llama al quedar conectada. */
  onConectada?: () => void;
}) {
  const action = connectMetaAction.bind(null, businessId);
  const [state, formAction, pending] = useActionState(action, initialState);

  useEffect(() => {
    if (state.ok) onConectada?.();
  }, [state.ok, onConectada]);

  return (
    <div className="mx-auto max-w-xl">
      <div className="rounded-2xl border border-border bg-card p-6 sm:p-8">
        <span className="inline-flex size-10 items-center justify-center rounded-xl border border-border bg-muted">
          <Link2 className="size-5 text-muted-foreground" aria-hidden />
        </span>

        <h2 className="mt-4 text-lg font-semibold tracking-[-0.01em]">
          Conecta tu cuenta de WhatsApp Business
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Las plantillas viven en tu cuenta de Meta, no aqui. Con estos datos fuldu puede
          consultarlas y crear nuevas en tu nombre.
        </p>

        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Los encuentras en{" "}
          <a
            href="https://developers.facebook.com/apps"
            target="_blank"
            rel="noreferrer"
            className="font-medium text-foreground underline underline-offset-4"
          >
            developers.facebook.com
          </a>{" "}
          &rarr; tu app &rarr; WhatsApp &rarr; configuracion de la API.
        </p>

        {state.error && (
          <Alert variant="error" className="mt-5">
            {state.error}
          </Alert>
        )}

        <form action={formAction} className="mt-6 space-y-4">
          <Field
            label="Identificador de la cuenta de WhatsApp Business"
            htmlFor="wabaId"
            hint="Solo numeros. En el panel de Meta aparece como WhatsApp Business Account ID."
            error={state.fieldErrors?.wabaId}
          >
            <Input
              id="wabaId"
              name="wabaId"
              inputMode="numeric"
              autoComplete="off"
              placeholder="123456789012345"
              defaultValue={state.values?.wabaId}
              required
            />
          </Field>

          <Field
            label="Identificador del numero (opcional)"
            htmlFor="phoneNumberId"
            hint="Solo hace falta para enviar. Para administrar plantillas puedes dejarlo vacio."
            error={state.fieldErrors?.phoneNumberId}
          >
            <Input
              id="phoneNumberId"
              name="phoneNumberId"
              inputMode="numeric"
              autoComplete="off"
              placeholder="123456789012345"
              defaultValue={state.values?.phoneNumberId}
            />
          </Field>

          <Field
            label="Token de acceso"
            htmlFor="accessToken"
            hint="Se guarda cifrado en el servidor y no se vuelve a mostrar."
            error={state.fieldErrors?.accessToken}
          >
            {/* type=password para que no quede a la vista de quien pase por
                detras; autoComplete=off para que el navegador no lo guarde
                como si fuera una contrasena del usuario. */}
            <Input
              id="accessToken"
              name="accessToken"
              type="password"
              autoComplete="off"
              placeholder="EAAG..."
              required
            />
          </Field>

          <div className="flex items-start gap-2 rounded-lg border border-border bg-muted/50 p-3">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
            <p className="text-xs leading-relaxed text-muted-foreground">
              Antes de guardar nada, fuldu comprueba las credenciales contra Meta. Si el token no
              sirve, te lo decimos aqui en vez de dejarte una conexion rota.
            </p>
          </div>

          <Button type="submit" size="lg" loading={pending} className="w-full">
            Conectar
          </Button>
        </form>
      </div>
    </div>
  );
}
