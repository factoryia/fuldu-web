"use server";

import { revalidatePath } from "next/cache";

import {
  BackendError,
  createSiteMessage,
  createSiteProject,
  uploadSiteVersion,
  createSiteProjectFromFiles,
  deleteSiteProject,
  getSiteUsage,
  getSitePublication,
  publishSiteProject,
  addSiteDomain,
  verifySiteDomain,
  deleteSiteDomain,
} from "@/lib/api";
import { mensajeDeError, validarPrompt } from "@/lib/sitios";
import type { SiteDomain, SiteMessage, SitePublication, SitePublishState, SiteUsage } from "@/types";

const RUTA = "/admin/sitios";

export type SitioResult<T = object> = ({ ok: true } & T) | { ok: false; message: string };

function fallo(e: unknown, porDefecto: string): { ok: false; message: string } {
  if (e instanceof BackendError) return { ok: false, message: mensajeDeError(e.status, e.code, e.message) };
  return { ok: false, message: porDefecto };
}

/** Lo que llega del cliente es texto suelto: se valida otra vez aqui. */
function limpiar(prompt: unknown, model: unknown) {
  const texto = typeof prompt === "string" ? prompt.trim() : "";
  const modelo = typeof model === "string" ? model.trim() : "";
  return { texto, modelo };
}

/**
 * Crea el proyecto con su primer pedido. Gasta un credito.
 *
 * Revalida /admin/sitios: quien llama navega al proyecto nuevo; la lista
 * se refresca al regresar.
 */
export async function createSiteProjectAction(
  businessId: string,
  prompt: string,
  model: string,
): Promise<SitioResult<{ id: string }>> {
  const { texto, modelo } = limpiar(prompt, model);
  const invalido = validarPrompt(texto);
  if (invalido) return { ok: false, message: invalido };
  if (!modelo) return { ok: false, message: "Elige un modelo." };

  try {
    const project = await createSiteProject(businessId, { prompt: texto, model: modelo });
    revalidatePath(RUTA);
    return { ok: true, id: project.id };
  } catch (e) {
    return fallo(e, "No se pudo crear el sitio.");
  }
}

/**
 * Pide un cambio sobre el proyecto, partiendo de la version `baseFragmentId`
 * (la que se esta viendo). Sin ella, el backend parte de la ultima. 409
 * mientras otra version se genera; 400 si la version no es de este sitio.
 */
export async function sendSiteMessageAction(
  businessId: string,
  projectId: string,
  prompt: string,
  model: string,
  baseFragmentId?: string | null,
): Promise<SitioResult<{ message: SiteMessage }>> {
  const { texto, modelo } = limpiar(prompt, model);
  const invalido = validarPrompt(texto);
  if (invalido) return { ok: false, message: invalido };
  if (!modelo) return { ok: false, message: "Elige un modelo." };
  const base = typeof baseFragmentId === "string" && baseFragmentId.trim() ? baseFragmentId.trim() : undefined;

  try {
    const message = await createSiteMessage(businessId, projectId, {
      prompt: texto,
      model: modelo,
      ...(base ? { baseFragmentId: base } : {}),
    });
    return { ok: true, message };
  } catch (e) {
    return fallo(e, "No se pudo enviar el pedido.");
  }
}

/**
 * Sube como version nueva un sitio hecho fuera de la IA (los archivos de un
 * .zip que ya leyo el navegador). No gasta credito; el backend valida rutas y
 * tamanos otra vez.
 */
export async function uploadSiteVersionAction(
  businessId: string,
  projectId: string,
  input: { title?: string; files: Record<string, string>; binaryFiles: Record<string, string> },
): Promise<SitioResult<{ message: SiteMessage }>> {
  const files = input?.files && typeof input.files === "object" ? input.files : {};
  const binaryFiles = input?.binaryFiles && typeof input.binaryFiles === "object" ? input.binaryFiles : {};
  if (Object.keys(files).length + Object.keys(binaryFiles).length === 0) {
    return { ok: false, message: "El .zip no trae archivos del sitio." };
  }
  try {
    const message = await uploadSiteVersion(businessId, projectId, {
      title: typeof input.title === "string" ? input.title.slice(0, 200) : undefined,
      files,
      binaryFiles,
    });
    return { ok: true, message };
  } catch (e) {
    return fallo(e, "No se pudo subir la versión.");
  }
}

