"use server";

import { revalidatePath } from "next/cache";

import type { ImportacionDeConversaciones } from "@/types";
import type { InboxEstado } from "@/lib/inbox-nav";
import { redirect } from "next/navigation";

import {
  assignConversation,
  BackendError,
  importSocialConversations,
  suggestReply,
  addNote,
  markConversationRead,
  markConversationsRead,
  releaseConversation,
  renameContact,
  setPriority,
  sendTemplate,
  reopenConversation,
  resolveConversation,
  clearConversation,
  deleteConversation,
  sendDocument,
  sendProducts,
  searchProductsForConversation,
  type ProductoParaEnviar,
  sendReply,
  sendReplyWithMedia,
  composeEmail,
  uploadFile,
  listConversationsPage,
  listMessagesPage,
  listTemplates,
  setConversationAgent,
  summarizeConversation,
} from "@/lib/api";

/**
 * Tope del adjunto.
 *
 * Por debajo del limite del backend (10 MB) a proposito: mejor rechazarlo en
 * el servidor de Next, antes de gastar la subida a S3, que despues.
 */
const MAX_ADJUNTO_BYTES = 8 * 1024 * 1024;

export interface ReplyState {
  error?: string;
  /** Cambia en cada envio correcto: el formulario lo usa para limpiarse. */
  sentAt?: number;
  /**
   * Cambia en cada fallo. La caja vacia lo que escribieron nada mas pulsar
   * enviar -para no hacer esperar a nadie-, asi que cuando el envio no sale
   * hay que devolverselo, y para eso hace falta saber que ha fallado OTRA
   * vez: dos veces el mismo error no cambian `error` y no se notaria.
   */
  falloEn?: number;
}

export async function replyAction(
  conversationId: string,
  _prev: ReplyState,
  formData: FormData,
): Promise<ReplyState> {
  const content = String(formData.get("content") ?? "").trim();
  const esNota = formData.get("mode") === "note";

  // Una nota es solo texto: adjuntarla no tendria a donde ir, porque el archivo
  // se sube para enviarlo y una nota no se envia.
  if (esNota) {
    if (!content) return { error: "Escribe la nota." };
    try {
      await addNote(conversationId, content);
    } catch (e) {
      return {
        error: e instanceof BackendError ? e.message : "No se pudo guardar la nota.",
        falloEn: Date.now(),
      };
    }
    revalidatePath(`/inbox/${conversationId}`);
    revalidatePath("/inbox");
    return { sentAt: Date.now() };
  }

  const archivo = formData.get("media");
  const hayArchivo = archivo instanceof File && archivo.size > 0;

  // Texto O archivo. El backend aplica la misma regla; esto solo evita un
  // viaje de ida y vuelta para decir lo obvio.
  if (!content && !hayArchivo) return { error: "Escribe un mensaje o adjunta un archivo." };

  if (hayArchivo && archivo.size > MAX_ADJUNTO_BYTES) {
    return { error: `El archivo supera los ${MAX_ADJUNTO_BYTES / 1024 / 1024} MB.` };
  }

  try {
    if (hayArchivo) {
      // Dos pasos a proposito: el archivo se sube por /api/files, que ya
      // resuelve el aislamiento por negocio y los tipos permitidos, y al
      // mensaje solo viaja la clave. Un unico endpoint que hiciera las dos
      // cosas duplicaria esa logica.
      const { key } = await uploadFile(archivo);
      await sendReplyWithMedia(conversationId, content, key);
    } else {
      const to = String(formData.get("to") ?? "").trim();
      const cc = String(formData.get("cc") ?? "").trim();
      const subject = String(formData.get("subject") ?? "").trim();
      const fromChannelId = String(formData.get("fromChannelId") ?? "").trim();
      await sendReply(conversationId, content, {
        to: to || undefined,
        cc: cc || undefined,
        subject: subject || undefined,
        fromChannelId: fromChannelId || undefined,
      });
    }
  } catch (e) {
    // 502: no llego al contacto. El backend envia antes de guardar, asi que
    // no queda un mensaje fantasma en la bandeja; se puede reintentar.
    const mensaje = e instanceof BackendError
        ? (e.status === 502
            ? "El proveedor no acepto el mensaje. No se envio; intenta de nuevo."
            : e.message)
        : "Error inesperado al enviar.";
    return { error: mensaje, falloEn: Date.now() };
  }

  revalidatePath(`/inbox/${conversationId}`);
  revalidatePath("/inbox");
  return { sentAt: Date.now() };
}

