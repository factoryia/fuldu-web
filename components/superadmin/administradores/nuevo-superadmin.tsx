"use client";

import { useActionState, useEffect, useRef } from "react";

import { createSuperAdminAction, type NuevoSuperAdminState } from "@/lib/actions/superadmins";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

const INICIAL: NuevoSuperAdminState = {};

/**
 * El alta de un superadministrador.
 *
 * Sin contrasena para la cuenta nueva, a proposito: le llega una invitacion y
 * la elige ella. Lo que se escribe aqui es la contrasena de quien la crea, para
 * confirmar que es quien dice ser.
 *
 * El aviso de arriba no es decoracion: esta cuenta puede entrar a todos los
 * negocios y crear o apagar a otros superadministradores. Y el correo es la
 * llave -quien lo controle, controla la cuenta-, por eso se pide revisarlo.
 */
export function NuevoSuperAdmin({
  pideCodigo,
  onCerrar,
  onCreado,
}: {
  pideCodigo: boolean;
  onCerrar: () => void;
  onCreado: (correo: string) => void;
}) {
  const [state, formAction, pending] = useActionState(createSuperAdminAction, INICIAL);

  const avisado = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (state.savedAt && state.invitedEmail && avisado.current !== state.savedAt) {
      avisado.current = state.savedAt;
      onCreado(state.invitedEmail);
    }
  }, [state.savedAt, state.invitedEmail, onCreado]);

  return (
    <Dialog
      size="lg"
      title="Nuevo superadministrador"
      description="Le llega una invitacion por correo para elegir su contrasena. Dura 48 horas."
      onClose={() => {
        if (!pending) onCerrar();
      }}
    >
      <Alert variant="warning" className="mb-4" title="Acceso a toda la plataforma">
        Podra entrar a todos los negocios, cambiar sus planes y su soporte, y crear o desactivar
        otros superadministradores.
      </Alert>

      {state.error && (
        <Alert variant="error" className="mb-4">
          {state.error}
        </Alert>
      )}

      <form action={formAction} className="space-y-4">
        <fieldset className="space-y-4" disabled={pending}>
          <Field label="Nombre" htmlFor="nuevo-name" error={state.fieldErrors?.name}>
            <Input
              id="nuevo-name"
              name="name"
              defaultValue={state.values?.name}
              maxLength={120}
              required
              autoFocus
            />
          </Field>

          <Field
            label="Correo"
            htmlFor="nuevo-email"
            hint="Ahi le llega la invitacion. Revisalo bien: quien controle ese correo controla la cuenta."
            error={state.fieldErrors?.email}
          >
            <Input
              id="nuevo-email"
              name="email"
              type="email"
              defaultValue={state.values?.email}
              maxLength={255}
              required
            />
          </Field>

          <div className="space-y-4 border-t border-border pt-4">
            <p className="text-sm font-medium">Confirma que eres tu</p>

            <Field
              label="Tu contrasena"
              htmlFor="nuevo-password"
              hint="La tuya: la de la cuenta nueva la elige la persona invitada."
              error={state.fieldErrors?.password}
            >
              <Input
                id="nuevo-password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
              />
            </Field>

            {pideCodigo && (
              <Field
                label="Codigo de verificacion"
                htmlFor="nuevo-code"
                hint="El que muestra ahora tu aplicacion de dos pasos."
              >
                <Input
                  id="nuevo-code"
                  name="code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  required
                />
              </Field>
            )}
          </div>
        </fieldset>

        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" onClick={onCerrar} disabled={pending}>
            Cancelar
          </Button>
          <Button type="submit" loading={pending}>
            Crear y enviar invitacion
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
