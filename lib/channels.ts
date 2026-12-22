import type { ChannelChoice, InboxProvider, Integration } from "@/types";

export interface ChannelDoc {
  label: string;
  href: string;
}

export interface ChannelOption {
  value: ChannelChoice;
  label: string;
  tag: string;
  description: string;
  logo: string;
  /** wordmark: el archivo ya trae el nombre; no se recorta a un cuadrado. */
  logoKind?: "icon" | "wordmark";
  docs: ChannelDoc[];
}

/**
 * La pregunta que decide el camino, en palabras del negocio.
 *
 * Meta los llama Cloud API y Coexistence; quien conecta su numero no tiene por
 * que saberlo. Van aqui para que el panel y el registro digan lo mismo.
 */
export const NUMERO_NUEVO = {
  titulo: "Un número nuevo",
  detalle: "No está en ningún WhatsApp y puede recibir un SMS o una llamada.",
};
export const NUMERO_DEL_CELULAR = {
  titulo: "El que ya uso en mi celular",
  detalle: "Está en la app WhatsApp Business y la sigues usando en el celular.",
};

/**
 * Las tres formas de conectar WhatsApp, de cara al negocio.
 *
 * Las dos primeras van directas contra Meta: la cuenta es del negocio y se
 * conecta con el dialogo del Embedded Signup. La tercera es la cuenta que el
 * cliente ya tiene en YCloud, que aporta con su API key.
 *
 * Antes las dos primeras creaban una bandeja en Chatwoot y era Chatwoot quien
 * hablaba con Meta. Ese salto ya no existe: un intermediario menos, y la
 * relacion con WhatsApp es del negocio y no nuestra.
 */
export const CHANNEL_OPTIONS: readonly ChannelOption[] = [
  {
    value: "WHATSAPP_API",
    label: NUMERO_NUEVO.titulo,
    tag: "Solo para Chats",
    description: NUMERO_NUEVO.detalle,
    logo: "/logos/whatsapp.svg",
    docs: [
      {
        label: "WhatsApp Cloud API (Meta)",
        href: "https://developers.facebook.com/docs/whatsapp/cloud-api/get-started",
      },
    ],
  },
  {
    value: "WHATSAPP_COEXISTENCE",
    label: NUMERO_DEL_CELULAR.titulo,
    tag: "Celular y Chats a la vez",
    description: NUMERO_DEL_CELULAR.detalle,
    logo: "/logos/whatsapp-coexist.svg",
    docs: [
      {
        label: "Coexistence en Meta",
        href: "https://developers.facebook.com/docs/whatsapp/cloud-api/phone-numbers/coexistence",
      },
    ],
  },
  {
    value: "OWN_PROVIDER",
    label: "YCloud",
    tag: "Ya la tienes",
    description: "Si ya tienes cuenta en YCloud, la conectamos con tu API key y tu numero.",
    logo: "/logos/ycloud.png",
    logoKind: "wordmark",
    docs: [
      {
        label: "Webhooks de YCloud",
        href: "https://docs.ycloud.com/reference/configure-webhooks",
      },
      {
        label: "Guia de integracion",
        href: "https://docs.ycloud.com/reference/webhook-integration-guide",
      },
    ],
  },
] as const;

export function providerOf(choice: ChannelChoice): InboxProvider {
  return choice === "OWN_PROVIDER" ? "YCLOUD" : "META";
}

/**
 * Si esta eleccion se conecta con el dialogo de Meta.
 *
 * Las de Meta no se pueden conectar con un formulario: su alta es el Embedded
 * Signup, que ocurre en el navegador y termina en un intercambio de codigo por
 * token. YCloud si, porque el cliente trae su API key.
 */
export function usaDialogoDeMeta(choice: ChannelChoice): boolean {
  return choice !== "OWN_PROVIDER";
}

export function channelOf(integration: Pick<Integration, "provider" | "channel">): ChannelChoice {
  if (integration.channel) return integration.channel;
  return integration.provider === "YCLOUD" ? "OWN_PROVIDER" : "WHATSAPP_API";
}

export function optionOf(choice: ChannelChoice): ChannelOption {
  return CHANNEL_OPTIONS.find((option) => option.value === choice) ?? CHANNEL_OPTIONS[0];
}
