"use server";

import { revalidatePath } from "next/cache";

import {
  answerPendingComments,
  BackendError,
  linkPostProduct,
  getSocialDiagnostico,
  importSocialComments,
  markCommentReviewed,
  privateReplyToComment,
  replyToComment,
  savePostKeyword,
  setExcludedHashtags,
  setPostAgent,
  setRespuestasDeLaRed,
  setDmDesdeComentarios,
  sugerirRespuestaComentario,
} from "@/lib/api";
import type {
  ExcludedHashtags,
  PostAgent,
  RespuestasDeLaRed,
  RespuestaEnBloque,
  SocialDiagnostico,
  SocialImport,
} from "@/types";

export interface AgenteDeLaPublicacionState {
  /** Lo que quedo guardado, tal como lo devuelve el servidor. */
  agente?: PostAgent;
  error?: string;
}

/**
 * Enciende o apaga el agente en una publicacion.
 *
 * Se revalida la publicacion y tambien la lista: la lista pinta "Agente
 * desactivado" en la tarjeta.
 */
export async function cambiarAgenteDeLaPublicacionAction(
  businessId: string,
  postRef: string,
  enabled: boolean,
): Promise<AgenteDeLaPublicacionState> {
  try {
    const agente = await setPostAgent(businessId, postRef, enabled);
    revalidatePath(`/publicaciones/${encodeURIComponent(postRef)}`);
    revalidatePath("/publicaciones");
    return { agente };
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo guardar. Intenta de nuevo." };
  }
}

export interface RespuestasDeLaRedState {
  /** Lo que quedo guardado, tal como lo devuelve el servidor. */
  red?: RespuestasDeLaRed;
  error?: string;
}

/**
 * Activa o desactiva las respuestas automaticas a comentarios de una red.
 *
 * Se revalida la lista y, con "layout", el detalle de cada publicacion: el
 * agente de una publicacion de esa red dice que la red esta desactivada.
 */
export async function cambiarRespuestasDeLaRedAction(
  businessId: string,
  red: "INSTAGRAM" | "FACEBOOK",
  enabled: boolean,
): Promise<RespuestasDeLaRedState> {
  try {
    const guardada = await setRespuestasDeLaRed(businessId, red, enabled);
    revalidatePath("/publicaciones", "layout");
    return { red: guardada };
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo guardar. Revisa la conexion e intenta de nuevo." };
  }
}

export interface HashtagsDeExclusionState {
  /** Como quedaron, tal como los devuelve el servidor. */
  hashtags?: ExcludedHashtags;
  error?: string;
}

/**
 * Guarda los hashtags de exclusion del negocio (sustituye la lista).
 *
 * Se revalida la lista y, con "layout", el detalle de cada una: una publicacion con
 * uno de los nuevos pasa a "Excluida por #..." en la tarjeta y en su detalle.
 */
export async function guardarHashtagsDeExclusionAction(
  businessId: string,
  hashtags: string[],
): Promise<HashtagsDeExclusionState> {
  try {
    const guardados = await setExcludedHashtags(businessId, hashtags);
    revalidatePath("/publicaciones", "layout");
    return { hashtags: guardados };
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudieron guardar los hashtags. Intenta de nuevo." };
  }
}

export interface PendientesState {
  error?: string;
  resultado?: RespuestaEnBloque;
}

/**
 * Contesta de una los comentarios que quedaron sin respuesta.
 *
 * Para cuando se enciende la automatizacion con la bandeja ya llena, o despues
 * de un rato con el webhook caido. No tiene reglas propias: cada comentario
 * pasa por el mismo camino que uno recien llegado.
 *
 * @param postRef solo esa publicacion. Sin el, todas las del negocio.
 */
export async function responderPendientesAction(
  businessId: string,
  postRef: string | null,
  _prev: PendientesState,
): Promise<PendientesState> {
  let resultado: RespuestaEnBloque;
  try {
    resultado = await answerPendingComments(businessId, postRef ?? undefined);
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudieron contestar. Intenta de nuevo." };
  }

  if (postRef) {
    revalidatePath(`/publicaciones/${encodeURIComponent(postRef)}`);
  }
  revalidatePath("/publicaciones");
  return { resultado };
}

export interface RespuestaState {
  error?: string;
  publicadoAt?: number;
  /**
   * El backend no mando nada porque hay algo anterior que no se sabe si salio
   * (o esa persona ya tiene un DM). Es el motivo, para ensenarlo y pedir que se
   * confirme a proposito.
   */
  porConfirmar?: string;
}

