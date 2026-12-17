"use server";

import { revalidatePath } from "next/cache";

import {
  addKnowledgeNote,
  BackendError,
  deleteKnowledge,
  searchKnowledge,
  setDocumentAgent,
  setDocumentQuotable,
  setDocumentPaymentInstrument,
  setDocumentSendable,
  uploadKnowledgeFile,
} from "@/lib/api";
import type { KnowledgeSearchResult, PaymentInstrument } from "@/types";

const RUTA = "/conocimiento";

export interface KnowledgeFormState {
  error?: string;
  fieldErrors?: Record<string, string>;
  values?: Record<string, string>;
  savedAt?: number;
}

export async function uploadDocumentAction(
  businessId: string,
  _prev: KnowledgeFormState,
  formData: FormData,
): Promise<KnowledgeFormState> {
  const file = formData.get("file");
  const title = String(formData.get("title") ?? "").trim();

  if (!(file instanceof File) || file.size === 0) {
    return { fieldErrors: { file: "Elige un archivo" } };
  }

  try {
    await uploadDocument(businessId, file, title || file.name);
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo subir el documento." };
  }

  revalidatePath(RUTA);
  return { savedAt: Date.now() };
}

/** Separado para que el mensaje de error del backend llegue tal cual. */
async function uploadDocument(businessId: string, file: File, title: string) {
  return uploadKnowledgeFile(businessId, file, title);
}

export async function addNoteAction(
  businessId: string,
  _prev: KnowledgeFormState,
  formData: FormData,
): Promise<KnowledgeFormState> {
  const values = {
    title: String(formData.get("title") ?? "").trim(),
    text: String(formData.get("text") ?? "").trim(),
  };

  const fieldErrors: Record<string, string> = {};
  if (!values.title) fieldErrors.title = "Ponle un titulo";
  if (values.text.length < 20) {
    fieldErrors.text = "Escribe algo mas: con menos de 20 caracteres no hay nada que buscar";
  }

  if (Object.keys(fieldErrors).length > 0) return { fieldErrors, values };

  try {
    await addKnowledgeNote(businessId, values.title, values.text);
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message, values };
    return { error: "No se pudo guardar la nota.", values };
  }

  revalidatePath(RUTA);
  return { savedAt: Date.now() };
}

export async function deleteKnowledgeAction(businessId: string, documentId: string) {
  await deleteKnowledge(businessId, documentId);
  revalidatePath(RUTA);
}

/**
 * Busca en el conocimiento sin pasar por el agente.
 *
 * Sirve para responder a "por que mi agente no sabe esto": si la busqueda ya
 * no encuentra el dato, el problema esta en el documento, no en el prompt.
 */
export async function searchKnowledgeAction(
  businessId: string,
  query: string,
): Promise<{ results?: KnowledgeSearchResult[]; error?: string }> {
  if (!query.trim()) return { results: [] };
  try {
    return { results: await searchKnowledge(businessId, query, 6) };
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo buscar." };
  }
}

/**
 * Marca o desmarca un documento como enviable al cliente.
 *
 * La descripcion es para el MODELO, no para el negocio: es lo que lee el
 * agente para decidir si es lo que el cliente pide. Sin ella, un archivo
 * llamado "doc_v2.pdf" es indistinguible de cualquier otro.
 */
export async function setSendableAction(
  businessId: string,
  documentId: string,
  sendable: boolean,
  description?: string,
) {
  try {
    await setDocumentSendable(businessId, documentId, sendable, description);
  } catch (e) {
    return {
      ok: false as const,
      message: e instanceof BackendError ? e.message : "No se pudo cambiar.",
    };
  }
  revalidatePath("/conocimiento");
  return { ok: true as const };
}

export async function setQuotableAction(
  businessId: string,
  documentId: string,
  quotable: boolean,
) {
  try {
    await setDocumentQuotable(businessId, documentId, quotable);
  } catch (e) {
    return {
      ok: false as const,
      message: e instanceof BackendError ? e.message : "No se pudo cambiar.",
    };
  }
  revalidatePath("/conocimiento");
  return { ok: true as const };
}

export async function setPaymentInstrumentAction(
  businessId: string,
  documentId: string,
  paymentInstrument: PaymentInstrument,
) {
  try {
    await setDocumentPaymentInstrument(businessId, documentId, paymentInstrument);
  } catch (e) {
    return {
      ok: false as const,
      message: e instanceof BackendError ? e.message : "No se pudo cambiar.",
    };
  }
  revalidatePath("/conocimiento");
  return { ok: true as const };
}

export async function setAgentAction(
  businessId: string,
  documentId: string,
  agentId: string | null,
) {
  try {
    await setDocumentAgent(businessId, documentId, agentId);
  } catch (e) {
    return {
      ok: false as const,
      message: e instanceof BackendError ? e.message : "No se pudo cambiar.",
    };
  }
  revalidatePath("/conocimiento");
  return { ok: true as const };
}
