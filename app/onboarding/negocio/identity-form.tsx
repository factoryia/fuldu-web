"use client";

import { useActionState, useState, useTransition, type FormEvent } from "react";
import { Building2, User } from "lucide-react";

import { saveIdentityAction, type StepState } from "@/lib/actions/onboarding";
import { Alert } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { AuthButton } from "@/components/auth/auth-button";
import { AuthField } from "@/components/auth/auth-field";
import { authControl } from "@/components/auth/control";
import { ChoiceCards } from "@/components/onboarding/choice-cards";
import { LogoPicker } from "@/components/onboarding/logo-picker";
import type { LegalType, Setup } from "@/types";

const initialState: StepState = {};

const TITULAR = [
  {
    value: "NATURAL",
    label: "Persona natural",
    description: "Facturas a tu nombre. Te pediremos tu cedula.",
    icon: User,
  },
  {
    value: "COMPANY",
    label: "Empresa",
    description: "Una sociedad constituida. Te pediremos el NIT.",
    icon: Building2,
  },
] as const;

export function IdentityForm({ setup }: { setup: Setup }) {
  const [state, formAction, enviando] = useActionState(saveIdentityAction, initialState);
  const [legalType, setLegalType] = useState<LegalType | null>(setup.legalType);
  const [name, setName] = useState(setup.name ?? "");
  const [taxId, setTaxId] = useState(setup.taxId ?? "");
  const [, startTransition] = useTransition();
  const pending = enviando;

  // Se envia a mano y no con <form action>: con action, React 19 vacia el
  // formulario al terminar AUNQUE haya fallado, y quien escribio una cedula
  // corta perdia tambien el nombre y el logo elegido (la vista previa seguia
  // ahi, pero el archivo ya no viajaba).
  const enviar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    startTransition(() => formAction(datos));
  };

  // La etiqueta del documento sigue al titular. Pedir "NIT" a una persona
  // natural la hace dudar de si se equivoco de formulario.
  const esEmpresa = legalType === "COMPANY";

  return (
    <form onSubmit={enviar} className="flex flex-col gap-5">
      {state.error && (
        <Alert variant="error" className="rounded-[var(--auth-r-block)]">
          {state.error}
        </Alert>
      )}

      <fieldset disabled={pending} className="flex flex-col gap-5">
        <legend className="sr-only">Datos del negocio</legend>

        <div className="space-y-2">
          <span className="block text-[length:var(--auth-label-size)] font-medium text-auth-title">
            Quien es el titular?
          </span>
          <ChoiceCards
            name="legalType"
            options={TITULAR}
            value={legalType}
            onChange={(v) => setLegalType(v as LegalType)}
            disabled={pending}
          />
          {state.fieldErrors?.legalType && (
            <p className="text-xs text-destructive">{state.fieldErrors.legalType}</p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <AuthField
            label={esEmpresa ? "Nombre de la empresa" : "Nombre del negocio"}
            htmlFor="name"
            error={state.fieldErrors?.name}
          >
            <Input
              id="name"
              name="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={authControl}
              required
            />
          </AuthField>

          <AuthField
            label={esEmpresa ? "NIT" : "Cedula"}
            htmlFor="taxId"
            hint={esEmpresa ? "9 numeros y el digito de verificacion: 900123456-7." : "Solo numeros, sin puntos."}
            error={state.fieldErrors?.taxId}
          >
            <Input
              id="taxId"
              name="taxId"
              value={taxId}
              onChange={(e) => setTaxId(e.target.value)}
              inputMode="numeric"
              placeholder={esEmpresa ? "900123456-7" : "1020304050"}
              className={`${authControl} font-mono`}
              required
            />
          </AuthField>
        </div>

        <LogoPicker current={setup.logoUrl} currentKey={setup.logoKey} error={state.fieldErrors?.logo} />
      </fieldset>

      <AuthButton className="mt-1" loading={pending} loadingLabel="Guardando...">
        Continuar
      </AuthButton>
    </form>
  );
}