/** Lo que dice el formulario: solo "on" si la persona marco que ya lo reviso. */
function confirmado(formData: FormData) {
  return formData.get("confirmado") === "on";
}

/**
 * Los fallos que no son un "intenta de nuevo". Pedir confirmacion no es un
 * error; un envio incierto si lo es, pero reintentar a ciegas es justo lo que
 * hay que evitar, y el estado del comentario cambio (hay que repintarlo).
 */
function fallo(e: unknown, generico: string): RespuestaState & { cambio?: boolean } {
  if (e instanceof BackendError) {
    if (e.code === "send_needs_confirmation") return { porConfirmar: e.message };
    if (e.code === "send_uncertain") return { error: e.message, cambio: true };
    return { error: e.message };
  }
  return { error: generico };
}

/**
 * Publica una respuesta a un comentario.
 *
 * Va como accion de servidor y no como fetch del navegador por lo mismo que
 * el resto: la sesion vive en una cookie httpOnly y el navegador nunca habla
 * con el backend.
 */
export async function responderComentarioAction(
  businessId: string,
  postRef: string,
  commentId: string,
  _prev: RespuestaState,
  formData: FormData,
): Promise<RespuestaState> {
  const text = String(formData.get("text") ?? "").trim();
  if (text === "") return { error: "Escribe la respuesta." };

  try {
    await replyToComment(businessId, commentId, text, confirmado(formData));
  } catch (e) {
    const { cambio, ...estado } = fallo(e, "No se pudo publicar. Intenta de nuevo.");
    if (cambio) revalidatePath(`/publicaciones/${encodeURIComponent(postRef)}`);
    return estado;
  }

  // Las dos: el hilo cambia y el contador de pendientes de la lista tambien.
  revalidatePath(`/publicaciones/${encodeURIComponent(postRef)}`);
  revalidatePath("/publicaciones");
  return { publicadoAt: Date.now() };
}

/**
 * Le escribe por privado a quien comento.
 *
 * Se revalida lo mismo que al responder en publico aunque el comentario NO
 * quede contestado: lo que cambia en pantalla es que el boton desaparece y en
 * su lugar se ve lo que ya se escribio. Sin revalidar, el asesor lo pulsaria
 * otra vez y se comeria el rechazo de Meta.
 */
export async function escribirAlInternoAction(
  businessId: string,
  postRef: string,
  commentId: string,
  _prev: RespuestaState,
  formData: FormData,
): Promise<RespuestaState> {
  const text = String(formData.get("text") ?? "").trim();
  if (text === "") return { error: "Escribe el mensaje." };

  try {
    await privateReplyToComment(businessId, commentId, text, confirmado(formData));
  } catch (e) {
    const { cambio, ...estado } = fallo(e, "No se pudo enviar el mensaje. Intenta de nuevo.");
    if (cambio) revalidatePath(`/publicaciones/${encodeURIComponent(postRef)}`);
    return estado;
  }

  revalidatePath(`/publicaciones/${encodeURIComponent(postRef)}`);
  revalidatePath("/publicaciones");
  // Tambien la bandeja: el chat que se acaba de abrir aparece ahi.
  revalidatePath("/inbox");
  return { publicadoAt: Date.now() };
}

/**
 * Una persona miro en Instagram lo que quedo sin confirmar. No manda nada: solo
 * lo saca de "Por revisar". Lo incierto sigue contando como posible envio.
 */
export async function marcarRevisadoAction(
  businessId: string,
  postRef: string,
  commentId: string,
): Promise<{ error?: string }> {
  try {
    await markCommentReviewed(businessId, commentId);
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo marcar como revisado. Intenta de nuevo." };
  }
  revalidatePath(`/publicaciones/${encodeURIComponent(postRef)}`);
  revalidatePath("/publicaciones");
  return {};
}

export interface KeywordState {
  error?: string;
  savedAt?: number;
  keyword?: string | null;
  efectiva?: string;
}

/**
 * La palabra clave de campana de una publicacion.
 *
 * Vacia = quitarla. Se revalida el hilo porque es donde se ve, y no la lista:
 * la lista no la pinta.
 */
