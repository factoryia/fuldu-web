"use client";

import { useActionState, useEffect, useRef } from "react";

import {
  changeSuperAdminAction,
  type ConfirmacionState,
  type OperacionSuperAdmin,
} from "@/lib/actions/superadmins";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { SuperAdmin } from "@/types";

const INICIAL: ConfirmacionState = {};

type Textos = {
  titulo: string;
  descripcion: string;
  boton: string;
  destructiva: boolean;
};

/**
 * Lo que dice cada dialogo. La consecuencia va escrita entera: "desactivar" a
 * secas no le cuenta a nadie que las sesiones que tenia abiertas mueren en el
 * acto y que reactivarla no las devuelve.
 */
const TEXTOS: Record<OperacionSuperAdmin, (c: SuperAdmin) => Textos> = {
  deactivate: (c) => ({
    titulo: `Desactivar a ${c.name}?`,
    descripcion:
      "Pierde el acceso en su siguiente clic: sus sesiones abiertas dejan de valer, y no " +
      "vuelven aunque la reactives. Sus enlaces pendientes tambien dejan de servir. La cuenta " +
      "no se borra: su historial se queda. Si un dia la reactivas, tendra que elegir una " +
      "contrasena nueva.",
    boton: "Si, desactivar",
    destructiva: true,
  }),
  reactivate: (c) => ({
    titulo: `Reactivar a ${c.name}?`,
    descripcion:
      `Recupera el acceso a toda la plataforma, pero no con su contrasena de antes: le llega ` +
      `a ${c.email} un enlace de 48 horas para elegir otra, y hasta entonces no puede entrar. ` +
      "Las sesiones que tenia antes de desactivarla siguen sin valer.",
    boton: "Si, reactivar",
    destructiva: false,
  }),
  invitation: (c) => ({
    titulo: `Reenviar la invitacion a ${c.email}?`,
    descripcion:
      "Le llega un enlace nuevo que dura 48 horas para elegir su contrasena. El anterior deja " +
      "de servir.",
    boton: "Reenviar invitacion",
    destructiva: false,
  }),
};

/**
 * La confirmacion de una operacion sobre una cuenta de superadministrador.
 *
 * Pide la contrasena de QUIEN ACTUA -y su codigo de dos pasos, si lo tiene-,
 * que es lo que el backend exige para cualquier cambio en estas cuentas. No es
 * un "estas seguro?" de adorno: una sesion robada no tiene la contrasena, y sin
 * ella no puede apagar a los demas ni fabricarse un superadministrador.
 *
 * Mientras se envia no se puede cerrar: cerrar a mitad dejaria sin saber si la
 * operacion se hizo.
 */
export function ConfirmarOperacion({
  operacion,
  cuenta,
  pideCodigo,
  onCerrar,
  onHecho,
}: {
  operacion: OperacionSuperAdmin;
  cuenta: SuperAdmin;
  pideCodigo: boolean;
  onCerrar: () => void;
  onHecho: () => void;
}) {
  const accion = changeSuperAdminAction.bind(null, operacion, cuenta.id);
  const [state, formAction, pending] = useActionState(accion, INICIAL);
  const textos = TEXTOS[operacion](cuenta);

  // Una sola vez por operacion hecha, aunque quien abrio el dialogo pase una
  // funcion nueva en cada pintado.
  const avisado = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (state.doneAt && avisado.current !== state.doneAt) {
      avisado.current = state.doneAt;
      onHecho();
    }
  }, [state.doneAt, onHecho]);

  return (
    <Dialog
      title={textos.titulo}
      description={textos.descripcion}
      onClose={() => {
        if (!pending) onCerrar();
      }}
    >
      {state.error && (
        <Alert variant="error" className="mb-4">
          {state.error}
        </Alert>
      )}

      <form action={formAction} className="space-y-4">
        <fieldset className="space-y-4" disabled={pending}>
          <Field
            label="Tu contrasena"
            htmlFor="confirmar-password"
            hint="La tuya, no la de esta cuenta: confirma que quien lo pide eres tu."
            error={state.fieldErrors?.password}
          >
            <Input
              id="confirmar-password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              autoFocus
            />
          </Field>

          {pideCodigo && (
            <Field
              label="Codigo de verificacion"
              htmlFor="confirmar-code"
              hint="El que muestra ahora tu aplicacion de dos pasos."
            >
              <Input
                id="confirmar-code"
                name="code"
                inputMode="numeric"
                autoComplete="one-time-code"
                required
              />
            </Field>
          )}
        </fieldset>

        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" onClick={onCerrar} disabled={pending}>
            Cancelar
          </Button>
          <Button
            type="submit"
            variant={textos.destructiva ? "destructive" : "primary"}
            loading={pending}
          >
            {textos.boton}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
