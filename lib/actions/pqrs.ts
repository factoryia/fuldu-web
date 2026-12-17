"use server";

import { revalidatePath } from "next/cache";

import {
  BackendError,
  applyPqrsModuleSuggestions,
  attachPqrsEmail,
  changePqrsStatus,
  createPqrsModule,
  deletePqrsModule,
  listPqrsAttachments,
  registerPqrsCase,
  updatePqrsModule,
  type RegisterPqrsInput,
  resendPqrsNotification,
} from "@/lib/api";
import type { Message, PqrsReporter, PqrsStatus, PqrsType } from "@/types";

const RUTA = "/pqrs";

/**
 * Los minimos que exige PqrsCase en el backend.
 *
 * Se repiten aqui a proposito. El backend sigue siendo la autoridad y rechaza
 * igual lo que no cumpla; lo que gana comprobarlo antes es DONDE se lee el
 * error. Los mensajes del dominio estan escritos para el modelo de IA
 * -"preguntale al cliente que le cuente en detalle que paso"-, que es justo lo
 * que no se le puede decir a quien esta tecleando el caso a mano en el panel,
 * y ademas salen en el aviso de arriba en vez de bajo el campo que falla.
 *
 * Si cambian alla, cambian aqui: son dos numeros, y el precio de que se
 * desincronicen es un mensaje de mas, no un caso mal guardado.
 */
const MINIMO_ASUNTO = 5;
const MINIMO_DESCRIPCION = 10;

export interface PqrsFormState {
  error?: string;
  fieldErrors?: Record<string, string>;
  values?: Record<string, string>;
  savedAt?: number;
  /** El ticket que acaba de salir, para poder decirselo a quien lo registro. */
  ticket?: string;
}

export async function registerPqrsAction(
  businessId: string,
  _prev: PqrsFormState,
  formData: FormData,
): Promise<PqrsFormState> {
  const values = {
    type: String(formData.get("type") ?? ""),
    reporter: String(formData.get("reporter") ?? "CLIENTE"),
    moduleKey: String(formData.get("moduleKey") ?? ""),
    customerName: String(formData.get("customerName") ?? "").trim(),
    customerEmail: String(formData.get("customerEmail") ?? "").trim(),
    customerPhone: String(formData.get("customerPhone") ?? "").trim(),
    customerCity: String(formData.get("customerCity") ?? "").trim(),
    subject: String(formData.get("subject") ?? "").trim(),
    description: String(formData.get("description") ?? "").trim(),
  };

  const fieldErrors: Record<string, string> = {};
  if (!values.type) fieldErrors.type = "Elige de que tipo es";
  // El telefono se pide tambien aqui, y por el mismo motivo que en el chat: es
  // lo unico que reencuentra el ticket cuando el cliente responde despues.
  if (!values.customerPhone) fieldErrors.customerPhone = "Falta el telefono de quien reporta";

  // Los mensajes dicen la regla, no lo que falta. "Falta el asunto" delante de
  // un campo vacio se entiende; delante de un campo con tres letras escritas,
  // no: quien lo ve cree que no se guardo y vuelve a escribir lo mismo.
  if (!values.subject) {
    fieldErrors.subject = "Falta el asunto.";
  } else if (values.subject.length < MINIMO_ASUNTO) {
    fieldErrors.subject = `El asunto debe tener al menos ${MINIMO_ASUNTO} caracteres.`;
  }

  if (!values.description) {
    fieldErrors.description = "Falta la descripcion: cuenta que paso.";
  } else if (values.description.length < MINIMO_DESCRIPCION) {
    fieldErrors.description =
      `La descripcion debe tener al menos ${MINIMO_DESCRIPCION} caracteres.`;
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { fieldErrors, values };
  }

  const input: RegisterPqrsInput = {
    type: values.type as PqrsType,
    reporter: values.reporter as PqrsReporter,
    moduleKey: values.moduleKey || undefined,
    customerName: values.customerName || undefined,
    customerEmail: values.customerEmail || undefined,
    customerPhone: values.customerPhone,
    customerCity: values.customerCity || undefined,
    subject: values.subject,
    description: values.description,
    source: "PRESENCIAL",
  };

  let ticket: string;
  try {
    ticket = (await registerPqrsCase(businessId, input)).ticketNumber;
  } catch (e) {
    // El backend escribe sus mensajes para que se lean ("un caso de
    // Facturacion necesita el correo del cliente"), asi que se muestran tal
    // cual en vez de traducirlos a un texto generico.
    return {
      error: e instanceof BackendError ? e.message : "No se pudo registrar el caso.",
      values,
    };
  }

  revalidatePath(RUTA);
  return { savedAt: Date.now(), ticket };
}