export async function renameContactAction(conversationId: string, name: string) {
  const limpio = name.trim();
  if (!limpio) return { ok: false as const, message: "Ponle un nombre." };
  try {
    await renameContact(conversationId, limpio);
  } catch (e) {
    return {
      ok: false as const,
      message: e instanceof BackendError ? e.message : "No se pudo guardar el nombre.",
    };
  }
  revalidatePath(`/inbox/${conversationId}`);
  revalidatePath("/inbox");
  return { ok: true as const };
}

export async function setPriorityAction(
  conversationId: string,
  priority: "ALTA" | "MEDIA" | "BAJA" | null,
) {
  try {
    await setPriority(conversationId, priority);
  } catch (e) {
    return {
      ok: false as const,
      message: e instanceof BackendError ? e.message : "No se pudo guardar la prioridad.",
    };
  }
  revalidatePath(`/inbox/${conversationId}`);
  revalidatePath("/inbox");
  return { ok: true as const };
}

export async function takeConversationAction(conversationId: string) {
  try {
    await assignConversation(conversationId);
    revalidatePath(`/inbox/${conversationId}`);
    revalidatePath("/inbox");
    return { ok: true as const };
  } catch (e) {
    return { ok: false as const, message: e instanceof BackendError ? e.message : "Error" };
  }
}

/**
 * Suelta la conversacion.
 *
 * Es lo mas parecido a "devolversela al bot" que existe hoy: la respuesta
 * automatica solo interviene si nadie la tiene asignada.
 */
/**
 * Resume el chat para quien lo abre.
 *
 * No revalida nada: el resumen no cambia la conversacion, se ensena y se
 * cierra. Si el modelo no contesta, el backend devuelve 503 y aqui se
 * convierte en un mensaje, no en una pantalla en blanco.
 */
export async function resumirConversacionAction(conversationId: string) {
  try {
    const { summary } = await summarizeConversation(conversationId);
    return { ok: true as const, summary };
  } catch (e) {
    return {
      ok: false as const,
      message:
        e instanceof BackendError && e.status !== 503
          ? e.message
          : "La IA no esta disponible ahora mismo. Intenta en un momento.",
    };
  }
}

/** Enciende o apaga el agente en este chat. */
export async function setAgentEnabledAction(conversationId: string, enabled: boolean) {
  try {
    const estado = await setConversationAgent(conversationId, enabled);
    revalidatePath(`/inbox/${conversationId}`);
    revalidatePath("/inbox");
    return { ok: true as const, estado };
  } catch (e) {
    return {
      ok: false as const,
      message: e instanceof BackendError ? e.message : "No se pudo cambiar el agente de este chat.",
    };
  }
}

export async function releaseConversationAction(conversationId: string) {
  try {
    await releaseConversation(conversationId);
  } catch (e) {
    return {
      ok: false as const,
      message: e instanceof BackendError ? e.message : "No se pudo soltar la conversacion.",
    };
  }

  // Las dos rutas, como en tomar y en resolver. La lista sola no basta: la
  // cabecera del hilo abierto es otro Server Component, y sin revalidarla el
  // boton se queda diciendo "Devolver al agente" en una conversacion que ya
  // no es tuya.
  revalidatePath(`/inbox/${conversationId}`);
  revalidatePath("/inbox");
  return { ok: true as const };
}

/**
 * Marca la conversacion como vista al abrirla.
 *
 * No devuelve error visible: si falla, lo unico que ocurre es que el hilo sigue
 * en negrita. Interrumpir a quien esta leyendo con un aviso por esto seria
 * peor que el propio fallo.
 */
export async function markReadAction(conversationId: string) {
  try {
    /*
      Sin revalidatePath: abrir un chat no puede volver a pedir toda la
      bandeja. El backend ya avisa por el canal en vivo y la lista se pone
      al dia ahi; el marcador local (evento inbox:leido) quita la negrita
      al instante. Recargar /inbox aqui era lo que hacia lento el cambio.
    */
    await markConversationRead(conversationId);
  } catch {
    /* se queda marcado como pendiente; no molesta a nadie */
  }
}

/**
 * Plantillas de WhatsApp (Meta Graph). Se pide al abrir el selector, no al
 * cargar la bandeja: Meta puede tardar segundos y bloqueaba toda /inbox.
 */
