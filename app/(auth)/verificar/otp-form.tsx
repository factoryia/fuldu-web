"use client";

import { useActionState, useRef } from "react";

import { verifyCodeAction, type VerifyState } from "@/lib/actions/recovery";
import { Alert } from "@/components/ui/alert";
import { AuthButton } from "@/components/auth/auth-button";
import { OtpInput } from "@/components/auth/otp-input";

const initialState: VerifyState = {};

export function OtpForm({ email }: { email: string }) {
  const [state, formAction, pending] = useActionState(verifyCodeAction, initialState);
  const formRef = useRef<HTMLFormElement>(null);

  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-5">
      {state.error && (
        <Alert variant="error" className="rounded-[var(--auth-r-field)]">
          {state.error}
        </Alert>
      )}
      {state.info && (
        <Alert variant="success" className="rounded-[var(--auth-r-field)]">
          {state.info}
        </Alert>
      )}

      {/* El correo al que se mando el codigo viaja con el formulario: la
          accion lo necesita para verificar y para reenviar. */}
      <input type="hidden" name="email" value={email} />

      <fieldset disabled={pending} className="min-w-0 space-y-2">
        <legend className="text-[length:var(--auth-label-size)] font-medium text-auth-title">
          Codigo de verificacion
        </legend>
        <OtpInput
          disabled={pending}
          invalid={Boolean(state.error)}
          onComplete={() => {
            if (!pending) formRef.current?.requestSubmit();
          }}
        />
      </fieldset>

      <AuthButton loading={pending} loadingLabel="Comprobando...">
        Verificar
      </AuthButton>

      {/*
        Comparte formulario con el boton de arriba y se distingue por `intent`:
        asi el codigo escrito no se pierde al pedir otro, que es justo cuando
        mas rabia daria perderlo.
      */}
      <button
        type="submit"
        name="intent"
        value="resend"
        disabled={pending}
        className="mx-auto text-[length:var(--auth-meta-size)] text-auth-title underline underline-offset-4 transition-colors hover:text-auth-brand disabled:opacity-50"
      >
        No te llego? Enviar otro codigo
      </button>
    </form>
  );
}
