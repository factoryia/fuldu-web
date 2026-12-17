"use server";

import {
  BackendError,
  changeCampaign,
  createCampaign,
  getCampaign,
  getCampaignSettings,
  listCampaignRecipients,
  listCampaignTemplates,
  previewCampaign,
  saveCampaignSettings,
} from "@/lib/api";
import type {
  Campaign,
  CampaignPreview,
  CampaignRecipient,
  CampaignRecipientStatus,
  CampaignRequest,
  CampaignSchedule,
  CampaignSettings,
  CampaignTemplateOption,
} from "@/types";

/**
 * Las acciones de las campanas de plantillas de /plantillas (envios
 * segmentados). No son las campanas por anuncio de /campanas, que viven en
 * lib/actions/campanas.
 *
 * Solo dos escriben algo que sale hacia clientes: confirmar una campana y
 * pausarla, reanudarla o cancelarla. Preparar no escribe nada. El servidor
 * exige MANAGE_TEMPLATES y el negocio de la sesion en todas.
 */

export type Resultado<T> = { ok: true; valor: T } | { ok: false; mensaje: string };

function fallo(e: unknown, porDefecto: string): { ok: false; mensaje: string } {
  return { ok: false, mensaje: e instanceof BackendError ? e.message : porDefecto };
}

export async function ajustesDeCampanasAction(businessId: string): Promise<Resultado<CampaignSettings>> {
  try {
    return { ok: true, valor: await getCampaignSettings(businessId) };
  } catch (e) {
    return fallo(e, "No se pudieron cargar el horario y el ritmo de las campanas.");
  }
}

export async function guardarAjustesDeCampanasAction(
  businessId: string,
  input: { schedule: CampaignSchedule; messagesPerMinute: number; contactGapDays: number },
): Promise<Resultado<CampaignSettings>> {
  try {
    return { ok: true, valor: await saveCampaignSettings(businessId, input) };
  } catch (e) {
    return fallo(e, "No se pudieron guardar los ajustes. Intentalo de nuevo.");
  }
}

export async function plantillasDeCampanaAction(businessId: string): Promise<Resultado<CampaignTemplateOption[]>> {
  try {
    return { ok: true, valor: await listCampaignTemplates(businessId) };
  } catch (e) {
    return fallo(e, "No se pudieron cargar las plantillas desde Meta.");
  }
}

/** No escribe nada: dice que pasaria si se confirma ahora. */
export async function prepararCampanaAction(
  businessId: string,
  input: CampaignRequest,
): Promise<Resultado<CampaignPreview>> {
  try {
    return { ok: true, valor: await previewCampaign(businessId, input) };
  } catch (e) {
    return fallo(e, "No se pudo preparar el envio. Intentalo de nuevo.");
  }
}

/**
 * Confirma la campana. Con la misma llave, el servidor devuelve la que ya
 * existe: un doble clic o un reintento de red no crean otra.
 */
export async function confirmarCampanaAction(
  businessId: string,
  input: CampaignRequest & { idempotencyKey: string },
): Promise<Resultado<{ id: string; created: boolean }>> {
  try {
    return { ok: true, valor: await createCampaign(businessId, input) };
  } catch (e) {
    return fallo(e, "No se pudo confirmar la campana. Intentalo de nuevo: no se enviara dos veces.");
  }
}

export async function campanaAction(businessId: string, id: string): Promise<Resultado<Campaign>> {
  try {
    return { ok: true, valor: await getCampaign(businessId, id) };
  } catch (e) {
    return fallo(e, "No se pudo cargar la campana.");
  }
}

export async function destinatariosDeCampanaAction(
  businessId: string,
  id: string,
  filtro: { status?: CampaignRecipientStatus | null; after?: number | null; limit?: number },
): Promise<Resultado<CampaignRecipient[]>> {
  try {
    return { ok: true, valor: await listCampaignRecipients(businessId, id, filtro) };
  } catch (e) {
    return fallo(e, "No se pudieron cargar los destinatarios.");
  }
}

export async function cambiarCampanaAction(
  businessId: string,
  id: string,
  accion: "pause" | "resume" | "cancel",
): Promise<Resultado<Campaign>> {
  try {
    return { ok: true, valor: await changeCampaign(businessId, id, accion) };
  } catch (e) {
    return fallo(e, "No se pudo cambiar la campana. Intentalo de nuevo.");
  }
}
