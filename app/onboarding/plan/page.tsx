import { getSetup } from "@/lib/api";
import { withValidSession } from "@/lib/session-guard";
import { OnboardingScreen } from "@/components/onboarding/onboarding-screen";
import { PlanForm } from "./plan-form";

export const metadata = { title: "Plan" };

export default async function PlanStep() {
  const setup = await withValidSession(getSetup);

  return (
    <OnboardingScreen
      step="plan"
      title="Elige tu plan"
      lead="Empieza por donde quieras. Puedes cambiarlo mas adelante."
      width="760px"
    >
      <PlanForm setup={setup} />
    </OnboardingScreen>
  );
}
