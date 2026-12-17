import {
  Camera,
  KeyRound,
  Mail,
  MessageCircle,
  MessageSquare,
  FlaskConical,
  Globe,
  type LucideIcon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { PROVIDER_LABEL, type InboxProvider } from "@/types";

/** Un icono por proveedor. El Record obliga a anadirlo al crecer el enum. */
const ICON: Record<InboxProvider, LucideIcon> = {
  YCLOUD: KeyRound,
  META: MessageCircle,
  INSTAGRAM: Camera,
  FACEBOOK: MessageSquare,
  EMAIL: Mail,
  PRUEBA: FlaskConical,
  WEB: Globe,
};

/** De quien es la cuenta y por donde entran los mensajes. */
const TITULO: Record<InboxProvider, string> = {
  YCLOUD: "Cuenta propia del cliente",
  META: "WhatsApp propio del cliente, conectado con Meta",
  INSTAGRAM: "Mensajes directos de Instagram",
  FACEBOOK: "Mensajes de la pagina de Facebook",
  EMAIL: "Correo propio del cliente",
  PRUEBA: "Chat de prueba de mezzi: no le llega nada a nadie",
  WEB: "Chat de la página web del negocio",
};

export function ProviderBadge({
  provider,
  label,
}: {
  provider: InboxProvider;
  label?: string;
}) {
  const Icon = ICON[provider];
  return (
    <Badge variant="neutral" title={TITULO[provider]}>
      <Icon className="size-3" aria-hidden />
      {label ?? PROVIDER_LABEL[provider]}
    </Badge>
  );
}
