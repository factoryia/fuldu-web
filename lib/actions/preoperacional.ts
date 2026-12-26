"use server";

import { revalidatePath } from "next/cache";

import {
  BackendError,
  crearEnlaceDePreoperacional,
  deleteEnlaceDePreoperacional,
  hacerPreoperacional,
  hacerPreoperacionalPorEnlace,
} from "@/lib/api";
import type { ResultadoDeFlota } from "@/lib/actions/flota";
import type { EnlaceDePreoperacional, EnlaceDePreoperacionalInput } from "@/types";

async function intentar<T>(porDefecto: string, tarea: () => Promise<T>): Promise<ResultadoDeFlota<T>> {
  try {
    return { ok: true, datos: await tarea() };
  } catch (e) {
    return { ok: false, message: e instanceof BackendError ? e.message : porDefecto };
  }
}

export async function hacerPreoperacionalAction(businessId: string, datos: FormData): Promise<ResultadoDeFlota<{ id: string }>> {
  const r = await intentar("No se pudo guardar el preoperacional.", () => hacerPreoperacional(businessId, datos));
  if (r.ok) revalidatePath("/flota", "layout");
  return r;
}

export async function crearEnlaceAction(
  businessId: string,
  datos: EnlaceDePreoperacionalInput,
): Promise<ResultadoDeFlota<EnlaceDePreoperacional>> {
  const r = await intentar("No se pudo crear el enlace.", () => crearEnlaceDePreoperacional(businessId, datos));
  if (r.ok) revalidatePath("/flota/preoperacionales");
  return r;
}

export async function deleteEnlaceAction(businessId: string, id: string): Promise<ResultadoDeFlota<void>> {
  const r = await intentar("No se pudo anular el enlace.", () => deleteEnlaceDePreoperacional(businessId, id));
  if (r.ok) revalidatePath("/flota/preoperacionales");
  return r;
}

/** Sin sesion: la llama quien abrio el enlace. */
export async function enviarPorEnlaceAction(token: string, datos: FormData): Promise<ResultadoDeFlota<void>> {
  return intentar("No se pudo enviar la inspección.", () => hacerPreoperacionalPorEnlace(token, datos));
}
