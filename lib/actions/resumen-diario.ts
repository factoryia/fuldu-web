"use server";

import { revalidatePath } from "next/cache";

import {
  BackendError,
  clearDailySummaryTemplate,
  saveDailySummary,
  saveDailySummarySourceOrder,
  saveDailySummarySources,
  saveDailySummaryTemplate,
} from "@/lib/api";
import type { DailySummarySettings } from "@/types";

const RUTA = "/ajustes/asistente";

export interface DailySummaryState {
  error?: string;
  fieldErrors?: Record<string, string>;
  savedAt?: number;
  /** Lo que quedo guardado, para ensenarlo sin esperar a recargar la pagina. */
  settings?: DailySummarySettings;
}

/** La misma regla que el backend: "HH:mm" de 00:00 a 23:59. */
const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

/**
 * Guarda el resumen diario del asistente.
 *
 * Los destinatarios son las casillas marcadas, y van todas: el backend toma la
 * lista como la seleccion entera, asi que la que no venga deja de recibirlo.
 * Lo mismo con la plantilla fuera de la ventana: van todos los que la tienen
 * marcada, y el que no venga se queda sin ella. Que cada uno este elegido lo
 * comprueba el backend.
 */
export async function saveDailySummaryAction(
  businessId: string,
  _prev: DailySummaryState,
  formData: FormData,
): Promise<DailySummaryState> {
  const enabled = formData.get("enabled") === "on";
  // Hay navegadores que mandan los segundos ("18:00:00") aunque no se vean.
  const sendAt = String(formData.get("sendAt") ?? "").trim().slice(0, 5);
  const selectedAssistantChannelIds = [
    ...new Set(formData.getAll("recipients").map(String)),
  ];
  const templateAssistantChannelIds = [
    ...new Set(formData.getAll("templateRecipients").map(String)),
  ];

  // Se comprueba aqui para que el mensaje salga junto al campo y no como un
  // error del servidor.
  if (!HORA.test(sendAt)) {
    return { fieldErrors: { sendAt: "Elige una hora, por ejemplo 18:00" } };
  }

  try {
    const settings = await saveDailySummary(businessId, {
      enabled,
      sendAt,
      selectedAssistantChannelIds,
      templateAssistantChannelIds,
    });
    revalidatePath(RUTA);
    return { savedAt: Date.now(), settings };
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo guardar. Intenta de nuevo." };
  }
}

export interface DailySummaryTemplateState {
  error?: string;
  savedAt?: number;
  /** Lo que quedo guardado, para ensenarlo sin esperar a recargar la pagina. */
  settings?: DailySummarySettings;
}

/**
 * Elige la plantilla del negocio para preguntar fuera de la ventana de 24
 * horas, o la quita si el formulario la pide vacia.
 *
 * Llega como "nombre|idioma": Meta guarda una plantilla por idioma, y los dos
 * juntos son la que se eligio. La cuenta no viaja: el backend la busca en la
 * del propio negocio, y si no esta ahi, aprobada, lo dice.
 */
export async function saveDailySummaryTemplateAction(
  businessId: string,
  _prev: DailySummaryTemplateState,
  formData: FormData,
): Promise<DailySummaryTemplateState> {
  const elegida = String(formData.get("template") ?? "").trim();
  const [name = "", language = ""] = elegida.split("|");

  try {
    const settings =
      elegida === ""
        ? await clearDailySummaryTemplate(businessId)
        : await saveDailySummaryTemplate(businessId, { name, language });
    revalidatePath(RUTA);
    return { savedAt: Date.now(), settings };
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo guardar. Intenta de nuevo." };
  }
}

export interface DailySummarySourcesState {
  error?: string;
  savedAt?: number;
}

/**
 * Guarda que informacion puede usar el resumen diario.
 *
 * Las fuentes son las casillas marcadas, y van todas: el backend toma la lista
 * como la eleccion entera. No toca ni la hora ni los destinatarios.
 */
export async function saveDailySummarySourcesAction(
  businessId: string,
  _prev: DailySummarySourcesState,
  formData: FormData,
): Promise<DailySummarySourcesState> {
  const sources = [...new Set(formData.getAll("sources").map(String))];

  try {
    await saveDailySummarySources(businessId, sources);
    revalidatePath(RUTA);
    return { savedAt: Date.now() };
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo guardar. Intenta de nuevo." };
  }
}

export interface DailySummaryOrderState {
  error?: string;
  savedAt?: number;
}

/**
 * Guarda en que orden usa el resumen diario sus fuentes.
 *
 * El orden es el de las entradas del formulario, que es el de la lista en
 * pantalla: la primera es la de mayor prioridad. No se quitan repetidas ni se
 * completa nada: si algo no cuadra -una fuente que no esta elegida, una
 * repetida- lo rechaza el backend y el mensaje sale tal cual. No toca ni la
 * hora, ni los destinatarios, ni que fuentes estan elegidas.
 */
export async function saveDailySummarySourceOrderAction(
  businessId: string,
  _prev: DailySummaryOrderState,
  formData: FormData,
): Promise<DailySummaryOrderState> {
  const orderedSources = formData.getAll("orderedSources").map(String);

  try {
    await saveDailySummarySourceOrder(businessId, orderedSources);
    revalidatePath(RUTA);
    return { savedAt: Date.now() };
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo guardar. Intenta de nuevo." };
  }
}