export async function loadTemplatesAction(businessId: string) {
  try {
    return { ok: true as const, templates: await listTemplates(businessId) };
  } catch (e) {
    return {
      ok: false as const,
      templates: [] as Awaited<ReturnType<typeof listTemplates>>,
      message: e instanceof BackendError ? e.message : "No se pudieron cargar las plantillas",
    };
  }
}

/**
 * Marca varias conversaciones como vistas.
 *
 * Aqui si se devuelve el error: quien pulso "marcar todo" espera que deje
 * de haber negritas, y si no ocurrio tiene que saberlo.
 */
export async function markReadManyAction(ids: string[]) {
  if (ids.length === 0) return { ok: true as const };
  try {
    await markConversationsRead(ids);
    revalidatePath("/inbox");
    return { ok: true as const };
  } catch (e) {
    return {
      ok: false as const,
      message: e instanceof BackendError ? e.message : "No se pudieron marcar",
    };
  }
}

/**
 * Archiva o reabre.
 *
 * @param quitarProtegidas al archivar: la persona ya confirmo que se le quiten
 *   al chat sus etiquetas "No archivar". Sin eso, un chat que las lleva no se
 *   archiva y vuelve `protegida: true`, que la bandeja usa para preguntar en
 *   vez de ensenar un error. Llega aunque la pantalla no supiera de ninguna:
 *   su lista de etiquetas puede ser de antes de que alguien marcara una, y por
 *   eso se revalida tambien en ese caso, para que la pregunta las nombre.
 */
export async function toggleResolvedAction(
  conversationId: string,
  resolved: boolean,
  quitarProtegidas = false,
): Promise<
  | { ok: true }
  | { ok: false; message: string; protegida?: boolean }
> {
  try {
    if (resolved) {
      await resolveConversation(conversationId, { removeProtectedTags: quitarProtegidas });
    } else {
      await reopenConversation(conversationId);
    }
    revalidatePath(`/inbox/${conversationId}`);
    revalidatePath("/inbox");
    return { ok: true as const };
  } catch (e) {
    if (e instanceof BackendError && e.code === "archive_protected") {
      revalidatePath(`/inbox/${conversationId}`);
      revalidatePath("/inbox");
      return { ok: false as const, message: e.message, protegida: true };
    }
    return { ok: false as const, message: e instanceof BackendError ? e.message : "Error" };
  }
}

/**
 * Envia una plantilla al contacto.
 *
 * El texto montado se calcula en el cliente, que es quien tiene la plantilla y
 * lo que escribio el asesor, y viaja junto al nombre y los parametros: Meta
 * necesita los tres por separado, y el hilo necesita el texto.
 */
export async function sendTemplateAction(
  conversationId: string,
  input: { name: string; language: string; params: string[]; preview: string },
) {
  try {
    await sendTemplate(conversationId, input);
  } catch (e) {
    return {
      ok: false as const,
      message:
        e instanceof BackendError
          ? e.message
          : "No se pudo enviar la plantilla.",
    };
  }

  revalidatePath(`/inbox/${conversationId}`);
  revalidatePath("/inbox");
  return { ok: true as const };
}

/**
 * Manda un documento del negocio desde el compositor.
 *
 * Lo manda una PERSONA, asi que el backend lo guarda con autor humano y le
 * pasa la conversacion a quien lo mando. Es la diferencia con el camino del
 * agente, que manda el documento sin tomar el hilo para poder seguir
 * atendiendo.
 */
export async function sendDocumentAction(
  conversationId: string,
  documentId: string,
  caption?: string,
) {
  try {
    await sendDocument(conversationId, documentId, caption);
  } catch (e) {
    return {
      ok: false as const,
      message: e instanceof BackendError ? e.message : "No se pudo enviar el documento.",
    };
  }

  revalidatePath(`/inbox/${conversationId}`);
  revalidatePath("/inbox");
  return { ok: true as const };
}

/**
 * Busca en el catalogo del negocio para el selector de productos del chat.
 * Es la misma busqueda del agente: "nevecon" encuentra lo que el agente le
 * mostraria al cliente.
 */
