"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { BackendError, connectOwnInbox, switchProvider } from "@/lib/api";
import { providerOf } from "@/lib/channels";
import type { ChannelChoice } from "@/types";

export interface IntegrationState {
  error?: string;
  fieldErrors?: Record<string, string>;
  doneAt?: number;
}

const E164_RE = /^\+[1-9]\d{7,14}$/;

const CHOICES: ChannelChoice[] = ["WHATSAPP_API", "WHATSAPP_COEXISTENCE", "OWN_PROVIDER"];

function asChoice(value: string): ChannelChoice {
  return CHOICES.includes(value as ChannelChoice) ? (value as ChannelChoice) : "WHATSAPP_API";
}

function channelModeOf(choice: ChannelChoice) {
  if (choice === "WHATSAPP_COEXISTENCE") return "COEXISTENCE" as const;
  if (choice === "WHATSAPP_API") return "API" as const;
  return null;
}

/**
 * @param mode "connect" reintenta con el proveedor actual; "switch" cambia de
 *             proveedor o de modo (API / coexistence). Cambiar solo el modo
 *             no desconecta la bandeja.
 */
export async function saveIntegrationAction(
  mode: "connect" | "switch",
  _prev: IntegrationState,
  formData: FormData,
): Promise<IntegrationState> {
  const choice = asChoice(String(formData.get("choice") ?? "WHATSAPP_API"));
  const provider = providerOf(choice);
  const apiKey = String(formData.get("apiKey") ?? "").trim();
  const senderPhone = String(formData.get("senderPhone") ?? "").trim();

  const fieldErrors: Record<string, string> = {};
  if (choice === "OWN_PROVIDER") {
    if (!apiKey) fieldErrors.apiKey = "YCloud necesita tu API key";
    if (!E164_RE.test(senderPhone))
      fieldErrors.senderPhone = "Formato E.164, por ejemplo +573001112233";
  }
  if (Object.keys(fieldErrors).length > 0) return { fieldErrors };

  const credentials = {
    provider,
    choice,
    channelMode: channelModeOf(choice),
    apiKey: choice === "OWN_PROVIDER" ? apiKey : undefined,
    senderPhone: choice === "OWN_PROVIDER" ? senderPhone : undefined,
  };

  try {
    if (mode === "switch") await switchProvider(credentials);
    else await connectOwnInbox(credentials);
  } catch (e) {
    if (e instanceof BackendError) {
      if (e.status === 502) {
        return {
          error:
            choice === "OWN_PROVIDER"
              ? "YCloud rechazo la conexion. Revisa la API key y el numero, y vuelve a intentar."
              : "La bandeja no respondio. Tu integracion quedo pendiente; puedes reintentar.",
        };
      }
      return { error: e.message };
    }
    return { error: "Error inesperado. Intenta de nuevo." };
  }

  revalidatePath("/ajustes/cuentas/whatsapp");
  revalidatePath("/integracion");

  // Con Meta la eleccion no conecta nada: deja el negocio apuntando a Meta y
  // en PENDING. Quedarse aqui diciendo "listo" seria mentir, y ademas en esta
  // pantalla no esta el boton que si conecta. Se lleva a donde esta.
  if (choice !== "OWN_PROVIDER") redirect("/ajustes/cuentas/whatsapp");

  return { doneAt: Date.now() };
}
