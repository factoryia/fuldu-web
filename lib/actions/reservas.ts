"use server";

import { revalidatePath } from "next/cache";

import {
  assignReservationTable,
  BackendError,
  cancelReservation,
  createDecorationPackage,
  createReservation,
  deleteDecorationPackage,
  deleteDecorationsPdf,
  type FormularioDeReservas,
  getDecorationsPdf,
  getFormularioDeReservas,
  importarFormularioDeReservas,
  saveFormularioDeReservas,
  getReservationSummary,
  markReservationNoShow,
  moveReservation,
  saveReservationConfirmation,
  setDecorationPhotos,
  type CreateReservationInput,
  type DecorationPackageInput,
  updateDecorationPackage,
  updateReservation,
  uploadDecorationsPdf,
} from "@/lib/api";
import { fotosDelFormulario } from "@/lib/galeria-del-formulario";
import type {
  DecorationPackage,
  Reservation,
  ReservationConfirmation,
  ReservationSource,
  ReservationStatus,
} from "@/types";

const RUTA = "/reservas";

const ORIGENES: ReadonlySet<string> = new Set([
  "MANUAL",
  "CALL",
  "WALK_IN",
  "COURTESY",
  "AGENT",
]);

export interface ReservationFormState {
  error?: string;
  fieldErrors?: Record<string, string>;
  values?: Record<string, string>;
  savedAt?: number;
}

/**
 * Fecha y hora llegan por separado del formulario.
 *
 * Se unen aqui a ISO con la zona del navegador (la del negocio): el backend
 * guarda un instante absoluto. Sin zona, el servidor lo leeria en la suya y
 * la reserva saldria corrida.
 */
