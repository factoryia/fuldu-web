"use server";

import { revalidatePath } from "next/cache";

import {
  BackendError,
  cancelarServicio,
  deleteMensual,
  finalizarServicio,
  hacerPreoperacionalDeServicio,
  iniciarServicio,
  regenerarMensual,
  revisarMensual,
  revisarServicio,
  saveMensual,
  saveServicio,
} from "@/lib/api";
import type { ResultadoDeFlota } from "@/lib/actions/flota";
import type { AsignacionMensualInput, CierreInput, PuntoDeRevision, ServicioInput } from "@/types";

/** Los permisos y las reglas los aplica el backend; sus mensajes se muestran tal cual. */
async function intentar<T>(porDefecto: string, tarea: () => Promise<T>): Promise<ResultadoDeFlota<T>> {
  try {
    return { ok: true, datos: await tarea() };
  } catch (e) {
    return { ok: false, message: e instanceof BackendError ? e.message : porDefecto };
  }
}

async function cambiar<T>(porDefecto: string, tarea: () => Promise<T>): Promise<ResultadoDeFlota<T>> {
  const r = await intentar(porDefecto, tarea);
  if (r.ok) revalidatePath("/flota", "layout");
  return r;
}

export async function saveServicioAction(businessId: string, id: string | null, datos: ServicioInput) {
  return cambiar("No se pudo guardar el servicio.", async () => ({ numero: (await saveServicio(businessId, id, datos)).numero }));
}

export async function revisarServicioAction(
  businessId: string,
  id: string | null,
  datos: Pick<ServicioInput, "contratoId" | "fecha" | "horaSalida" | "horaFin" | "vehiculoId" | "conductorId">,
): Promise<ResultadoDeFlota<PuntoDeRevision[]>> {
  return intentar("No se pudo revisar la asignación.", () => revisarServicio(businessId, id, datos));
}

export async function cancelarServicioAction(businessId: string, id: string): Promise<ResultadoDeFlota<void>> {
  return cambiar("No se pudo cancelar el servicio.", () => cancelarServicio(businessId, id));
}

export async function iniciarServicioAction(
  businessId: string,
  id: string,
  datos: Parameters<typeof iniciarServicio>[2],
): Promise<ResultadoDeFlota<void>> {
  return cambiar("No se pudo iniciar el servicio.", async () => {
    await iniciarServicio(businessId, id, datos);
  });
}

export async function preoperacionalDeServicioAction(
  businessId: string,
  id: string,
  datos: FormData,
): Promise<ResultadoDeFlota<void>> {
  return cambiar("No se pudo guardar el preoperacional.", async () => {
    await hacerPreoperacionalDeServicio(businessId, id, datos);
  });
}

export async function finalizarServicioAction(
  businessId: string,
  id: string,
  datos: CierreInput,
  firma: Blob,
): Promise<ResultadoDeFlota<void>> {
  const cuerpo = new FormData();
  cuerpo.append("datos", JSON.stringify(datos));
  cuerpo.append("firma", firma, "firma.png");
  return cambiar("No se pudo finalizar el servicio.", async () => {
    await finalizarServicio(businessId, id, cuerpo);
  });
}

export async function saveMensualAction(businessId: string, id: string | null, datos: AsignacionMensualInput) {
  return cambiar("No se pudo guardar la asignación.", () => saveMensual(businessId, id, datos));
}

export async function revisarMensualAction(
  businessId: string,
  id: string | null,
  datos: AsignacionMensualInput,
): Promise<ResultadoDeFlota<PuntoDeRevision[]>> {
  return intentar("No se pudo revisar la asignación.", () => revisarMensual(businessId, id, datos));
}

export async function regenerarMensualAction(businessId: string, id: string) {
  return cambiar("No se pudieron generar los servicios.", () => regenerarMensual(businessId, id));
}

export async function deleteMensualAction(businessId: string, id: string) {
  return cambiar("No se pudo quitar la asignación.", () => deleteMensual(businessId, id));
}
