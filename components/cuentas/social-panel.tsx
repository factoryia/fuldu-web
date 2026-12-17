"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";

import { ConectarRedesModal } from "@/components/cuentas/conectar-redes-modal";
import { SocialChannels } from "@/components/cuentas/social-channels";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { TODO_EN_CANALES, type PuedeEnCanales } from "@/components/cuentas/permisos-de-canales";
import type { AgentChannel, InboxChannel, SocialSetup } from "@/types";

const COPY = {
  instagram: {
    titulo: "Instagram",
    descripcion: "Mensajes directos de tu cuenta profesional, en la bandeja.",
    conectar: "Conectar Instagram",
    vacioTitulo: "Sin Instagram",
    vacio: "Todavia no hay mensajes directos. Conecta la pagina de Facebook que tiene el Instagram profesional enlazado.",
    vacioConHermana: (nombre: string) =>
      `Messenger de ${nombre} ya esta conectado. Si esa pagina tiene Instagram profesional, vuelve a conectar para traer los mensajes directos.`,
  },
  facebook: {
    titulo: "Facebook",
    descripcion: "Mensajes de tu pagina de Facebook (Messenger), en la bandeja.",
    conectar: "Conectar pagina",
    vacioTitulo: "Sin pagina de Facebook",
    vacio: "Todavia no hay Messenger. Conecta la pagina de Facebook de tu negocio.",
    vacioConHermana: (nombre: string) =>
      `Instagram de ${nombre} ya esta conectado. Vuelve a conectar para traer tambien Messenger de esa pagina.`,
  },
} as const;

/**
 * Una red, no las dos.
 *
 * Instagram y Facebook se conectan con el mismo dialogo de Meta, pero no son
 * la misma bandeja. Quien entra por Instagram tiene que ver Instagram; quien
 * entra por Facebook, Messenger.
 */
export function SocialPanel({
  red,
  businessId,
  setup,
  channels,
  hermana,
  agentes,
  puede = TODO_EN_CANALES,
}: {
  puede?: PuedeEnCanales;
  red: "instagram" | "facebook";
  businessId: string;
  setup: SocialSetup;
  channels: InboxChannel[];
  /** El nombre de la otra red, si ya hay una pagina conectada. */
  hermana: string | null;
  /** Los agentes encendidos del negocio, para decir quien contesta por aqui. */
  agentes?: { id: string; name: string; channel: AgentChannel | null }[];
}) {
  const router = useRouter();
  const [abrir, setAbrir] = useState(false);
  const copy = COPY[red];

  return (
    <div>
      <PageHeader
        title={copy.titulo}
        description={copy.descripcion}
        action={
          puede.crear ? (
            <Button type="button" onClick={() => setAbrir(true)}>
              <Plus aria-hidden />
              {copy.conectar}
            </Button>
          ) : undefined
        }
      />

      <SocialChannels
        businessId={businessId}
        channels={channels}
        red={red}
        agentes={agentes}
        puede={puede}
      />

      {channels.length === 0 && (
        <div className="rounded-xl border border-border bg-card">
          <EmptyState
            icon={Plus}
            title={copy.vacioTitulo}
            description={hermana ? copy.vacioConHermana(hermana) : copy.vacio}
            action={
              puede.crear ? (
                <Button type="button" onClick={() => setAbrir(true)}>
                  <Plus aria-hidden />
                  {copy.conectar}
                </Button>
              ) : undefined
            }
          />
        </div>
      )}

      {abrir && (
        <ConectarRedesModal
          red={red}
          businessId={businessId}
          setup={setup}
          onClose={() => setAbrir(false)}
          onConnected={(channels) => {
            const ok = red === "instagram"
              ? channels.some((c) => c.provider === "INSTAGRAM")
              : channels.some((c) => c.provider === "FACEBOOK");
            if (ok) setAbrir(false);
            router.refresh();
          }}
        />
      )}
    </div>
  );
}
