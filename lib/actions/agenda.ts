"use server";

import { revalidatePath } from "next/cache";

import {
  BackendError,
  cancelAppointment,
  editAppointment,
  markAppointmentNoShow,
  rescheduleAppointment,
  scheduleAppointment,
  type EditAppointmentInput,
  type ScheduleInput,
} from "@/lib/api";

const RUTA = "/agenda";

export interface AppointmentFormState {
  error?: string;
  fieldErrors?: Record<string, string>;
  values?: Record<string, string>;
  savedAt?: number;
}

/**
 * La fecha y la hora llegan por separado del formulario.
 *
 * Se unen aqui y se convierten a ISO con la zona del navegador, que es la del
 * negocio: el backend guarda un instante absoluto, asi que la traduccion tiene
 * que pasar en el borde. Mandar "2026-08-25T15:00" sin zona haria que el
 * servidor lo interpretara en la suya y la cita saldria corrida cinco horas.
 */
function aInstante(fecha: string, hora: string): string | null {
  if (!fecha || !hora) return null;
  const d = new Date(`${fecha}T${hora}`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function leerFormulario(formData: FormData) {
  return {
    contactRef: String(formData.get("contactRef") ?? "").trim(),
    contactName: String(formData.get("contactName") ?? "").trim(),
    inviteeEmail: String(formData.get("inviteeEmail") ?? "").trim(),
    title: String(formData.get("title") ?? "").trim(),
    fecha: String(formData.get("fecha") ?? ""),
    hora: String(formData.get("hora") ?? ""),
    durationMin: String(formData.get("durationMin") ?? "30"),
    notes: String(formData.get("notes") ?? "").trim(),
    color: String(formData.get("color") ?? "").trim(),
  };
}

function validar(values: ReturnType<typeof leerFormulario>) {
  const fieldErrors: Record<string, string> = {};
  if (!values.contactRef) fieldErrors.contactRef = "Falta el telefono o el contacto";
  if (!values.title) fieldErrors.title = "Ponle un titulo a la cita";
  if (!values.fecha) fieldErrors.fecha = "Elige el dia";
  if (!values.hora) fieldErrors.hora = "Elige la hora";

  const startsAt = aInstante(values.fecha, values.hora);
  if (values.fecha && values.hora && !startsAt) {
    fieldErrors.fecha = "Esa fecha no existe";
  }
  return { fieldErrors, startsAt };
}

export async function scheduleAppointmentAction(
  businessId: string,
  _prev: AppointmentFormState,
  formData: FormData,
): Promise<AppointmentFormState> {
  const values = leerFormulario(formData);
  const { fieldErrors, startsAt } = validar(values);

  if (Object.keys(fieldErrors).length > 0) {
    return { fieldErrors, values };
  }

  const input: ScheduleInput = {
    contactRef: values.contactRef,
    contactName: values.contactName || undefined,
    title: values.title,
    startsAt: startsAt as string,
    durationMin: Number(values.durationMin) || 30,
    notes: values.notes || undefined,
    color: values.color || undefined,
    inviteeEmail: values.inviteeEmail || undefined,
  };

  try {
    await scheduleAppointment(businessId, input);
  } catch (e) {
    return {
      error: e instanceof BackendError ? e.message : "No se pudo agendar la cita.",
      values,
    };
  }

  revalidatePath(RUTA);
  return { savedAt: Date.now() };
}

/**
 * Guarda el detalle y, si cambio la hora, la mueve.
 *
 * Son dos llamadas a proposito: el backend valida la fecha solo al moverla.
 * Si solo cambia el titulo de una cita que ya empezo, no tiene que fallar.
 */
export async function saveAppointmentAction(
  businessId: string,
  appointmentId: string,
  startsAtOriginal: string,
  durationMinOriginal: number,
  _prev: AppointmentFormState,
  formData: FormData,
): Promise<AppointmentFormState> {
  const values = leerFormulario(formData);
  const { fieldErrors, startsAt } = validar(values);

  if (Object.keys(fieldErrors).length > 0) {
    return { fieldErrors, values };
  }

  const durationMin = Number(values.durationMin) || 30;
  const edit: EditAppointmentInput = {
    title: values.title,
    notes: values.notes || undefined,
    color: values.color || null,
    contactRef: values.contactRef,
    contactName: values.contactName || undefined,
    inviteeEmail: values.inviteeEmail || null,
  };

  try {
    await editAppointment(businessId, appointmentId, edit);

    const cambioHora =
      new Date(startsAt as string).getTime() !== new Date(startsAtOriginal).getTime() ||
      durationMin !== durationMinOriginal;
    if (cambioHora && startsAt) {
      await rescheduleAppointment(businessId, appointmentId, startsAt, durationMin);
    }
  } catch (e) {
    return {
      error: e instanceof BackendError ? e.message : "No se pudo guardar la cita.",
      values,
    };
  }

  revalidatePath(RUTA);
  return { savedAt: Date.now() };
}

export async function cancelAppointmentAction(businessId: string, appointmentId: string) {
  try {
    await cancelAppointment(businessId, appointmentId);
  } catch (e) {
    return {
      ok: false as const,
      message: e instanceof BackendError ? e.message : "No se pudo cancelar.",
    };
  }
  revalidatePath(RUTA);
  return { ok: true as const };
}

export async function markNoShowAction(businessId: string, appointmentId: string) {
  try {
    await markAppointmentNoShow(businessId, appointmentId);
  } catch (e) {
    return {
      ok: false as const,
      message: e instanceof BackendError ? e.message : "No se pudo marcar.",
    };
  }
  revalidatePath(RUTA);
  return { ok: true as const };
}
