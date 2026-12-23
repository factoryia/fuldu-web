import { Plug } from "lucide-react";

import { getAccess } from "@/lib/access";
import { can } from "@/lib/permissions";
import { ACCOUNT_CHANNELS, CHANNEL_LOGO } from "@/lib/cuentas";
import { CANALES_DE_MENSAJES, estadoDelCanal, type EstadoDeCanal } from "@/lib/estado-de-canales";
import { agenteContestaEnElChat, agentesDeLaBandeja } from "@/lib/inbox-agente";
import { agentsOf, channelsOf } from "@/lib/server-data";
import { getUser } from "@/lib/session";
import { PageContainer } from "@/components/layout/page-container";
import { CanalesConectados } from "@/components/canales/canales-conectados";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata = { title: "Canales" };

const FICHA = {
  META: { nombre: "WhatsApp", slug: "whatsapp", logo: CHANNEL_LOGO.whatsapp },
  YCLOUD: { nombre: "WhatsApp", slug: "whatsapp", logo: CHANNEL_LOGO.whatsapp },
  INSTAGRAM: { nombre: "Instagram", slug: "instagram", logo: CHANNEL_LOGO.instagram },
  FACEBOOK: { nombre: "Messenger", slug: "facebook", logo: CHANNEL_LOGO.facebook },
  EMAIL: { nombre: "Correo", slug: "correo", logo: CHANNEL_LOGO.gmail },
  TELEGRAM: { nombre: "Telegram", slug: "telegram", logo: CHANNEL_LOGO.telegram },
} as const;

/** Los canales conectados del negocio y como anadir otro. */
export default async function CuentasPage() {
  const user = await getUser();

  if (!user?.businessId) {
    return (
      <PageContainer>
        <div className="mx-auto max-w-md">
          <EmptyState
            icon={Plug}
            title="Sin negocio asignado"
            description="Las cuentas pertenecen a cada empresa."
          />
        </div>
      </PageContainer>
    );
  }

  const access = await getAccess();
  if (!can(access, "GET_CANALES")) {
    return (
      <PageContainer>
        <div className="mx-auto max-w-md">
          <EmptyState
            icon={Plug}
            title="Sin permiso para administrar cuentas"
            description="Un asesor atiende conversaciones; no conecta canales."
          />
        </div>
      </PageContainer>
    );
  }

  const [canalesLeidos, agentes] = await Promise.all([
    channelsOf(user.businessId).catch(() => null),
    agentsOf(user.businessId).catch(() => []),
  ]);
  const canales = canalesLeidos ?? [];
  const bandeja = agentesDeLaBandeja(agentes, canales);

  const conectados = canales.flatMap((c) => {
    const ficha = FICHA[c.provider as keyof typeof FICHA];
    if (!ficha) return [];
    let quien = c.senderRef ?? c.accountRef ?? "";
    if (c.provider === "INSTAGRAM" && /[a-z]/i.test(quien) && !quien.startsWith("@")) quien = `@${quien}`;
    const responde =
      c.provider === "EMAIL"
        ? null
        : agenteContestaEnElChat({ channelId: c.id, channel: undefined }, bandeja)
          ? "Responde el agente"
          : "Responde una persona";
    return [
      {
        id: c.id,
        nombre: ficha.nombre,
        logo: ficha.logo,
        estado: (c.tokenVencido ? "reconectar" : "conectado") as EstadoDeCanal,
        detalle: [quien, responde].filter(Boolean).join(" · "),
        href: `/ajustes/cuentas/${ficha.slug}`,
      },
    ];
  });

  // Los que faltan salen en la misma lista, con su boton para conectarlos.
  const faltan = CANALES_DE_MENSAJES.filter((c) => estadoDelCanal(canales, c.proveedores) === "sin-conectar").map(
    (c) => ({ slug: c.slug, nombre: c.nombre, logo: c.logo, href: c.conectar }),
  );

  const nuevos = [
    ...ACCOUNT_CHANNELS.filter((c) => !("soon" in c && c.soon)).map((c) => ({ label: c.label, href: c.href, logo: CHANNEL_LOGO[c.slug] })),
    { label: "Correo", href: "/ajustes/cuentas/correo", logo: CHANNEL_LOGO.gmail },
  ];

  return (
    <PageContainer>
      <div className="mx-auto w-full max-w-[680px]">
        <CanalesConectados
          canales={conectados}
          faltan={faltan}
          fallo={canalesLeidos === null}
          puedeConectar={can(access, "POST_CANALES")}
          nuevos={nuevos}
          plantillas={can(access, "GET_PLANTILLAS")}
          automatico={can(access, "GET_AJUSTES_CONVERSACIONES")}
        />
      </div>
    </PageContainer>
  );
}
