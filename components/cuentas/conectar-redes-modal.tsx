"use client";

import { SocialSignupButton } from "@/components/cuentas/social-signup-button";
import { Dialog } from "@/components/ui/dialog";
import type { SocialChannel, SocialSetup } from "@/types";

/**
 * El dialogo de Meta, fuera de la pagina.
 *
 * Instagram y Facebook se conectan con el mismo login: Instagram no tiene
 * acceso propio, entra por la pagina de Facebook enlazada. El modal lo dice
 * una vez, cuando alguien va a conectar, y no deja la pagina llena de eso.
 */
export function ConectarRedesModal({
  red,
  businessId,
  setup,
  onClose,
  onConnected,
}: {
  red: "instagram" | "facebook";
  businessId: string;
  setup: SocialSetup;
  onClose: () => void;
  onConnected: (channels: SocialChannel[]) => void;
}) {
  const esInstagram = red === "instagram";

  return (
    <Dialog
      title={esInstagram ? "Conectar Instagram" : "Conectar Facebook"}
      description={
        esInstagram
          ? "Meta no deja entrar a Instagram solo. Eliges la pagina de Facebook que tiene el Instagram profesional enlazado."
          : "Eliges la pagina de tu negocio. Queda Messenger. Si esa pagina tiene Instagram profesional, tambien se conecta."
      }
      onClose={onClose}
      size="md"
    >
      <SocialSignupButton
        businessId={businessId}
        setup={setup}
        enfoque={red}
        onConnected={onConnected}
      />
    </Dialog>
  );
}