export async function searchProductsAction(
  conversationId: string,
  q: string,
  offset = 0,
): Promise<{ ok: true; productos: ProductoParaEnviar[] } | { ok: false; message: string }> {
  try {
    const productos = await searchProductsForConversation(conversationId, q, { limit: 20, offset });
    return { ok: true, productos };
  } catch (e) {
    return {
      ok: false,
      message: e instanceof BackendError ? e.message : "No se pudo cargar el catalogo.",
    };
  }
}

/**
 * Manda productos del catalogo, cada uno en su mensaje: su foto con la ficha
 * de pie, la misma que manda el agente. Como con los documentos, la
 * conversacion pasa a quien los manda.
 */
export async function sendProductsAction(conversationId: string, productIds: string[]) {
  try {
    await sendProducts(conversationId, productIds);
  } catch (e) {
    return {
      ok: false as const,
      message: e instanceof BackendError ? e.message : "No se pudieron enviar los productos.",
    };
  }

  revalidatePath(`/inbox/${conversationId}`);
  revalidatePath("/inbox");
  return { ok: true as const };
}

/**
 * Quita la conversacion de esta bandeja.
 *
 * No borra el correo del buzon. Si `volverA` es la lista (`/inbox` o
 * `/inbox?...`), se sale ahi: revalidar el hilo que se acaba de borrar lo
 * pintaria como 404 antes de que el cliente alcance a cambiar de ruta.
 */
export async function deleteConversationAction(
  conversationId: string,
  volverA?: string,
) {
  try {
    await deleteConversation(conversationId);
  } catch (e) {
    return {
      ok: false as const,
      message: e instanceof BackendError ? e.message : "No se pudo eliminar la conversacion.",
    };
  }

  revalidatePath("/inbox");
  if (volverA && esListaDeBandeja(volverA)) redirect(volverA);
  return { ok: true as const };
}

/** Quita varias conversaciones de esta bandeja. El buzon no se toca. */
export async function deleteConversationsAction(ids: string[], volverA?: string) {
  if (ids.length === 0) return { ok: true as const };
  try {
    for (const id of ids) {
      await deleteConversation(id);
    }
  } catch (e) {
    revalidatePath("/inbox");
    return {
      ok: false as const,
      message: e instanceof BackendError ? e.message : "No se pudieron eliminar.",
    };
  }

  revalidatePath("/inbox");
  if (volverA && esListaDeBandeja(volverA)) redirect(volverA);
  return { ok: true as const };
}

/** Solo la lista, nunca otro hilo ni una URL de fuera. */
function esListaDeBandeja(ruta: string) {
  return ruta === "/inbox" || ruta.startsWith("/inbox?");
}

/**
 * Una pagina de la bandeja, pedida desde el navegador.
 *
 * Sirve para dos cosas: la siguiente pagina (con `before`/`beforeId`, mas
 * vieja que el ultimo hilo visible) y la PRIMERA pagina de un canal (con
 * `channelId`). El layout no puede leer la URL, asi que la bandeja de un
 * numero concreto la pide el panel por aqui; el canal viaja al servidor y es
 * el servidor quien filtra, pagina y cuenta sobre el. El estado -abiertas o
 * archivadas- viaja igual, y en todas las paginas: la siguiente de Archivados
 * es de archivados.
 */
export async function loadInboxPageAction(
  businessId: string,
  opts: {
    channelId?: string;
    tagId?: string;
    estado?: InboxEstado;
    before?: string;
    beforeId?: string;
    pruebas?: boolean;
  },
) {
  try {
    const page = await listConversationsPage(businessId, {
      ...opts,
      limit: 10,
      // Paginas siguientes: sin recalcular conteos (el servidor ya los omite
      // con cursor; la primera pintura del layout los pide aparte).
      counts: false,
    });
    return { ok: true as const, items: page.items, hasMore: page.hasMore, counts: page.counts };
  } catch (e) {
    return {
      ok: false as const,
      message: e instanceof BackendError ? e.message : "No se pudieron cargar mas conversaciones.",
    };
  }
}

/**
 * Buscar dentro de lo que se dijo, en todo el historial.
 *
 * La lista de la bandeja ya filtra en pantalla por nombre, por numero y por la
 * ultima linea de cada hilo; esto es lo que esa no puede hacer: encontrar el
 * chat donde alguien escribio un correo hace tres semanas, aunque ese hilo no
 * este entre los cincuenta cargados. El backend mira nombre, numero, texto de
 * mensajes, transcripcion de audios y asunto de correos.
 */
