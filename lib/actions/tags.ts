"use server";

import { revalidatePath } from "next/cache";

import {
  attachTag,
  BackendError,
  createTag,
  deleteTag,
  detachTag,
  setTagAi,
  setTagCriteria,
  setTagInboxFilter,
  setTagNoArchive,
} from "@/lib/api";
import {
  criterioParaGuardar,
  LARGO_MAXIMO_DEL_CRITERIO,
  largoDelCriterio,
} from "@/lib/criterio-de-etiquetas";

export interface TagState {
  error?: string;
  createdAt?: number;
}

const explicar = (e: unknown, porDefecto: string) =>
  e instanceof BackendError ? e.message : porDefecto;

export async function createTagAction(_prev: TagState, formData: FormData): Promise<TagState> {
  const name = String(formData.get("name") ?? "").trim();
  const color = String(formData.get("color") ?? "").trim();
  // Casilla: marcada llega como "on" y desmarcada no llega. El formulario la
  // marca por defecto, que es como nacian todas antes de poder elegirlo.
  const aiEnabled = formData.get("aiEnabled") !== null;
  const aiCriteria = criterioParaGuardar(String(formData.get("aiCriteria") ?? ""));

  if (!name) return { error: "Ponle un nombre a la etiqueta." };
  if (!/^#[0-9a-fA-F]{6}$/.test(color)) return { error: "Elige un color." };
  if (aiCriteria && largoDelCriterio(aiCriteria) > LARGO_MAXIMO_DEL_CRITERIO) {
    return { error: `El criterio no puede pasar de ${LARGO_MAXIMO_DEL_CRITERIO} caracteres.` };
  }

  try {
    await createTag(name, color, { aiEnabled, aiCriteria });
  } catch (e) {
    return { error: explicar(e, "No se pudo crear la etiqueta.") };
  }

  revalidatePath("/inbox");
  revalidatePath("/seguimiento");
  return { createdAt: Date.now() };
}

export async function deleteTagAction(tagId: string) {
  try {
    await deleteTag(tagId);
  } catch (e) {
    return { ok: false as const, message: explicar(e, "No se pudo borrar la etiqueta.") };
  }

  revalidatePath("/inbox");
  revalidatePath("/seguimiento");
  return { ok: true as const };
}

/**
 * Presta la etiqueta al agente, o se la retira.
 *
 * Revalida tambien /inbox porque el selector de etiquetas de un chat ensena
 * cuales usa el agente: si solo se refrescara Seguimiento, el asesor seguiria
 * viendo ahi lo contrario de lo que acaba de decidir el dueno.
 */
export async function toggleTagAiAction(tagId: string, enabled: boolean) {
  try {
    await setTagAi(tagId, enabled);
  } catch (e) {
    return { ok: false as const, message: explicar(e, "No se pudo cambiar la etiqueta.") };
  }

  revalidatePath("/inbox");
  revalidatePath("/seguimiento");
  return { ok: true as const };
}

/**
 * Escribe, cambia o quita (en blanco) el criterio con el que la IA pone la
 * etiqueta.
 *
 * Solo revalida Seguimiento: la bandeja no pinta el criterio, y los agentes lo
 * leen del servidor en su siguiente turno.
 */
export async function saveTagCriteriaAction(tagId: string, texto: string) {
  const aiCriteria = criterioParaGuardar(texto);
  if (aiCriteria && largoDelCriterio(aiCriteria) > LARGO_MAXIMO_DEL_CRITERIO) {
    return {
      ok: false as const,
      message: `El criterio no puede pasar de ${LARGO_MAXIMO_DEL_CRITERIO} caracteres.`,
    };
  }
  try {
    await setTagCriteria(tagId, aiCriteria);
  } catch (e) {
    return { ok: false as const, message: explicar(e, "No se pudo guardar el criterio.") };
  }

  revalidatePath("/seguimiento");
  return { ok: true as const };
}

/**
 * Pone la etiqueta en la barra de filtros de la bandeja, o la quita.
 *
 * Revalida /inbox porque es justo lo que cambia: la barra de filtros la pinta
 * el layout de la bandeja con lo que le da el servidor. Sin esto, el dueno
 * marcaria la casilla en Seguimiento y el filtro no apareceria hasta el
 * siguiente refresco completo.
 *
 * Quitarla no borra nada: la etiqueta sigue en Seguimiento y en los hilos que
 * la lleven. Quien tuviera la bandeja abierta con ese filtro puesto lo vera
 * caer a "Todos" en cuanto su pantalla se refresque, que es lo mismo que pasa
 * con un numero desconectado.
 */
export async function toggleTagFilterAction(tagId: string, enabled: boolean) {
  try {
    await setTagInboxFilter(tagId, enabled);
  } catch (e) {
    return { ok: false as const, message: explicar(e, "No se pudo cambiar la etiqueta.") };
  }

  revalidatePath("/inbox");
  revalidatePath("/seguimiento");
  return { ok: true as const };
}

/**
 * Hace que la etiqueta impida el archivado automatico de sus chats, o no.
 *
 * Revalida /inbox porque la bandeja usa el dato al archivar a mano: con la
 * casilla recien marcada, archivar un chat con esa etiqueta tiene que pedir
 * confirmacion ya, no despues del siguiente refresco.
 */
export async function toggleTagNoArchiveAction(tagId: string, enabled: boolean) {
  try {
    await setTagNoArchive(tagId, enabled);
  } catch (e) {
    return { ok: false as const, message: explicar(e, "No se pudo cambiar la etiqueta.") };
  }

  revalidatePath("/inbox");
  revalidatePath("/seguimiento");
  return { ok: true as const };
}

/**
 * Pone o quita una etiqueta de una conversacion.
 *
 * Una sola accion para las dos cosas: quien la usa piensa en "marcar" y
 * "desmarcar" la misma casilla, y separarlas obligaria a decidir cual llamar
 * desde el mismo clic.
 */
export async function toggleTagAction(tagId: string, conversationId: string, attach: boolean) {
  try {
    await (attach ? attachTag(tagId, conversationId) : detachTag(tagId, conversationId));
  } catch (e) {
    return { ok: false as const, message: explicar(e, "No se pudo cambiar la etiqueta.") };
  }

  revalidatePath("/inbox");
  revalidatePath(`/inbox/${conversationId}`);
  revalidatePath("/seguimiento");
  return { ok: true as const };
}
