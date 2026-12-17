"use server";

import { revalidatePath } from "next/cache";

import { BackendError, listPlatformBusinesses, savePlatformCampaignSettings } from "@/lib/api";
import type { PlatformCampaignBusiness, PlatformCampaignSettings, PlatformCampaignSettingsInput } from "@/types";

/**
 * La configuracion de las campanas de plantillas de la plataforma, desde
 * /superadmin/campanas. No son las campanas de un negocio
 * (lib/actions/campanas-de-plantillas) ni las campanas por anuncio
 * (lib/actions/campanas).
 *
 * <b>Ninguna accion comprueba permisos aqui</b>, igual que `superadmins.ts`: el
 * backend responde 403 a quien no sea un superadministrador activo (y desde una
 * sesion de soporte), y esa es la reja de verdad. Lo que si se hace es no fiarse
 * de los argumentos: una accion de servidor se puede llamar desde fuera con lo
 * que se quiera.
 */

const RUTA = "/superadmin/campanas";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DIAS = new Set(["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"]);
const HORA = /^\d{2}:\d{2}$/;

export type ResultadoDePlataforma<T> =
  | { ok: true; valor: T }
  | { ok: false; mensaje: string; conflicto?: boolean };

function fallo(e: unknown, porDefecto: string): { ok: false; mensaje: string; conflicto?: boolean } {
  if (!(e instanceof BackendError)) return { ok: false, mensaje: porDefecto };
  if (e.status === 401) return { ok: false, mensaje: "Tu sesion ya no es valida. Vuelve a entrar." };
  if (e.code === "campaign_settings_changed") return { ok: false, mensaje: e.message, conflicto: true };
  return { ok: false, mensaje: e.message };
}

/** Lo que llega tiene la forma que espera el backend; el contenido lo valida el. */
function forma(input: PlatformCampaignSettingsInput): string | null {
  if (!input || typeof input !== "object") return "Faltan los datos.";
  if (!Number.isInteger(input.version) || input.version < 1) return "Falta la version que se leyo.";
  if (typeof input.sendingEnabled !== "boolean") return "Falta si los envios quedan encendidos.";
  if (input.scope !== "ALL" && input.scope !== "SELECTED") return "El alcance no es valido.";
  if (!Array.isArray(input.businessIds) || !input.businessIds.every((id) => typeof id === "string" && UUID.test(id))) {
    return "La lista de negocios no es valida.";
  }
  const dias = input.limit?.days;
  if (
    !Array.isArray(dias) ||
    !dias.every((d) => d && DIAS.has(d.day) && HORA.test(String(d.from)) && HORA.test(String(d.to)))
  ) {
    return "El horario limite no es valido.";
  }
  return null;
}

export async function guardarCampanasDeLaPlataformaAction(
  input: PlatformCampaignSettingsInput,
): Promise<ResultadoDePlataforma<PlatformCampaignSettings>> {
  const problema = forma(input);
  if (problema) return { ok: false, mensaje: problema };
  try {
    const valor = await savePlatformCampaignSettings({
      version: input.version,
      sendingEnabled: input.sendingEnabled,
      scope: input.scope,
      businessIds: input.scope === "ALL" ? [] : input.businessIds,
      limit: { days: input.limit.days.map((d) => ({ day: d.day, from: d.from, to: d.to })) },
    });
    revalidatePath(RUTA);
    return { ok: true, valor };
  } catch (e) {
    return fallo(e, "No se pudo guardar la configuracion. Intentalo de nuevo.");
  }
}

/**
 * Negocios para habilitar, por nombre: lo mismo que el buscador de /negocios,
 * en una pagina corta. Menos de dos letras no busca.
 */
export async function buscarNegociosParaCampanasAction(
  consulta: string,
): Promise<ResultadoDePlataforma<PlatformCampaignBusiness[]>> {
  const q = String(consulta ?? "").trim().slice(0, 100);
  if (q.length < 2) return { ok: true, valor: [] };
  try {
    const pagina = await listPlatformBusinesses({ q, size: 10 });
    return {
      ok: true,
      valor: pagina.items.map((n) => ({
        id: n.id,
        name: n.name,
        status: n.status,
        campaigns: { scheduled: 0, running: 0, paused: 0 },
      })),
    };
  } catch (e) {
    return fallo(e, "No se pudo buscar negocios.");
  }
}
