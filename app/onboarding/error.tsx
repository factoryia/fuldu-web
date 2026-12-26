"use client";

import { AuthScreen } from "@/components/auth/auth-screen";
import { AuthButton } from "@/components/auth/auth-button";
import { Alert } from "@/components/ui/alert";
import { textoDeError } from "@/lib/errores";

export default function OnboardingError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return (
    <AuthScreen
      title="Se nos cruzo un cable"
      lead="No pudimos cargar este paso. Tu cuenta ya existe: nada de lo que guardaste se perdio."
    >
      <div className="flex flex-col gap-5">
        <Alert variant="error" className="rounded-[var(--auth-r-block)]">
          {textoDeError(error)}
        </Alert>

        <AuthButton type="button" onClick={retry}>
          Reintentar
        </AuthButton>
      </div>
    </AuthScreen>
  );
}
