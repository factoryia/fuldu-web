import { getSetup } from "@/lib/api";
import { withValidSession } from "@/lib/session-guard";
import { OnboardingScreen } from "@/components/onboarding/onboarding-screen";
import { ChannelForm } from "./channel-form";

export const metadata = { title: "Conectar WhatsApp" };

export default async function ChannelStep() {
  const setup = await withValidSession(getSetup);

  return (
    <OnboardingScreen
      step="canal"
      title="Conecta tu WhatsApp"
      lead="Por aqui entraran y saldran los mensajes de tus clientes."
      width="720px"
    >
      <ChannelForm setup={setup} />
    </OnboardingScreen>
  );
}
