"use client";

import { useActionState } from "react";

import { resetPasswordAction, type ResetState } from "@/lib/actions/recovery";
import { Alert } from "@/components/ui/alert";
import { AuthButton } from "@/components/auth/auth-button";
import { PasswordPair } from "@/components/auth/password-pair";

const initialState: ResetState = {};

export function ResetForm({ token }: { token: string }) {
  const [state, formAction, pending] = useActionState(resetPasswordAction, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {state.error && (
        <Alert variant="error" className="rounded-[var(--auth-r-block)]">
          {state.error}
        </Alert>
      )}

      {/* El codigo del enlace viaja con el formulario; no se le pide a nadie. */}
      <input type="hidden" name="token" value={token} />

      {/* Una sola columna: esta card es la estrecha, y dos campos de contrasena
          a 226 px se leen mal. */}
      <PasswordPair
        names={{ password: "password", confirm: "confirm" }}
        labels={{ password: "Contrasena nueva", confirm: "Repite la contrasena" }}
        errors={{ password: state.fieldErrors?.password, confirm: state.fieldErrors?.confirm }}
        columns={false}
        disabled={pending}
      />

      <AuthButton className="mt-2" loading={pending} loadingLabel="Guardando...">
        Guardar contrasena
      </AuthButton>
    </form>
  );
}
