import { getSetup } from "@/lib/api";
import { withValidSession } from "@/lib/session-guard";
import { OnboardingScreen } from "@/components/onboarding/onboarding-screen";
import { IdentityForm } from "./identity-form";

export const metadata = { title: "Tu negocio" };

export default async function IdentityStep() {
  const setup = await withValidSession(getSetup);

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
