"use client";

import { useActionState } from "react";

import { signupAction, type SignupState } from "@/lib/actions/signup";
import { Alert } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { AuthButton } from "@/components/auth/auth-button";
import { AuthField } from "@/components/auth/auth-field";
import { PasswordPair } from "@/components/auth/password-pair";
import { authControl } from "@/components/auth/control";

const initialState: SignupState = {};

/**
 * El alta pide lo minimo para existir: la empresa y quien la administra.
 *
 * Dos cosas que estaban aqui y ya no:
 *
 *  - El identificador de la cuenta. Se deriva del nombre en el servidor y los
 *    choques se resuelven con sufijo (lib/actions/signup.ts). Nadie deberia
 *    tener que escribir un detalle de URL para darse de alta.
 *  - El proveedor de la bandeja (Chatwoot o YCloud). Es configuracion, no
 *    registro: vive en Ajustes → Cuentas, que ya sabe conectar y cambiar
 *    avisando de lo que implica.
 */
export function SignupForm() {
  const [state, formAction, pending] = useActionState(signupAction, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {state.error && (
        <Alert variant="error" className="rounded-[var(--auth-r-block)]">
          {state.error}
        </Alert>
      )}

      <fieldset disabled={pending} className="flex flex-col gap-4">
        <legend className="sr-only">Tus datos</legend>

        <AuthField
          label="Nombre de la empresa"
          htmlFor="businessName"
          error={state.fieldErrors?.businessName}
        >
          <Input
            name="businessName"
            defaultValue={state.values?.businessName}
            placeholder="Escribe el nombre de tu empresa..."
            className={authControl}
            required
            autoFocus
          />
        </AuthField>

        <div className="grid gap-4 sm:grid-cols-2">
          <AuthField label="Tu nombre" htmlFor="ownerName" error={state.fieldErrors?.ownerName}>
            <Input
              name="ownerName"
              defaultValue={state.values?.ownerName}
              placeholder="Escribe tu nombre..."
              className={authControl}
              required
            />
          </AuthField>

          <AuthField
            label="Correo electronico"
            htmlFor="ownerEmail"
            error={state.fieldErrors?.ownerEmail}
          >
            <Input
              name="ownerEmail"
              type="email"
              autoComplete="email"
              placeholder="Escribe tu correo..."
              defaultValue={state.values?.ownerEmail}
              className={authControl}
              required
            />
          </AuthField>
        </div>

        <PasswordPair
          names={{ password: "ownerPassword", confirm: "ownerPasswordConfirm" }}
          errors={{
            password: state.fieldErrors?.ownerPassword,
            confirm: state.fieldErrors?.ownerPasswordConfirm,
          }}
          disabled={pending}
        />
      </fieldset>

      <AuthButton className="mt-2" loading={pending} loadingLabel="Creando tu cuenta...">
        Crear cuenta
      </AuthButton>
    </form>
  );
}
