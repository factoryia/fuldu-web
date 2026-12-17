import { redirect } from "next/navigation";

import { getMetaSetup } from "@/lib/api";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { OnboardingScreen } from "@/components/onboarding/onboarding-screen";
import { MetaConnectStep } from "@/components/onboarding/meta-connect-step";

export const metadata = { title: "Conectar con Meta" };

export default async function ConectarConMetaStep() {
  const user = await getUser();
  if (!user?.businessId) redirect("/onboarding");

  const setup = await withValidSession(() => getMetaSetup(user.businessId!));

  return (
    <OnboardingScreen
      step="canal"
      title="Conecta tu cuenta de WhatsApp"
      lead="Se abre una ventana de Meta. Eliges tu cuenta y tu numero, y listo."
      width="720px"
    >
      <MetaConnectStep businessId={user.businessId} setup={setup} />
    </OnboardingScreen>
  );
}
