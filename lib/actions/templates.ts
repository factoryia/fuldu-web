"use server";

import { revalidatePath } from "next/cache";

import {
  BackendError,
  connectMetaAccount,
  createTemplate,
  deleteTemplate,
  disconnectMetaAccount,
} from "@/lib/api";
import type { TemplateCategory } from "@/types";

const RUTA = "/plantillas";

export interface ConnectMetaState {
  /** La cuenta quedo conectada: lo usa quien la cambia desde un dialogo para cerrarlo. */
  ok?: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
  values?: Record<string, string>;
}

/**
 * Vincula la cuenta de Meta.
 *
 * El token no vuelve nunca en `values`: si el formulario se repinta con un
 * error, se vuelve a pedir. Es una credencial y no debe quedar dando vueltas
 * por el estado del cliente.
 */
export async function connectMetaAction(
  businessId: string,
  _prev: ConnectMetaState,
  formData: FormData,
): Promise<ConnectMetaState> {
  const values = {
    wabaId: String(formData.get("wabaId") ?? "").trim(),
    phoneNumberId: String(formData.get("phoneNumberId") ?? "").trim(),
  };
  const accessToken = String(formData.get("accessToken") ?? "").trim();

  const fieldErrors: Record<string, string> = {};
  if (!/^\d{5,32}$/.test(values.wabaId)) {
    fieldErrors.wabaId = "Son solo digitos, como aparece en el panel de Meta";
  }
  if (values.phoneNumberId && !/^\d{5,32}$/.test(values.phoneNumberId)) {
    fieldErrors.phoneNumberId = "Son solo digitos";
  }
  if (!accessToken) fieldErrors.accessToken = "Obligatorio";

  if (Object.keys(fieldErrors).length > 0) return { fieldErrors, values };

  try {
    await connectMetaAccount(businessId, { ...values, accessToken });
  } catch (e) {
    if (e instanceof BackendError) {
      // El backend prueba las credenciales antes de guardarlas, asi que un
      // 502 aqui casi siempre es un token invalido o caducado.
      if (e.status === 502) {
        return {
          fieldErrors: { accessToken: "Meta rechazo estas credenciales. Revisa el token y la WABA." },
          values,
        };
      }
      return { error: e.message, values };
    }
    return { error: "Error inesperado al conectar con Meta.", values };
  }

  revalidatePath(RUTA);
  return { ok: true };
}

export async function disconnectMetaAction(businessId: string) {
  await disconnectMetaAccount(businessId);
  revalidatePath(RUTA);
}

export interface CreateTemplateState {
  error?: string;
  fieldErrors?: Record<string, string>;
  values?: Record<string, string>;
  createdName?: string;
}

/** Cuenta los parametros por el indice mayor, igual que el backend. */
function contarParametros(body: string) {
  let mayor = 0;
  for (const m of body.matchAll(/\{\{(\d+)\}\}/g)) {
    mayor = Math.max(mayor, Number(m[1]));
  }
  return mayor;
}

export async function createTemplateAction(
  businessId: string,
  _prev: CreateTemplateState,
  formData: FormData,
): Promise<CreateTemplateState> {
  const values = {
    name: String(formData.get("name") ?? "").trim(),
    category: String(formData.get("category") ?? "UTILITY"),
    language: String(formData.get("language") ?? "es").trim(),
    body: String(formData.get("body") ?? "").trim(),
  };

  const parametros = contarParametros(values.body);
  const examples = Array.from({ length: parametros }, (_, i) =>
    String(formData.get(`example-${i + 1}`) ?? "").trim(),
  );

  const fieldErrors: Record<string, string> = {};
  if (!/^[a-z0-9_]{1,512}$/.test(values.name)) {
    fieldErrors.name = "Solo minusculas, numeros y guiones bajos";
  }
  if (!values.body) fieldErrors.body = "Obligatorio";
  if (values.body.length > 1024) fieldErrors.body = "Maximo 1024 caracteres";
  if (examples.some((e) => !e)) {
    fieldErrors.body = "Rellena un ejemplo por cada parametro: Meta los exige para revisarla";
  }

  if (Object.keys(fieldErrors).length > 0) return { fieldErrors, values };

  try {
    await createTemplate(businessId, {
      name: values.name,
      category: values.category as TemplateCategory,
      language: values.language,
      body: values.body,
      examples,
    });
  } catch (e) {
    if (e instanceof BackendError) {
      // Meta responde 400 con el motivo real (nombre repetido, categoria que
      // no encaja con el texto...). Repetirlo tal cual es mas util que
      // taparlo: es lo unico que dice que corregir.
      return { error: e.message, values };
    }
    return { error: "Error inesperado al crear la plantilla.", values };
  }

  revalidatePath(RUTA);
  return { createdName: values.name };
}

export async function deleteTemplateAction(businessId: string, name: string) {
  await deleteTemplate(businessId, name);
  revalidatePath(RUTA);
}
