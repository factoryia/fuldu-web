"use server";

import { revalidatePath } from "next/cache";

import {
  BackendError,
  createVacancy,
  deleteVacancy,
  updateVacancy,
  updateVacancyCount,
  type VacancyInput,
} from "@/lib/api";

const RUTA = "/vacantes";

export interface VacancyFormState {
  error?: string;
  fieldErrors?: Record<string, string>;
  values?: Record<string, string>;
  savedAt?: number;
}

/**
 * Los minimos que exige Vacancy en el backend.
 *
 * Se repiten aqui a proposito. El backend sigue siendo la autoridad y rechaza
 * igual lo que no cumpla; lo que gana comprobarlo antes es DONDE se lee el
 * error: bajo el campo que falla, y no en un aviso generico arriba del
 * formulario. Son tres campos no vacios y un entero desde cero; el precio de
 * que se desincronicen es un mensaje de mas, no una vacante mal guardada.
 */
function validar(formData: FormData): {
  values: Record<string, string>;
  fieldErrors: Record<string, string>;
  input: VacancyInput;
} {
  const values = {
    city: String(formData.get("city") ?? "").trim(),
    branch: String(formData.get("branch") ?? "").trim(),
    vacancyName: String(formData.get("vacancyName") ?? "").trim(),
    vacancyCount: String(formData.get("vacancyCount") ?? "").trim(),
  };

  const fieldErrors: Record<string, string> = {};
  if (!values.city) fieldErrors.city = "Falta la ciudad.";
  if (!values.branch) fieldErrors.branch = "Falta la sede.";
  if (!values.vacancyName) fieldErrors.vacancyName = "Falta el nombre de la vacante.";

  // Se parsea aqui y no con Number(input.value) en el cliente: el campo llega
  // como texto y "2.5" o "" pasarian de largo hasta reventar en el backend.
  const count = Number(values.vacancyCount);
  if (!values.vacancyCount || !Number.isInteger(count) || count < 0) {
    fieldErrors.vacancyCount = "El numero de vacantes debe ser un entero de 0 en adelante.";
  }

  return {
    values,
    fieldErrors,
    input: {
      city: values.city,
      branch: values.branch,
      vacancyName: values.vacancyName,
      vacancyCount: count,
    },
  };
}

export async function createVacancyAction(
  businessId: string,
  _prev: VacancyFormState,
  formData: FormData,
): Promise<VacancyFormState> {
  const { values, fieldErrors, input } = validar(formData);
  if (Object.keys(fieldErrors).length > 0) {
    return { fieldErrors, values };
  }

  try {
    await createVacancy(businessId, input);
  } catch (e) {
    // El backend escribe sus mensajes para que se lean -"ya existe esa vacante
    // en esa sede"-, asi que se muestran tal cual en vez de traducirlos a un
    // texto generico.
    return {
      error: e instanceof BackendError ? e.message : "No se pudo publicar la vacante.",
      values,
    };
  }

  revalidatePath(RUTA);
  return { savedAt: Date.now() };
}

export async function updateVacancyAction(
  businessId: string,
  vacancyId: string,
  _prev: VacancyFormState,
  formData: FormData,
): Promise<VacancyFormState> {
  const { values, fieldErrors, input } = validar(formData);
  if (Object.keys(fieldErrors).length > 0) {
    return { fieldErrors, values };
  }

  try {
    await updateVacancy(businessId, vacancyId, input);
  } catch (e) {
    return {
      error: e instanceof BackendError ? e.message : "No se pudo guardar la vacante.",
      values,
    };
  }

  revalidatePath(RUTA);
  return { savedAt: Date.now() };
}

export async function updateVacancyCountAction(
  businessId: string,
  vacancyId: string,
  vacancyCount: number,
) {
  // El +/- de la lista manda el numero ya calculado, pero calculado desde el
  // cliente: se re-valida aqui porque un doble clic rapido sobre el menos
  // puede pedir un -1 que el backend rechazaria con un mensaje pensado para
  // otro publico.
  if (!Number.isInteger(vacancyCount) || vacancyCount < 0) {
    return {
      ok: false as const,
      message: "El numero de vacantes debe ser un entero de 0 en adelante.",
    };
  }

  try {
    await updateVacancyCount(businessId, vacancyId, vacancyCount);
  } catch (e) {
    return {
      ok: false as const,
      message: e instanceof BackendError ? e.message : "No se pudo actualizar el numero.",
    };
  }
  revalidatePath(RUTA);
  return { ok: true as const };
}

export async function deleteVacancyAction(businessId: string, vacancyId: string) {
  try {
    await deleteVacancy(businessId, vacancyId);
  } catch (e) {
    return {
      ok: false as const,
      message: e instanceof BackendError ? e.message : "No se pudo borrar la vacante.",
    };
  }
  revalidatePath(RUTA);
  return { ok: true as const };
}
