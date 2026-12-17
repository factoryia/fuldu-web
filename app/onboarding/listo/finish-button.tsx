"use client";

import { useActionState } from "react";
import { ArrowRight } from "lucide-react";

import { completeSetupAction } from "@/lib/actions/onboarding";
import { AuthButton } from "@/components/auth/auth-button";

export function FinishButton() {
  // La accion no devuelve estado: o redirige al panel o lanza, y el error.tsx
  // de la ruta se encarga. Aqui solo hace falta saber si esta en curso.
  const [, formAction, pending] = useActionState(async () => {
    await completeSetupAction();
  }, undefined);

  return (
    <form action={formAction}>
      <AuthButton loading={pending} loadingLabel="Abriendo tu panel...">
        Entrar al panel
        <ArrowRight className="size-4" aria-hidden />
      </AuthButton>
    </form>
  );
}
