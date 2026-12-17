import { notFound } from "next/navigation";

import { OnboardingScreen } from "@/components/onboarding/onboarding-screen";
import { IdentityForm } from "@/app/onboarding/negocio/identity-form";
import type { Setup } from "@/types";

export const metadata = { title: "Onboarding (demo)" };

/** Demo de desarrollo del paso 1 del asistente, sin backend. En produccion no existe. */
export default function OnboardingDemoPage() {
  if (process.env.NODE_ENV === "production") notFound();
  const setup = {
    name: "THE BODY SHOP",
    legalType: null,
    taxId: null,
    logoKey: null,
    logoUrl: null,
  } as unknown as Setup;
  return (
    <OnboardingScreen
      step="negocio"
      title="Cuentanos de tu negocio"
      lead="Con esto personalizamos tu cuenta y tus documentos."
    >
      <IdentityForm setup={setup} />
    </OnboardingScreen>
  );
}