export async function changePqrsStatusAction(
  businessId: string,
  caseId: string,
  status: PqrsStatus,
) {
  try {
    await changePqrsStatus(businessId, caseId, status);
  } catch (e) {
    return {
      ok: false as const,
      message: e instanceof BackendError ? e.message : "No se pudo cambiar el estado.",
    };
  }
  revalidatePath(RUTA);
  return { ok: true as const };
}

/** Vuelve a mandar al area el correo del caso. Si no sale, dice por que. */
export async function resendPqrsNotificationAction(businessId: string, caseId: string) {
  try {
    await resendPqrsNotification(businessId, caseId);
  } catch (e) {
    return {
      ok: false as const,
      message: e instanceof BackendError ? e.message : "No se pudo reenviar el correo.",
    };
  }
  return { ok: true as const };
}

export async function attachPqrsEmailAction(
  businessId: string,
  caseId: string,
  email: string,
) {
  try {
    await attachPqrsEmail(businessId, caseId, email);
  } catch (e) {
    return {
      ok: false as const,
      message: e instanceof BackendError ? e.message : "No se pudo guardar el correo.",
    };
  }
  revalidatePath(RUTA);
  return { ok: true as const };
}

/**
 * Los archivos que el cliente mando en el chat del que salio el caso.
 *
 * Se piden cuando alguien abre el detalle y no al pintar la lista: las URLs
 * caducan a los minutos, y firmarlas para doscientos casos que nadie va a
 * abrir seria trabajo tirado y enlaces muertos.
 */
export async function pqrsAttachmentsAction(
  businessId: string,
  caseId: string,
): Promise<{ files?: Message[]; error?: string }> {
  try {
    return { files: await listPqrsAttachments(businessId, caseId) };
  } catch (e) {
    return {
      error: e instanceof BackendError ? e.message : "No se pudieron cargar los archivos.",
    };
  }
}

// ---------- Modulos ----------

export async function createPqrsModuleAction(
  businessId: string,
  label: string,
  requiresEmail: boolean,
) {
  try {
    await createPqrsModule(businessId, { label, requiresEmail });
  } catch (e) {
    return {
      ok: false as const,
      message: e instanceof BackendError ? e.message : "No se pudo crear el area.",
    };
  }
  revalidatePath(RUTA);
  return { ok: true as const };
}

export async function updatePqrsModuleAction(
  businessId: string,
  moduleId: string,
  input: { label: string; requiresEmail: boolean; sortOrder: number },
) {
  try {
    await updatePqrsModule(businessId, moduleId, input);
  } catch (e) {
    return {
      ok: false as const,
      message: e instanceof BackendError ? e.message : "No se pudo guardar el area.",
    };
  }
  revalidatePath(RUTA);
  return { ok: true as const };
}

export async function deletePqrsModuleAction(businessId: string, moduleId: string) {
  try {
    await deletePqrsModule(businessId, moduleId);
  } catch (e) {
    return {
      ok: false as const,
      message: e instanceof BackendError ? e.message : "No se pudo borrar el area.",
    };
  }
  revalidatePath(RUTA);
  return { ok: true as const };
}

export async function applyPqrsSuggestionsAction(businessId: string) {
  try {
    const creados = await applyPqrsModuleSuggestions(businessId);
    revalidatePath(RUTA);
    return { ok: true as const, creados: creados.length };
  } catch (e) {
    return {
      ok: false as const,
      message: e instanceof BackendError ? e.message : "No se pudieron cargar las areas.",
    };
  }
}