export async function buscarEnLaBandejaAction(businessId: string, texto: string, pruebas = false) {
  const termino = texto.trim();
  if (termino.length < 3) return { ok: true as const, items: [] };

  try {
    const page = await listConversationsPage(businessId, { texto: termino, limit: 50, pruebas });
    return { ok: true as const, items: page.items };
  } catch (e) {
    return {
      ok: false as const,
      message: e instanceof BackendError ? e.message : "No se pudo buscar en las conversaciones.",
    };
  }
}

/**
 * Pagina anterior del hilo: mensajes mas viejos que el cursor.
 *
 * La usa el hilo al subir, igual que la bandeja al llegar al final de la lista.
 * No revalida la ruta: solo suma mensajes a lo ya pintado.
 */
export async function loadMessagesPageAction(
  conversationId: string,
  opts: { before: string; beforeId: string },
) {
  try {
    const page = await listMessagesPage(conversationId, { ...opts, limit: 40 });
    return { ok: true as const, items: page.items, hasMore: page.hasMore };
  } catch (e) {
    return {
      ok: false as const,
      message: e instanceof BackendError ? e.message : "No se pudieron cargar mensajes anteriores.",
    };
  }
}

/** Vacia la conversacion: se van los mensajes, queda el contacto. */
export async function clearConversationAction(conversationId: string) {
  try {
    await clearConversation(conversationId);
  } catch (e) {
    return {
      ok: false as const,
      message: e instanceof BackendError ? e.message : "No se pudo vaciar la conversacion.",
    };
  }

  revalidatePath(`/inbox/${conversationId}`);
  revalidatePath("/inbox");
  return { ok: true as const };
}

/** Un correo nuevo: abre hilo o reutiliza el de esa direccion. */
export async function composeEmailAction(
  _prev: ReplyState,
  formData: FormData,
): Promise<ReplyState & { conversationId?: string }> {
  const to = String(formData.get("to") ?? "").trim();
  const subject = String(formData.get("subject") ?? "").trim();
  const content = String(formData.get("content") ?? "").trim();
  const cc = String(formData.get("cc") ?? "").trim();
  const fromChannelId = String(formData.get("fromChannelId") ?? "").trim();

  if (!to) return { error: "Falta el destinatario." };
  if (!subject) return { error: "Falta el asunto." };
  if (!content) return { error: "Escribe el mensaje." };

  try {
    const conversation = await composeEmail({
      to,
      subject,
      content,
      cc: cc || undefined,
      fromChannelId: fromChannelId || undefined,
    });
    revalidatePath("/inbox");
    revalidatePath(`/inbox/${conversation.id}`);
    return { sentAt: Date.now(), conversationId: conversation.id };
  } catch (e) {
    return {
      error: e instanceof BackendError ? e.message : "No se pudo enviar el correo.",
    };
  }
}

/**
 * Trae de Meta las conversaciones recientes de Instagram y Messenger.
 *
 * El webhook manda lo que pasa mientras todo funciona. Lo que ocurrio con el
 * servidor caido, con la suscripcion rota o antes de conectar la pagina no
 * vuelve a llegar nunca: Meta no reenvia lo viejo.
 *
 * No contesta nada y repetirlo no duplica: cada mensaje se descarta por su id
 * de Meta, igual que los reintentos del webhook.
 */
export async function sincronizarConversacionesAction(
  businessId: string,
): Promise<{ error?: string; resultado?: ImportacionDeConversaciones }> {
  let resultado: ImportacionDeConversaciones;
  try {
    resultado = await importSocialConversations(businessId);
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo sincronizar. Intenta de nuevo." };
  }

  revalidatePath("/inbox");
  return { resultado };
}

/**
 * Propone la proxima respuesta de un chat.
 *
 * No envia nada: el texto vuelve a la caja del asesor, que lo corrige y decide.
 * Cuando el modelo no contesta, el backend responde 503 y aqui se convierte en
 * un mensaje que se entiende, no en un error tecnico.
 */
export async function sugerirRespuestaAction(
  conversationId: string,
): Promise<{ error?: string; sugerencia?: string }> {
  try {
    const r = await suggestReply(conversationId);
    return { sugerencia: r.suggestion };
  } catch (e) {
    if (e instanceof BackendError) {
      return { error: "La IA no pudo proponer una respuesta ahora. Intenta de nuevo." };
    }
    return { error: "No se pudo pedir la sugerencia. Intenta de nuevo." };
  }
}
