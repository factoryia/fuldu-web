"use server";

import { revalidatePath } from "next/cache";

import {
  BackendError,
  createCommercialCondition,
  previewCommercialCondition,
  setCommercialConditionStatus,
  updateCommercialCondition,
  updateWholesaleProgram,
} from "@/lib/api";
import type { WholesaleProgram } from "@/types";
import type {
  CommercialCondition,
  CommercialConditionPreview,
  CommercialConditionRequest,
} from "@/lib/admin/condiciones-comerciales";

/**
 * Tienda > Condiciones comerciales. Lo que no se pudo hacer vuelve con el
 * motivo del backend, que es lo que hay que ensenar: 409 CONDITION_OUTDATED si
 * otro la cambio y 409 CONDITION_AMBIGUOUS si chocaria con otra activa.
 */

export type Resultado<T> = { ok: true; valor: T } | { ok: false; mensaje: string; codigo?: string };

const RUTA = "/admin/condiciones-comerciales";

async function intentar<T>(hacer: () => Promise<T>, porDefecto: string, revalidar = false): Promise<Resultado<T>> {
  try {
    const valor = await hacer();
    if (revalidar) revalidatePath(RUTA);
    return { ok: true, valor };
  } catch (e) {
    if (e instanceof BackendError) return { ok: false, mensaje: e.message, codigo: e.code };
    return { ok: false, mensaje: porDefecto };
  }
}

/** El programa mayorista abierto (Fase 3): tipo de cliente, condicion y, si se pide, el encendido. */
export async function guardarProgramaMayoristaAction(
  businessId: string,
  cambios: { customerTypeId: string | null; commercialConditionId: string | null; enabled?: boolean },
): Promise<Resultado<WholesaleProgram>> {
  return intentar(
    () => updateWholesaleProgram(businessId, cambios),
    "No se pudo guardar el programa mayorista.",
    true,
  );
}

export async function crearCondicionAction(
  businessId: string,
  condicion: CommercialConditionRequest,
): Promise<Resultado<CommercialCondition>> {
  return intentar(() => createCommercialCondition(businessId, condicion), "No se pudo crear la condicion.", true);
}

export async function editarCondicionAction(
  businessId: string,
  id: string,
  condicion: CommercialConditionRequest,
  version: number,
): Promise<Resultado<CommercialCondition>> {
  return intentar(
    () => updateCommercialCondition(businessId, id, condicion, version),
    "No se pudo guardar la condicion.",
    true,
  );
}

export async function cambiarEstadoCondicionAction(
  businessId: string,
  id: string,
  activa: boolean,
  version: number,
): Promise<Resultado<CommercialCondition>> {
  return intentar(
    () => setCommercialConditionStatus(businessId, id, activa, version),
    activa ? "No se pudo activar la condicion." : "No se pudo desactivar la condicion.",
    true,
  );
}

export async function vistaPreviaCondicionAction(
  businessId: string,
  vista: { conditionId?: string | null; draft?: CommercialConditionRequest | null; eligibleSubtotalCents: number },
): Promise<Resultado<CommercialConditionPreview>> {
  return intentar(() => previewCommercialCondition(businessId, vista), "No se pudo calcular la vista previa.");
}