export async function guardarKeywordAction(
  businessId: string,
  postRef: string,
  _prev: KeywordState,
  formData: FormData,
): Promise<KeywordState> {
  const keyword = String(formData.get("keyword") ?? "").trim();

  try {
    const r = await savePostKeyword(businessId, postRef, keyword);
    revalidatePath(`/publicaciones/${encodeURIComponent(postRef)}`);
    return { savedAt: Date.now(), keyword: r.keyword, efectiva: r.efectiva };
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo guardar la palabra clave. Intenta de nuevo." };
  }
}

export interface ImportacionState {
  resultado?: SocialImport;
  error?: string;
}

/** Trae de Meta lo que ya existia antes de conectar la pagina. */
export async function importarComentariosAction(
  businessId: string,
  previo: ImportacionState,
): Promise<ImportacionState> {
  try {
    const resultado = await importSocialComments(businessId);
    // "layout" y no la ruta sola: el boton tambien esta en el hilo vacio de
    // una publicacion, y sin esto esa pagina no se repinta con lo que trajo.
    revalidatePath("/publicaciones", "layout");
    return { resultado };
  } catch (e) {
    // Se conserva el parte anterior junto al error: si la primera vez trajo
    // ochenta comentarios y la segunda falla, borrar ese numero de la pantalla
    // haria pensar que se perdio lo que ya esta guardado.
    const error =
      e instanceof BackendError ? e.message : "No se pudo traer de Meta. Intenta de nuevo.";
    return { resultado: previo.resultado, error };
  }
}

export interface DiagnosticoState {
  canales?: SocialDiagnostico[];
  error?: string;
}

/**
 * Le pregunta a Meta que nos deja hacer.
 *
 * Es la respuesta a "no trae imagenes ni nombres": puede que la publicacion no
 * los tenga, o puede que Meta no nos los de por permisos. Desde dentro se ven
 * igual, y sin esto lo unico que queda es adivinar.
 */
export async function diagnosticarAction(
  businessId: string,
  previo: DiagnosticoState,
): Promise<DiagnosticoState> {
  try {
    return { canales: await getSocialDiagnostico(businessId) };
  } catch (e) {
    const error =
      e instanceof BackendError ? e.message : "No se pudo consultar a Meta.";
    return { canales: previo.canales, error };
  }
}

/**
 * Dice de que producto habla la publicacion.
 *
 * Vacio la desvincula, y entonces la respuesta automatica vuelve a adivinarlo
 * por el enlace del texto o por el titulo, que acierta casi siempre pero no
 * siempre.
 */
export async function vincularProductoAction(
  businessId: string,
  postRef: string,
  productId: string | null,
): Promise<{ error?: string }> {
  try {
    await linkPostProduct(businessId, postRef, productId);
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo guardar. Intenta de nuevo." };
  }

  revalidatePath(`/publicaciones/${encodeURIComponent(postRef)}`);
  return {};
}

export interface SugerenciaState {
  error?: string;
  texto?: string;
  /** Cambia en cada intento, para que la caja sepa que hay algo nuevo. */
  en?: number;
}

/**
 * Le pide a la IA la respuesta a un comentario, sin mandarla.
 *
 * Es el paso intermedio mientras se le coge confianza al bot: escribe lo
 * mismo que escribiria sola -misma instruccion, mismo agente- pero lo deja en
 * la caja para que una persona lo lea, lo corrija o lo tire.
 */
export async function sugerirComentarioAction(
  businessId: string,
  commentId: string,
  privado: boolean,
): Promise<SugerenciaState> {
  try {
    const r = await sugerirRespuestaComentario(businessId, commentId);
    const texto = privado ? r.privado : r.publica;
    if (!texto) {
      return {
        error:
          "La IA no pudo escribir esta. Escribela tu, o revisa la instruccion en Respuesta automatica.",
        en: Date.now(),
      };
    }
    return { texto, en: Date.now() };
  } catch (e) {
    return {
      error: e instanceof BackendError ? e.message : "No se pudo pedir la respuesta.",
      en: Date.now(),
    };
  }
}

/**
 * Enciende o apaga el mensaje privado automatico que sale de un comentario en
 * una red. No toca la respuesta publica, ni el agente de mensajes privados, ni
 * lo que se manda a mano.
 */
export async function cambiarDmDesdeComentariosAction(
  businessId: string,
  red: "INSTAGRAM" | "FACEBOOK",
  enabled: boolean,
): Promise<RespuestasDeLaRedState> {
  try {
    const guardada = await setDmDesdeComentarios(businessId, red, enabled);
    revalidatePath("/publicaciones", "layout");
    return { red: guardada };
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo guardar. Revisa la conexion e intenta de nuevo." };
  }
}
