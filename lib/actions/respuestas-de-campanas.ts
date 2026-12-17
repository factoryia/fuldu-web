"use server";

import {
  BackendError,
  elegirEventoDeCampana,
  getEventos,
  getRespuestasDeCampana,
  guardarMensajeDeCampana,
} from "@/lib/api";
import type { Evento, RespuestasDeCampana } from "@/types";

export type ResultadoRespuestas<T> = { ok: true; valor: T } | { ok: false; mensaje: string };

function fallo(e: unknown, porDefecto: string): { ok: false; mensaje: string } {
  return { ok: false, mensaje: e instanceof BackendError ? e.message : porDefecto };
}

/** Lo que contestaron y los eventos para elegir el de la fase 2. */
export async function respuestasDeCampanaAction(
  businessId: string,
  campaignId: string,
): Promise<ResultadoRespuestas<{ respuestas: RespuestasDeCampana; eventos: Evento[] }>> {
  try {
    const [respuestas, eventos] = await Promise.all([
      getRespuestasDeCampana(businessId, campaignId),
      getEventos(businessId).catch(() => [] as Evento[]),
    ]);
    return { ok: true, valor: { respuestas, eventos } };
  } catch (e) {
    return fallo(e, "No se pudieron cargar las respuestas");
  }
}

export async function elegirEventoDeCampanaAction(
  businessId: string,
  campaignId: string,
  eventId: string | null,
): Promise<ResultadoRespuestas<RespuestasDeCampana>> {
  try {
    return { ok: true, valor: await elegirEventoDeCampana(businessId, campaignId, eventId) };
  } catch (e) {
    return fallo(e, "No se pudo guardar el evento");
  }
}

export async function guardarMensajeDeCampanaAction(
  businessId: string,
  campaignId: string,
  mensaje: string,
): Promise<ResultadoRespuestas<RespuestasDeCampana>> {
  try {
    return { ok: true, valor: await guardarMensajeDeCampana(businessId, campaignId, mensaje) };
  } catch (e) {
    return fallo(e, "No se pudo guardar el mensaje");
  }
}
