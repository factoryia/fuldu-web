"use server";

import { revalidatePath } from "next/cache";

import {
  BackendError,
  buscarCandidatosKitsLucia,
  confirmarKitsLucia,
  descartarKitsLucia,
  getImportacionKitsLucia,
  previsualizarKitsLucia,
} from "@/lib/api";
import type { CandidatoKit, EleccionesKits, ImportacionKits } from "@/lib/kits-lucia";

export type ResultadoKits<T> = { ok: true; valor: T } | { ok: false; message: string };

const RUTA = "/admin/productos/lucia";

function fallo<T>(e: unknown, porDefecto: string): ResultadoKits<T> {
  return { ok: false, message: e instanceof BackendError ? e.message : porDefecto };
}

/** Sube el reporte de kits de Lucia y devuelve la vista previa. No cambia ningun kit. */
export async function previsualizarKitsAction(
  businessId: string,
  datos: FormData,
): Promise<ResultadoKits<ImportacionKits>> {
  const archivo = datos.get("file");
  const empresa = String(datos.get("empresa") ?? "").trim();
  if (!(archivo instanceof File) || archivo.size === 0) {
    return { ok: false, message: "Elige el reporte Listado de Combos/Kits de Lucia (.xlsx)." };
  }
  if (!/^\d{1,18}$/.test(empresa)) {
    return { ok: false, message: "Escribe el numero de la empresa en Lucia (el de The Body Shop es 4)." };
  }
  try {
    return { ok: true, valor: await previsualizarKitsLucia(businessId, archivo, empresa) };
  } catch (e) {
    return fallo(e, "No se pudo leer el reporte de kits de Lucia");
  }
}

export async function importacionDeKitsAction(
  businessId: string,
  importId: string,
): Promise<ResultadoKits<ImportacionKits>> {
  try {
    return { ok: true, valor: await getImportacionKitsLucia(businessId, importId) };
  } catch (e) {
    return fallo(e, "No se pudo cargar la importacion de kits");
  }
}

/** Confirma con las elecciones a mano: se aplica todo junto, una sola vez. */
export async function confirmarKitsAction(
  businessId: string,
  importId: string,
  elecciones: EleccionesKits,
): Promise<ResultadoKits<ImportacionKits>> {
  try {
    const valor = await confirmarKitsLucia(businessId, importId, elecciones);
    revalidatePath(RUTA);
    revalidatePath("/admin/productos");
    return { ok: true, valor };
  } catch (e) {
    return fallo(e, "No se pudo aplicar la importacion de kits");
  }
}

export async function descartarKitsAction(businessId: string, importId: string): Promise<ResultadoKits<null>> {
  try {
    await descartarKitsLucia(businessId, importId);
    revalidatePath(RUTA);
    return { ok: true, valor: null };
  } catch (e) {
    return fallo(e, "No se pudo descartar la vista previa");
  }
}

/** Productos vinculados con Lucia para elegir a mano (codigo, codigo de barras, nombre o id). */
export async function candidatosDeKitsAction(
  businessId: string,
  empresa: string,
  q: string,
): Promise<ResultadoKits<CandidatoKit[]>> {
  if (q.trim().length < 2) return { ok: true, valor: [] };
  try {
    return { ok: true, valor: await buscarCandidatosKitsLucia(businessId, empresa, q.trim()) };
  } catch (e) {
    return fallo(e, "No se pudieron buscar productos");
  }
}
