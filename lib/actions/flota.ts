"use server";

import { revalidatePath } from "next/cache";

import {
  addDocumentoDeFlota,
  BackendError,
  deleteDocumentoDeFlota,
  getArchivoDeFlota,
  getDocumentosDeFlota,
  saveFichaDeFlota,
} from "@/lib/api";
import type { ConductorInput, DocumentoDeFlota, DuenoDeDocumento, VehiculoInput } from "@/types";

/** Los permisos y las reglas los aplica el backend; sus mensajes se muestran tal cual. */
export type ResultadoDeFlota<T = undefined> = { ok: true; datos: T } | { ok: false; message: string };

async function intentar<T>(porDefecto: string, tarea: () => Promise<T>): Promise<ResultadoDeFlota<T>> {
  try {
    return { ok: true, datos: await tarea() };
  } catch (e) {
    return { ok: false, message: e instanceof BackendError ? e.message : porDefecto };
  }
}

export async function saveFichaAction(
  businessId: string,
  dueno: DuenoDeDocumento,
  id: string | null,
  ficha: VehiculoInput | ConductorInput,
): Promise<ResultadoDeFlota<{ id: string }>> {
  const r = await intentar("No se pudo guardar.", async () => ({
    id: (await saveFichaDeFlota(businessId, dueno, id, ficha)).id,
  }));
  if (r.ok) revalidatePath("/flota", "layout");
  return r;
}

export async function getDocumentosAction(
  businessId: string,
  dueno: DuenoDeDocumento,
  id: string,
): Promise<ResultadoDeFlota<DocumentoDeFlota[]>> {
  return intentar("No se pudieron cargar los documentos.", () => getDocumentosDeFlota(businessId, dueno, id));
}

export async function addDocumentoAction(
  businessId: string,
  dueno: DuenoDeDocumento,
  id: string,
  datos: FormData,
): Promise<ResultadoDeFlota<DocumentoDeFlota>> {
  // Un campo vacio no es una fecha ni un archivo: no se manda.
  const limpio = new FormData();
  for (const [campo, valor] of datos) {
    if (typeof valor === "string" ? valor.trim() : valor.size > 0) limpio.append(campo, valor);
  }
  const r = await intentar("No se pudo guardar el documento.", () =>
    addDocumentoDeFlota(businessId, dueno, id, limpio),
  );
  if (r.ok) revalidatePath("/flota", "layout");
  return r;
}

export async function getArchivoAction(
  businessId: string,
  dueno: DuenoDeDocumento,
  documentoId: string,
): Promise<ResultadoDeFlota<{ url: string }>> {
  return intentar("No se pudo abrir el archivo.", () => getArchivoDeFlota(businessId, dueno, documentoId));
}

export async function deleteDocumentoAction(
  businessId: string,
  dueno: DuenoDeDocumento,
  documentoId: string,
): Promise<ResultadoDeFlota<void>> {
  const r = await intentar("No se pudo quitar el documento.", () =>
    deleteDocumentoDeFlota(businessId, dueno, documentoId),
  );
  if (r.ok) revalidatePath("/flota", "layout");
  return r;
}
