import { ChannelRow } from "./channel-row";
import type { AgentChannel, InboxChannel } from "@/types";
import { TODO_EN_CANALES, type PuedeEnCanales } from "@/components/cuentas/permisos-de-canales";

/** Las bandejas de esta red que el negocio ya tiene conectadas. */
export function SocialChannels({
  businessId,
  channels,
  red,
  agentes,
  puede = TODO_EN_CANALES,
}: {
  puede?: PuedeEnCanales;
  businessId: string;
  channels: InboxChannel[];
  red: "instagram" | "facebook";
  /** Los agentes encendidos del negocio, para decir quien contesta de verdad. */
  agentes?: { id: string; name: string; channel: AgentChannel | null }[];
}) {
  if (channels.length === 0) return null;

  const esInstagram = red === "instagram";

  return (
    <ul className="space-y-3">
      {channels.map((canal) => (
        <ChannelRow
          key={canal.id}
          businessId={businessId}
          channelId={canal.id}
          logo={esInstagram
            ? "/logos/channels/instagram.svg"
            : "/logos/channels/facebook.svg"}
          titulo={canal.senderRef ?? `ID ${canal.accountRef}`}
          tokenVencido={canal.tokenVencido}
          diasParaVencer={canal.diasParaVencer}
          agentEnabled={canal.agentEnabled ?? true}
          agentes={agentes}
          provider={canal.provider}
          puede={puede}
          detalle={
            (esInstagram ? "Instagram" : "Messenger") +
            " · conectada el " +
            new Date(canal.connectedAt).toLocaleDateString("es-CO", {
              day: "numeric",
              month: "long",
              timeZone: "America/Bogota",
            })
          }
        />
      ))}
    </ul>
  );
}
