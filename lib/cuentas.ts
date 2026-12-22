import type { MessageChannel, SubscriptionPlan } from "@/types";

/**
 * Canales que un negocio puede conectar como cuentas.
 *
 * No son los filtros de la bandeja: eso vive en "Filtrar por". Aqui se
 * administra la conexion (API key, numero, Meta). Lo que siga marcado como
 * "pronto" se lista para que se vea el mapa, pero todavia no tiene pantalla.
 *
 * El sidebar solo apunta al hub `/ajustes/cuentas`; de ahi se entra a cada
 * canal. Listarlos otra vez debajo del filtro parecia un menu duplicado.
 *
 * El correo no esta aqui: es un complemento, no un canal. Se instala en
 * Ajustes → Integraciones → Complementos.
 */
export const ACCOUNT_CHANNELS = [
  { slug: "whatsapp", label: "WhatsApp", href: "/ajustes/cuentas/whatsapp" },
  { slug: "instagram", label: "Instagram", href: "/ajustes/cuentas/instagram" },
  { slug: "messenger", label: "Facebook", href: "/ajustes/cuentas/facebook" },
  { slug: "telegram", label: "Telegram", href: "/ajustes/cuentas/telegram", soon: true },
] as const;

/**
 * Cupo de inboxes de WhatsApp por plan.
 *
 * El plan Inicial permite dos. El resto queda en dos hasta que se cierre
 * la tabla comercial: inventar un numero mas alto no ayuda.
 */
export function whatsappAccountLimit(plan: SubscriptionPlan): number {
  if (plan === "BUSINESS") return 5;
  return 2;
}

/** Alias del tipo de dominio: el mismo valor filtra la bandeja y pinta el badge. */
export type InboxCanal = MessageChannel;

export const CHANNEL_LOGO: Record<InboxCanal, string> = {
  whatsapp: "/logos/channels/whatsapp.svg",
  instagram: "/logos/channels/instagram.svg",
  gmail: "/logos/channels/gmail.svg",
  telegram: "/logos/channels/telegram.svg",
  facebook: "/logos/channels/facebook.svg",
  messenger: "/logos/channels/messenger.svg",
  prueba: "/logos/channels/prueba.svg",
};

export const INBOX_CANALES: { value: InboxCanal; label: string }[] = [
  { value: "whatsapp", label: "WhatsApp" },
  { value: "instagram", label: "Instagram" },
  { value: "gmail", label: "Correo" },
  { value: "telegram", label: "Telegram" },
  { value: "facebook", label: "Facebook" },
  { value: "messenger", label: "Facebook" },
  { value: "prueba", label: "Prueba" },
];

/**
 * Filtros de canal en la bandeja. El correo no esta: es un complemento. El
 * chat de prueba tampoco: tiene su propia entrada en el menu ("Pruebas").
 */
export const INBOX_FILTROS: { value: InboxCanal; label: string }[] = [
  { value: "whatsapp", label: "WhatsApp" },
  { value: "instagram", label: "Instagram" },
  { value: "facebook", label: "Facebook" },
  { value: "telegram", label: "Telegram" },
];

export function canalLogo(canal: InboxCanal): string {
  if (canal === "messenger" || canal === "facebook") return CHANNEL_LOGO.facebook;
  return CHANNEL_LOGO[canal];
}

/** Facebook y Messenger se filtran juntos: se conectan con el mismo dialogo. */
export function mismoCanal(a: InboxCanal, b: InboxCanal): boolean {
  const grupo = (c: InboxCanal) => (c === "facebook" || c === "messenger" ? "facebook" : c);
  return grupo(a) === grupo(b);
}

/**
 * Canal de un hilo.
 *
 * Hoy el backend no manda el canal en cada conversacion: todo lo que llega
 * es WhatsApp. Cuando lo mande, se lee de ahi y el badge / filtro siguen.
 */
export function conversationCanal(conversation?: {
  channel?: MessageChannel | null;
  contactRef?: string | null;
}): InboxCanal {
  if (conversation?.channel) return conversation.channel;
  // Los hilos viejos de correo a veces llegaron sin channel. El contacto
  // en correo es una direccion; en WhatsApp es un telefono.
  if (conversation?.contactRef?.includes("@")) return "gmail";
  return "whatsapp";
}
