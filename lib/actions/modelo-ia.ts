"use server";

import { revalidatePath } from "next/cache";

import {
  BackendError,
  borrarModeloDeIa,
  encenderModeloDeIa,
  probarModeloDeIa,
  saveModeloDeIa,
} from "@/lib/api";
import type { PruebaDeModelo } from "@/types";

export interface ModeloState {
  error?: string;
  guardadoAt?: number;
  prueba?: PruebaDeModelo;
}

function leer(formData: FormData) {
  return {
    baseUrl: String(formData.get("baseUrl") ?? "").trim(),
    apiKey: String(formData.get("apiKey") ?? "").trim(),
    modelo: String(formData.get("modelo") ?? "").trim(),
  };
}

/**
 * Prueba la configuracion SIN guardarla.
 *
 * Es lo primero que se ofrece y no lo ultimo: descubrir que la direccion
 * estaba mal cuando ya la usa un cliente, y con su mensaje sin contestar de
 * por medio, es tarde.
 */
export async function probarModeloAction(
  businessId: string,
  _prev: ModeloState,
  formData: FormData,
): Promise<ModeloState> {
  const datos = leer(formData);
  if (!datos.baseUrl || !datos.modelo) {
    return { error: "Escribe la direccion del servidor y el nombre del modelo." };
  }

  try {
    return { prueba: await probarModeloDeIa(businessId, datos) };
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo probar. Intenta de nuevo." };
  }
}

export async function guardarModeloAction(
  businessId: string,
  _prev: ModeloState,
  formData: FormData,
): Promise<ModeloState> {
  const datos = leer(formData);
  if (!datos.baseUrl || !datos.modelo) {
    return { error: "Escribe la direccion del servidor y el nombre del modelo." };
  }

  try {
    await saveModeloDeIa(businessId, datos);
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo guardar. Intenta de nuevo." };
  }

  revalidatePath("/ajustes/modelo");
  return { guardadoAt: Date.now() };
}

/** Apagar devuelve al modelo de mezzi sin perder lo configurado. */
export async function encenderModeloAction(
  businessId: string,
  activo: boolean,
): Promise<ModeloState> {
  try {
    await encenderModeloDeIa(businessId, activo);
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo cambiar. Intenta de nuevo." };
  }
  revalidatePath("/ajustes/modelo");
  return { guardadoAt: Date.now() };
}

export async function borrarModeloAction(businessId: string): Promise<ModeloState> {
  try {
    await borrarModeloDeIa(businessId);
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo quitar. Intenta de nuevo." };
  }
  revalidatePath("/ajustes/modelo");
  return { guardadoAt: Date.now() };
}
