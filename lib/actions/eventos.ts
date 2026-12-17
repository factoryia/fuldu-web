"use server";

import { revalidatePath } from "next/cache";

import {
  BackendError,
  createEvento,
  deleteEvento,
  publishEvento,
  setEventoPhotos,
  updateEvento,
  uploadFile,
} from "@/lib/api";
import { fotosDelFormulario } from "@/lib/galeria-del-formulario";
import { SIN_PRECIOS, tienePrecio } from "@/lib/eventos-condicion";
import type { EventoInput } from "@/types";

export interface EventoState {
  error?: string;
  fieldErrors?: Record<string, string>;
  guardadoAt?: number;
}

const RUTA = "/eventos";
const MAX_FOTO_BYTES = 2 * 1024 * 1024;
const FOTO_TYPES = ["image/png", "image/jpeg", "image/webp"];

/**
 * Crea o edita un evento desde el mismo formulario.
 *
 * La foto se sube primero y aqui solo viaja su clave, como el logo del
 * negocio: si no hay archivo nuevo se reenvia la clave que ya estaba (o vacio
 * si la persona la quito), porque el backend reemplaza y una clave que no
 * viaje se pierde.
 *
 * La fecha llega del input datetime-local SIN zona, en la hora del negocio.
 * Se convierte aqui a ISO con la zona de Colombia y no en el navegador: el
 * navegador usaria la zona del dispositivo de quien edita, y quien edita
 * puede estar de viaje.
 */
export async function guardarEventoAction(
  businessId: string,
  eventId: string | null,
  _prev: EventoState,
  formData: FormData,
): Promise<EventoState> {
  const name = String(formData.get("name") ?? "").trim();
  const details = String(formData.get("details") ?? "").trim();
  const place = String(formData.get("place") ?? "").trim();
  const priceNote = String(formData.get("priceNote") ?? "").trim();
  const cuando = String(formData.get("startsAt") ?? "").trim();
  const cuandoFin = String(formData.get("endsAt") ?? "").trim();
  const attendanceCondition = String(formData.get("attendanceCondition") ?? "").trim();
  const agentInstruction = String(formData.get("agentInstruction") ?? "").trim();
  const coverRequired = formData.get("coverRequired") === "on";
  const coverNote = String(formData.get("coverNote") ?? "").trim();
  const allowsReservations = formData.get("allowsReservations") === "on";
  const boxesAvailable = formData.get("boxesAvailable") === "on";
  const boxesNote = String(formData.get("boxesNote") ?? "").trim();
  const foto = formData.get("foto");
  const existingKey = String(formData.get("imageKey") ?? "").trim();

  const fieldErrors: Record<string, string> = {};
  if (!name) fieldErrors.name = "Ponle nombre al evento";
  if (!cuando) fieldErrors.startsAt = "Elige fecha y hora";
  if (tienePrecio(priceNote)) fieldErrors.priceNote = SIN_PRECIOS;

  if (foto instanceof File && foto.size > 0) {
    if (!FOTO_TYPES.includes(foto.type)) {
      fieldErrors.foto = "Usa PNG, JPG o WEBP.";
    } else if (foto.size > MAX_FOTO_BYTES) {
      fieldErrors.foto = "Maximo 2 MB";
    }
  }
  if (Object.keys(fieldErrors).length > 0) return { fieldErrors };

  // "2026-03-14T19:00" en Bogota. Colombia no cambia de hora, asi que el
  // desfase es fijo y no hace falta una libreria para acertar.
  const startsAt = new Date(`${cuando}:00-05:00`).toISOString();
  const endsAt = cuandoFin ? new Date(`${cuandoFin}:00-05:00`).toISOString() : null;

  let imageKey: string | null = existingKey || null;
  try {
    if (foto instanceof File && foto.size > 0) {
      imageKey = (await uploadFile(foto)).key;
    }
    // La galeria (de 1 a 4 fotos, Pachamama 22 oct 2026): la primera es el afiche.
    const fotos = await fotosDelFormulario(formData);
    if (fotos) imageKey = fotos[0] ?? null;
    const input = {
      name,
      details,
      place,
      priceNote,
      startsAt,
      endsAt,
      imageKey,
      attendanceCondition: (attendanceCondition || null) as EventoInput["attendanceCondition"],
      agentInstruction,
      coverRequired,
      coverNote,
      allowsReservations,
      boxesAvailable,
      boxesNote,
    };
    const guardado = eventId ? await updateEvento(businessId, eventId, input) : await createEvento(businessId, input);
    if (fotos) await setEventoPhotos(businessId, guardado.id, fotos);
  } catch (e) {
    if (e instanceof BackendError && /archivo|tipo|file|vacio/i.test(e.message)) {
      return { fieldErrors: { foto: e.message } };
    }
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo guardar el evento. Intenta de nuevo." };
  }

  revalidatePath(RUTA);
  // El calendario de Reservas tambien pinta los eventos.
  revalidatePath("/reservas");
  return { guardadoAt: Date.now() };
}

export async function publicarEventoAction(
  businessId: string,
  eventId: string,
  published: boolean,
): Promise<EventoState> {
  try {
    await publishEvento(businessId, eventId, published);
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo cambiar el estado del evento." };
  }
  revalidatePath(RUTA);
  // El calendario de Reservas tambien pinta los eventos.
  revalidatePath("/reservas");
  return { guardadoAt: Date.now() };
}

export async function borrarEventoAction(
  businessId: string,
  eventId: string,
): Promise<EventoState> {
  try {
    await deleteEvento(businessId, eventId);
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo borrar el evento." };
  }
  revalidatePath(RUTA);
  // El calendario de Reservas tambien pinta los eventos.
  revalidatePath("/reservas");
  return { guardadoAt: Date.now() };
}