/** Crea un sitio nuevo desde un .zip ya leido por el navegador. No gasta credito. */
export async function createSiteFromZipAction(
  businessId: string,
  input: { title?: string; files: Record<string, string>; binaryFiles: Record<string, string> },
): Promise<SitioResult<{ id: string }>> {
  const files = input?.files && typeof input.files === "object" ? input.files : {};
  const binaryFiles = input?.binaryFiles && typeof input.binaryFiles === "object" ? input.binaryFiles : {};
  if (Object.keys(files).length + Object.keys(binaryFiles).length === 0) {
    return { ok: false, message: "El .zip no trae archivos del sitio." };
  }
  try {
    const project = await createSiteProjectFromFiles(businessId, {
      title: typeof input.title === "string" ? input.title.slice(0, 120) : undefined,
      files,
      binaryFiles,
    });
    revalidatePath(RUTA);
    return { ok: true, id: project.id };
  } catch (e) {
    return fallo(e, "No se pudo subir el sitio.");
  }
}

/** Los creditos al dia, despues de gastar uno. */
export async function loadSiteUsageAction(businessId: string): Promise<SitioResult<{ usage: SiteUsage }>> {
  try {
    return { ok: true, usage: await getSiteUsage(businessId) };
  } catch (e) {
    return fallo(e, "No se pudieron leer los créditos.");
  }
}

export async function deleteSiteProjectAction(businessId: string, projectId: string): Promise<SitioResult> {
  try {
    await deleteSiteProject(businessId, projectId);
  } catch (e) {
    return fallo(e, "No se pudo borrar el sitio.");
  }
  revalidatePath(RUTA);
  return { ok: true };
}

// ---------- Publicar (fase C) ----------

export async function loadSitePublicationAction(
  businessId: string,
): Promise<SitioResult<{ state: SitePublishState }>> {
  try {
    return { ok: true, state: await getSitePublication(businessId) };
  } catch (e) {
    return fallo(e, "No se pudo leer el estado de la publicación.");
  }
}

/** Encola la publicacion de esa version (o de la ultima). 409 si ya hay una en curso. */
export async function publishSiteAction(
  businessId: string,
  projectId: string,
  versionId?: string,
): Promise<SitioResult<{ publication: SitePublication }>> {
  try {
    return { ok: true, publication: await publishSiteProject(businessId, projectId, versionId) };
  } catch (e) {
    return fallo(e, "No se pudo publicar el sitio.");
  }
}

export async function addSiteDomainAction(
  businessId: string,
  domain: string,
): Promise<SitioResult<{ domain: SiteDomain }>> {
  const limpio = typeof domain === "string" ? domain.trim() : "";
  if (!limpio) return { ok: false, message: "Escribe tu dominio, por ejemplo www.mitienda.com" };
  try {
    return { ok: true, domain: await addSiteDomain(businessId, limpio) };
  } catch (e) {
    return fallo(e, "No se pudo agregar el dominio.");
  }
}

export async function verifySiteDomainAction(
  businessId: string,
  domainId: string,
): Promise<SitioResult<{ domain: SiteDomain }>> {
  try {
    return { ok: true, domain: await verifySiteDomain(businessId, domainId) };
  } catch (e) {
    return fallo(e, "No se pudo verificar el dominio.");
  }
}

export async function removeSiteDomainAction(businessId: string, domainId: string): Promise<SitioResult> {
  try {
    await deleteSiteDomain(businessId, domainId);
    return { ok: true };
  } catch (e) {
    return fallo(e, "No se pudo quitar el dominio.");
  }
}
