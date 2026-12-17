"use server";

import { revalidatePath } from "next/cache";

import {
  BackendError,
  createBranch,
  deleteBranch,
  importBranches,
  updateBranch,
} from "@/lib/api";
import { completarLink } from "@/lib/sedes";
import type { BranchInput } from "@/types";

const RUTA = "/sedes";

/** El tope del backend por importacion. Ninguna cadena tiene tantas sedes; un archivo equivocado si. */
const MAXIMO_IMPORTACION = 500;

export type SedeResult =
  | { ok: true }
  | { ok: false; message: string; fieldErrors?: Partial<Record<"city" | "name", string>> };

/**
 * Limpia lo que llega del cliente antes de mandarlo.
 *
 * El formulario y el CSV ya normalizan, pero esto es un endpoint publico del
 * servidor de Next: se re-aplica aqui para que nada raro (barrios vacios, un
 * link sin https, un campo que no es texto) llegue al backend con nuestro
 * nombre. El backend sigue siendo la autoridad sobre repetidos.
 */
function limpiar(input: BranchInput): BranchInput {
  const texto = (v: unknown) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim() : "");
  const opcional = (v: unknown) => texto(v) || null;
  const barrios = Array.isArray(input.neighborhoods)
    ? input.neighborhoods.map(texto).filter(Boolean)
    : [];
  const deliveryUrl = completarLink(texto(input.deliveryUrl));
  const delivers = input.delivers === true;

  return {
    city: texto(input.city),
    name: texto(input.name),
    address: opcional(input.address),
    neighborhoods: barrios,
    main: input.main === true,
    phone: opcional(input.phone),
    mapUrl: completarLink(texto(input.mapUrl)),
    delivers,
    // Un link de domicilio en una sede que no despacha confunde al agente:
    // se descarta en vez de guardarlo escondido.
    deliveryUrl: delivers ? deliveryUrl : null,
    // Las notas son un parrafo: se conservan los saltos de linea.
    notes: typeof input.notes === "string" && input.notes.trim() ? input.notes.trim() : null,
  };
}

function faltantes(sede: BranchInput) {
  const errores: Partial<Record<"city" | "name", string>> = {};
  if (!sede.city) errores.city = "Falta la ciudad.";
  if (!sede.name) errores.name = "Falta el nombre de la sede.";
  return errores;
}

export async function saveBranchAction(
  businessId: string,
  branchId: string | null,
  input: BranchInput,
): Promise<SedeResult> {
  const sede = limpiar(input);
  const fieldErrors = faltantes(sede);
  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, message: "Revisa los campos marcados.", fieldErrors };
  }

  try {
    if (branchId) await updateBranch(businessId, branchId, sede);
    else await createBranch(businessId, sede);
  } catch (e) {
    // El backend escribe sus mensajes para leerse ("ya existe una sede con ese
    // nombre en esa ciudad"): se muestran tal cual.
    return {
      ok: false,
      message: e instanceof BackendError ? e.message : "No se pudo guardar la sede.",
    };
  }

  revalidatePath(RUTA);
  return { ok: true };
}

export async function deleteBranchAction(businessId: string, branchId: string): Promise<SedeResult> {
  try {
    await deleteBranch(businessId, branchId);
  } catch (e) {
    return {
      ok: false,
      message: e instanceof BackendError ? e.message : "No se pudo borrar la sede.",
    };
  }
  revalidatePath(RUTA);
  return { ok: true };
}

export type ImportResult =
  | { ok: true; created: number; updated: number }
  | { ok: false; message: string };

export async function importBranchesAction(
  businessId: string,
  input: BranchInput[],
): Promise<ImportResult> {
  if (!Array.isArray(input) || input.length === 0) {
    return { ok: false, message: "No hay sedes para importar." };
  }
  if (input.length > MAXIMO_IMPORTACION) {
    return {
      ok: false,
      message: `Son ${input.length} sedes; se pueden importar hasta ${MAXIMO_IMPORTACION} de una vez.`,
    };
  }

  const sedes = input.map(limpiar);
  if (sedes.some((s) => Object.keys(faltantes(s)).length > 0)) {
    return { ok: false, message: "Hay sedes sin ciudad o sin nombre. Revisa el archivo." };
  }

  let r: { created: number; updated: number };
  try {
    r = await importBranches(businessId, sedes);
  } catch (e) {
    return {
      ok: false,
      message: e instanceof BackendError ? e.message : "No se pudieron importar las sedes.",
    };
  }
  revalidatePath(RUTA);
  // Si el backend no dijera cuantas, todas cuentan como nuevas: el aviso no
  // puede quedarse en "0 sedes" tras una importacion que si paso.
  const created = Number.isInteger(r?.created) ? r.created : sedes.length;
  const updated = Number.isInteger(r?.updated) ? r.updated : 0;
  return { ok: true, created, updated };
}
