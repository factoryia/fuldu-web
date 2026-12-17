"use server";

import { revalidatePath } from "next/cache";

import {
  applyInventoryImport,
  BackendError,
  getInventoryImportReport,
  inspectInventoryImport,
  previewInventoryImport,
  revertInventoryImport,
} from "@/lib/api";
import type {
  EstructuraDelExcel,
  MapeoDeImportacion,
  PlanDeImportacion,
  RegistroDeImportacion,
  ReversionDeImportacion,
} from "@/types";

const RUTAS = [
  "/admin/inventario",
  "/admin/inventario/importaciones",
  "/admin/inventario/ubicaciones",
  "/admin/productos",
  "/admin",
];

/** @param code PLAN_DISTINTO o STOCK_CAMBIADO: hay que revisar otra vez; FUENTE_EXTERNA: el stock es de Lucia */
export type Resultado<T> = { ok: true; valor: T } | { ok: false; message: string; code?: string };

function fallo<T>(e: unknown, porDefecto: string): Resultado<T> {
  if (e instanceof BackendError) return { ok: false, message: e.message, code: e.code };
  return { ok: false, message: porDefecto };
}

function archivo(formData: FormData): File | string {
  const f = formData.get("file");
  if (!(f instanceof File) || f.size === 0) return "Elige el Excel de existencias.";
  if (!/\.xlsx?$/i.test(f.name)) return "El archivo tiene que ser un Excel (.xlsx o .xls).";
  return f;
}

function mapeo(formData: FormData): MapeoDeImportacion {
  return JSON.parse(String(formData.get("mapping") ?? "{}")) as MapeoDeImportacion;
}

/** 1. Las columnas del Excel y lo que se propone para cada una. */
export async function inspeccionarExcelAction(
  businessId: string,
  formData: FormData,
): Promise<Resultado<EstructuraDelExcel>> {
  const f = archivo(formData);
  if (typeof f === "string") return { ok: false, message: f };
  try {
    return { ok: true, valor: await inspectInventoryImport(businessId, f) };
  } catch (e) {
    return fallo(e, "No se pudo leer el Excel. Intenta de nuevo.");
  }
}

/** 2. Lo que haria la importacion con ese mapeo. No escribe nada. */
export async function revisarImportacionAction(
  businessId: string,
  formData: FormData,
): Promise<Resultado<PlanDeImportacion>> {
  const f = archivo(formData);
  if (typeof f === "string") return { ok: false, message: f };
  try {
    return { ok: true, valor: await previewInventoryImport(businessId, f, mapeo(formData)) };
  } catch (e) {
    return fallo(e, "No se pudo revisar el Excel. Intenta de nuevo.");
  }
}

/** 3. Importa lo revisado. La llave la genera la pantalla: un doble clic no importa dos veces. */
export async function aplicarImportacionAction(
  businessId: string,
  formData: FormData,
): Promise<Resultado<RegistroDeImportacion>> {
  const f = archivo(formData);
  if (typeof f === "string") return { ok: false, message: f };
  const plan = String(formData.get("plan") ?? "");
  const llave = String(formData.get("llave") ?? "");
  if (!plan || !llave) return { ok: false, message: "Revisa el archivo antes de importarlo." };
  try {
    const valor = await applyInventoryImport(businessId, f, mapeo(formData), plan, llave);
    for (const r of RUTAS) revalidatePath(r);
    return { ok: true, valor };
  } catch (e) {
    return fallo(e, "No se pudo importar el Excel. Intenta de nuevo.");
  }
}

export async function revertirImportacionAction(
  businessId: string,
  id: string,
): Promise<Resultado<ReversionDeImportacion>> {
  try {
    const valor = await revertInventoryImport(businessId, id);
    for (const r of RUTAS) revalidatePath(r);
    return { ok: true, valor };
  } catch (e) {
    return fallo(e, "No se pudo revertir la importacion. Intenta de nuevo.");
  }
}

export async function reporteDeImportacionAction(businessId: string, id: string): Promise<Resultado<string>> {
  try {
    return { ok: true, valor: await getInventoryImportReport(businessId, id) };
  } catch (e) {
    return fallo(e, "No se pudo descargar el reporte.");
  }
}
