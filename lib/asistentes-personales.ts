import "server-only";

import { alBackend } from "@/lib/al-backend";
import { BackendError, request } from "@/lib/api";
import { getSession } from "@/lib/session";
import { esUuid } from "@/lib/estado-asistente-personal";

export type AudioDelPlan = { enabled: boolean; revision: number };
export type CapacidadPersonal = { capacity: string; implemented: boolean; planAllowed: boolean;
  configured: boolean; effective: boolean; reason: string };
export type CapacidadesPersonales = { revision: number; capabilities: CapacidadPersonal[];
  allowedResponseModes: Preferencias["responseMode"][];
  audioSetting: "UNSET" | "DEFAULT" | "ADMIN_ENABLED" | "ADMIN_DISABLED" };

export const audioDelPlan = (planId: string) =>
  request<AudioDelPlan>("/api/platform/plans/" + encodeURIComponent(planId) + "/personal-capabilities");

export const cambiarAudioDelPlan = (planId: string, revision: number, enabled: boolean) =>
  request<AudioDelPlan>("/api/platform/plans/" + encodeURIComponent(planId) + "/personal-capabilities/audio", {
    method: "PUT", body: JSON.stringify({revision, enabled}),
  });

export type EstadoPersonal = "ACTIVE" | "SUSPENDED" | "REVOKED";
export type Perfil = { id: string; ownerId: string; status: EstadoPersonal; revision: number; createdAt: string; updatedAt: string };
export type Vinculo = { channelId: string; phone: string; status: EstadoPersonal };
export type Detalle = { assistant: Perfil; binding: Vinculo | null };
export type Mio = { profile: Detalle | null; line: { provider: string; phone: string | null } | null };
export type Herramientas = { revision: number; available: string[]; selected: string[] };
export type Preferencias = {
  name: string;
  personality: string | null;
  instructions: string | null;
  tone: string | null;
  interactionPreferences: string | null;
  responseMode: "TEXT" | "AUDIO" | "AUTO";
};
export type Cursor = { beforeAt: string; beforeId: string };
export type Pagina<T> = { items: T[]; next: Cursor | null };
export type ConversacionPersonal = { id: string; createdAt: string };
export type MensajePersonal = { id: string; role: "USER" | "ASSISTANT"; content: string; transcript: string | null; mediaType: string | null; createdAt: string };
export type Confirmacion = { id: string; tool: string; exactContent: string; createdAt: string; expiresAt: string };
export type Ejecucion = { id: string; status: string; deliveryStatus: string | null; receivedAt: string; finishedAt: string | null };

const negocio = (id: string) => "/api/businesses/" + encodeURIComponent(id) + "/personal-assistants";
const plataforma = (id: string) => "/api/platform/businesses/" + encodeURIComponent(id) + "/personal-assistants";
const perfil = (business: string, id: string) => negocio(business) + "/" + encodeURIComponent(id);

export const listarPersonales = (business: string) => request<Perfil[]>(negocio(business));
export const detallePersonal = (business: string, id: string) => request<Detalle>(perfil(business, id));
export const miAsistente = (business: string) => request<Mio>(negocio(business) + "/mine");
export const preferenciasPersonales = (business: string, id: string) => request<Preferencias>(perfil(business, id) + "/preferences");
export const capacidadesPersonales = (business: string, id: string) =>
  request<CapacidadesPersonales>(perfil(business, id) + "/capabilities");
export const herramientasPersonales = (business: string, id: string) => request<Herramientas>(perfil(business, id) + "/tools");
export const disponibilidadPersonal = (business: string) => request<{enabled: boolean}>(plataforma(business));
export const operacionesPersonales = (business: string) => request<Perfil[]>(plataforma(business) + "/operations");

export function paginaPersonal<T>(business: string, id: string, ruta: string, cursor?: Cursor) {
  const params = new URLSearchParams({ limit: "20", ...cursor });
  return request<Pagina<T>>(perfil(business, id) + "/" + ruta + "?" + params);
}

export function escribirPersonal<T>(business: string, id: string | null, ruta: string, body: unknown) {
  return request<T>(id ? perfil(business, id) + ruta : negocio(business), {
    method: id ? "PUT" : "POST",
    body: JSON.stringify(body),
  });
}

export const cambiarDisponibilidadPersonal = (business: string, enabled: boolean) =>
  request<{ enabled: boolean }>(plataforma(business), { method: "PUT", body: JSON.stringify({ enabled }) });

export async function sesionPersonal() {
  const session = await getSession();
  if (!session || session.support) throw new BackendError(403, "personal_access", "Acceso restringido");
  return session;
}

export async function audioPersonal(assistant: string, conversation: string, message: string) {
  const session = await sesionPersonal();
  const business = session.user.businessId;
  if (!business || ![assistant, conversation, message].every(esUuid)) {
    throw new BackendError(404, "personal_media", "Audio no disponible");
  }
  const url = perfil(business, assistant) + "/conversations/" + conversation + "/messages/" + message + "/media";
  const base = process.env.BACKEND_URL ?? "http://localhost:8080";
  return alBackend(base + url, {
    headers: { Authorization: "Bearer " + session.token },
    cache: "no-store",
    redirect: "error",
  });
}
