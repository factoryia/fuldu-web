"use client";

import { useActionState } from "react";

import { requestResetAction, type RecoverState } from "@/lib/actions/recovery";
import { Alert } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { AuthButton } from "@/components/auth/auth-button";
import { AuthField } from "@/components/auth/auth-field";
import { authControl } from "@/components/auth/control";

const initialState: RecoverState = {};

export function RecoverForm() {
  const [state, formAction, pending] = useActionState(requestResetAction, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {state.error && (
        <Alert variant="error" className="rounded-[var(--auth-r-block)]">
          {state.error}
        </Alert>
      )}

      <AuthField label="Correo electronico" htmlFor="email">
        <Input
          name="email"
          type="email"
          autoComplete="email"
          placeholder="Escribe tu correo..."
          defaultValue={state.email}
          className={authControl}
          required
          autoFocus
        />
      </AuthField>

      <AuthButton className="mt-2" loading={pending} loadingLabel="Enviando...">
        Enviar enlace
      </AuthButton>
    </form>
  );
}
