import type { InboxChannel } from "@/types";

import { CHANNEL_LOGO } from "@/lib/cuentas";

export type EstadoDeCanal = "conectado" | "reconectar" | "sin-conectar";

export const ESTADO_LABEL: Record<EstadoDeCanal, string> = {
  conectado: "Conectado",
  reconectar: "Hay que reconectarlo",
  "sin-conectar": "Sin conectar",
};

/** Abre de una vez la ventana para conectar el numero, sin pasar por "Crear canal". */
export const CONECTAR_WHATSAPP = "/ajustes/cuentas/whatsapp?conectar=1";

/** Los tres canales de mensajes, siempre a la vista aunque falten por conectar. */
export const CANALES_DE_MENSAJES = [
  {
    slug: "whatsapp",
    nombre: "WhatsApp",
    proveedores: ["META", "YCLOUD"],
    logo: CHANNEL_LOGO.whatsapp,
    href: "/ajustes/cuentas/whatsapp",
    conectar: CONECTAR_WHATSAPP,
  },
  {
    slug: "instagram",
    nombre: "Instagram",
    proveedores: ["INSTAGRAM"],
    logo: CHANNEL_LOGO.instagram,
    href: "/ajustes/cuentas/instagram",
    conectar: "/ajustes/cuentas/instagram",
  },
  {
    slug: "messenger",
    nombre: "Messenger",
    proveedores: ["FACEBOOK"],
    logo: CHANNEL_LOGO.messenger,
    href: "/ajustes/cuentas/facebook",
    conectar: "/ajustes/cuentas/facebook",
  },
] as const;

type Canal = Pick<InboxChannel, "provider" | "tokenVencido">;

/**
 * Si al negocio le falta WhatsApp.
 *
 * null es "no se pudo leer", y eso no es lo mismo que no tener: con el servidor
 * caido no se le pide conectar WhatsApp a quien ya lo tiene.
 */
export function faltaWhatsapp(canales: readonly Canal[] | null | undefined): boolean {
  if (!canales) return false;
  return !canales.some((c) => c.provider === "META" || c.provider === "YCLOUD");
}

/** El estado de un tipo de canal. Con varias cuentas, una vencida ya pide atencion. */
export function estadoDelCanal(canales: readonly Canal[], proveedores: readonly string[]): EstadoDeCanal {
  const suyos = canales.filter((c) => proveedores.includes(c.provider));
  if (suyos.length === 0) return "sin-conectar";
  return suyos.some((c) => c.tokenVencido) ? "reconectar" : "conectado";
}