function aInstante(fecha: string, hora: string): string | null {
  if (!fecha || !hora) return null;
  const d = new Date(`${fecha}T${hora}`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export async function createReservationAction(
  businessId: string,
  _prev: ReservationFormState,
  formData: FormData,
): Promise<ReservationFormState> {
  const values = {
    contactRef: String(formData.get("contactRef") ?? "").trim(),
    guestName: String(formData.get("guestName") ?? "").trim(),
    fecha: String(formData.get("fecha") ?? ""),
    hora: String(formData.get("hora") ?? ""),
    partySize: String(formData.get("partySize") ?? "2"),
    decoracion: String(formData.get("decoracion") ?? ""),
    occasion: String(formData.get("occasion") ?? "").trim(),
    notes: String(formData.get("notes") ?? "").trim(),
    source: String(formData.get("source") ?? "MANUAL"),
    excepcion: formData.get("excepcion") === "on" ? "on" : "",
    exceptionReason: String(formData.get("exceptionReason") ?? "").trim(),
  };

  const fieldErrors: Record<string, string> = {};
  if (!values.contactRef) fieldErrors.contactRef = "Falta el telefono o contacto";
  if (!values.guestName) fieldErrors.guestName = "Falta el nombre";
  if (!values.fecha) fieldErrors.fecha = "Elige el dia";
  if (!values.hora) fieldErrors.hora = "Elige la hora";

  const personas = Number(values.partySize);
  if (!Number.isInteger(personas) || personas < 1 || personas > 100) {
    fieldErrors.partySize = "Entre 1 y 100 personas";
  }

  if (!ORIGENES.has(values.source)) {
    fieldErrors.source = "Elige de donde viene";
  }

  const startsAt = aInstante(values.fecha, values.hora);
  if (values.fecha && values.hora && !startsAt) {
    fieldErrors.fecha = "Esa fecha no existe";
  }

  // La excepcion no salta reglas en silencio: hace falta el motivo.
  if (values.excepcion === "on" && !values.exceptionReason) {
    fieldErrors.exceptionReason = "Escribe por que se autoriza la excepcion";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { fieldErrors, values };
  }

  const input: CreateReservationInput = {
    contactRef: values.contactRef,
    guestName: values.guestName,
    startsAt: startsAt as string,
    partySize: personas,
    decoration: values.decoracion !== "",
    notes: values.notes || undefined,
    occasion: values.occasion || undefined,
    decorationPackageId:
      values.decoracion !== "" && values.decoracion !== "si" ? values.decoracion : undefined,
    source: values.source as ReservationSource,
    exceptionReason:
      values.excepcion === "on" ? values.exceptionReason : undefined,
  };

  try {
    await createReservation(businessId, input);
  } catch (e) {
    return {
      error: e instanceof BackendError ? e.message : "No se pudo crear la reserva.",
      values,
    };
  }

  revalidatePath(RUTA);
  return { savedAt: Date.now() };
}

/**
 * Mover una reserva en el tablero. Devuelve la reserva como quedo para que el
 * tablero no tenga que recargar todo; si falla, el tablero la regresa.
 */
export async function moveReservationAction(
  businessId: string,
  reservationId: string,
  status: ReservationStatus,
): Promise<{ ok: true; reservation: Reservation } | { ok: false; message: string }> {
  try {
    const reservation = await moveReservation(businessId, reservationId, status);
    revalidatePath(RUTA);
    return { ok: true, reservation };
  } catch (e) {
    return { ok: false, message: e instanceof BackendError ? e.message : "No se pudo mover la reserva." };
  }
}

/** Asignar la mesa o zona a una reserva desde el tablero. */
export async function asignarMesaAction(
  businessId: string,
  reservationId: string,
  table: string,
): Promise<{ ok: true; reservation: Reservation } | { ok: false; message: string }> {
  try {
    const reservation = await assignReservationTable(businessId, reservationId, table);
    revalidatePath(RUTA);
    return { ok: true, reservation };
  } catch (e) {
    return { ok: false, message: e instanceof BackendError ? e.message : "No se pudo guardar la mesa." };
  }
}

export async function cancelReservationAction(businessId: string, reservationId: string) {
  try {
    await cancelReservation(businessId, reservationId);
  } catch (e) {
    return {
      ok: false as const,
      message: e instanceof BackendError ? e.message : "No se pudo cancelar.",
    };
  }
  revalidatePath(RUTA);
  return { ok: true as const };
}

export async function markReservationNoShowAction(
  businessId: string,
  reservationId: string,
) {
  try {
    await markReservationNoShow(businessId, reservationId);
  } catch (e) {
    return {
      ok: false as const,
      message: e instanceof BackendError ? e.message : "No se pudo marcar.",
    };
  }
  revalidatePath(RUTA);
  return { ok: true as const };
}

function motivoDe(e: unknown, porDefecto: string): string {
  return e instanceof BackendError ? e.message : porDefecto;
}

export interface EdicionDeReserva {
  guestName: string;
  fecha: string;
  hora: string;
  partySize: number;
  /** "" sin decoracion, "si" con decoracion sin paquete, o el id del paquete. */
  decoracion: string;
  occasion: string;
  notes: string;
  eventId: string | null;
}

/**
 * Cambiar una reserva ya hecha, cuando el cliente lo pide por telefono o por
 * fuera del chat. Cambia la MISMA reserva: no crea otra.
 */
export async function editarReservaAction(
  businessId: string,
  reservationId: string,
  datos: EdicionDeReserva,
): Promise<{ ok: true; reservation: Reservation } | { ok: false; message: string }> {
  if (!datos.guestName.trim()) return { ok: false, message: "Falta el nombre." };
  const startsAt = aInstante(datos.fecha, datos.hora);
  if (!startsAt) return { ok: false, message: "Revisa el dia y la hora." };
  if (!Number.isInteger(datos.partySize) || datos.partySize < 1 || datos.partySize > 100) {
    return { ok: false, message: "Entre 1 y 100 personas." };
  }
  const conPaquete = datos.decoracion !== "" && datos.decoracion !== "si";
  try {
    const reservation = await updateReservation(businessId, reservationId, {
      guestName: datos.guestName.trim(),
      startsAt,
      partySize: datos.partySize,
      decoration: datos.decoracion !== "",
      notes: datos.notes.trim() || null,
      eventId: datos.eventId,
      occasion: datos.occasion.trim() || null,
      decorationPackageId: conPaquete ? datos.decoracion : null,
    });
    revalidatePath(RUTA);
    return { ok: true, reservation };
  } catch (e) {
    return { ok: false, message: motivoDe(e, "No se pudo guardar el cambio.") };
  }
}

export async function resumenDeReservaAction(
  businessId: string,
  reservationId: string,
): Promise<{ ok: true; text: string } | { ok: false; message: string }> {
  try {
    const { text } = await getReservationSummary(businessId, reservationId);
    return { ok: true, text };
  } catch (e) {
    return { ok: false, message: motivoDe(e, "No se pudo armar el resumen.") };
  }
}

export async function guardarPaqueteAction(
  businessId: string,
  packageId: string | null,
  input: DecorationPackageInput,
): Promise<{ ok: true; paquete: DecorationPackage } | { ok: false; message: string }> {
  try {
    const paquete = packageId
      ? await updateDecorationPackage(businessId, packageId, input)
      : await createDecorationPackage(businessId, input);
    revalidatePath(RUTA);
    return { ok: true, paquete };
  } catch (e) {
    return { ok: false, message: motivoDe(e, "No se pudo guardar el paquete.") };
  }
}

/**
 * Las fotos de una decoracion, desde la galeria del formulario: sube las
 * nuevas y deja exactamente estas, en este orden (hasta 4).
 */
export async function guardarFotosDePaqueteAction(
  businessId: string,
  packageId: string,
  formData: FormData,
): Promise<{ ok: true; paquete: DecorationPackage } | { ok: false; message: string }> {
  try {
    const fotos = (await fotosDelFormulario(formData)) ?? [];
    const paquete = await setDecorationPhotos(businessId, packageId, fotos);
    revalidatePath(RUTA);
    return { ok: true, paquete };
  } catch (e) {
    return { ok: false, message: motivoDe(e, "No se pudieron guardar las fotos.") };
  }
}

/** Sube (o reemplaza) el PDF de decoraciones que el agente envia. */
export async function subirPdfDeDecoracionesAction(
  businessId: string,
  formData: FormData,
): Promise<{ ok: true; pdf: { name: string; url: string } } | { ok: false; message: string }> {
  const archivo = formData.get("pdf");
  if (!(archivo instanceof File) || archivo.size === 0) return { ok: false, message: "Elige el PDF." };
  if (archivo.type !== "application/pdf") return { ok: false, message: "El catálogo tiene que ser un PDF." };
  try {
    const pdf = await uploadDecorationsPdf(businessId, archivo);
    revalidatePath(RUTA);
    return { ok: true, pdf };
  } catch (e) {
    return { ok: false, message: motivoDe(e, "No se pudo subir el PDF.") };
  }
}

export async function quitarPdfDeDecoracionesAction(
  businessId: string,
): Promise<{ ok: true } | { ok: false; message: string }> {
  try {
    await deleteDecorationsPdf(businessId);
    revalidatePath(RUTA);
    return { ok: true };
  } catch (e) {
    return { ok: false, message: motivoDe(e, "No se pudo quitar el PDF.") };
  }
}

export async function pdfDeDecoracionesAction(
  businessId: string,
): Promise<{ name: string; url: string } | null> {
  try {
    return await getDecorationsPdf(businessId);
  } catch {
    return null;
  }
}

export async function borrarPaqueteAction(
  businessId: string,
  packageId: string,
): Promise<{ ok: true } | { ok: false; message: string }> {
  try {
    await deleteDecorationPackage(businessId, packageId);
    revalidatePath(RUTA);
    return { ok: true };
  } catch (e) {
    return { ok: false, message: motivoDe(e, "No se pudo borrar el paquete.") };
  }
}

export async function guardarConfirmacionAction(
  businessId: string,
  input: ReservationConfirmation,
): Promise<{ ok: true } | { ok: false; message: string }> {
  try {
    await saveReservationConfirmation(businessId, input);
    revalidatePath(RUTA);
    return { ok: true };
  } catch (e) {
    return { ok: false, message: motivoDe(e, "No se pudo guardar.") };
  }
}

/** Conectar (o apagar) la hoja del formulario de Google de reservas. */
export async function guardarFormularioDeReservasAction(
  businessId: string,
  url: string,
  activa: boolean,
): Promise<{ ok: true; formulario: FormularioDeReservas } | { ok: false; message: string }> {
  try {
    const formulario = await saveFormularioDeReservas(businessId, url.trim(), activa);
    return { ok: true, formulario };
  } catch (e) {
    return { ok: false, message: e instanceof BackendError ? e.message : "No se pudo guardar el formulario." };
  }
}

/** Leer la hoja ya, sin esperar los 5 minutos, y devolver como quedo. */
export async function importarFormularioDeReservasAction(
  businessId: string,
): Promise<
  | {
      ok: true;
      resumen: { nuevas: number; yaEstaban: number; noEntraron: number; error: string | null };
      formulario: FormularioDeReservas;
    }
  | { ok: false; message: string }
> {
  try {
    const resumen = await importarFormularioDeReservas(businessId);
    const formulario = await getFormularioDeReservas(businessId);
    revalidatePath(RUTA);
    return { ok: true, resumen, formulario };
  } catch (e) {
    return { ok: false, message: e instanceof BackendError ? e.message : "No se pudo leer el formulario." };
  }
}
