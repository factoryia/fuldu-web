"use server";

import { revalidatePath } from "next/cache";

import { BackendError, saveDispatchRules, simulateDispatch } from "@/lib/api";
import type {
  DispatchRules,
  DispatchRulesRequest,
  DispatchSimulation,
  DispatchSimulationRequest,
} from "@/lib/admin/reglas-de-despacho";

export type Resultado<T> = { ok: true; valor: T } | { ok: false; message: string; code?: string; status?: number };

function fallo<T>(e: unknown, porDefecto: string): Resultado<T> {
  if (e instanceof BackendError) return { ok: false, message: e.message, code: e.code, status: e.status };
  console.error(porDefecto, e);
  return { ok: false, message: porDefecto };
}

/** Guarda toda la configuracion. Un 409 dice que otra persona guardo antes: la pantalla ofrece recargar. */
export async function guardarReglasDeDespachoAction(
  businessId: string,
  cuerpo: DispatchRulesRequest,
): Promise<Resultado<DispatchRules>> {
  try {
    const valor = await saveDispatchRules(businessId, cuerpo);
    revalidatePath("/admin/inventario/despacho");
    return { ok: true, valor };
  } catch (e) {
    return fallo(e, "No se pudo guardar la configuracion. Intenta de nuevo.");
  }
}

/** Simula sin efectos: no crea pedidos, no reserva y no mueve inventario. */
export async function simularDespachoAction(
  businessId: string,
  cuerpo: DispatchSimulationRequest,
): Promise<Resultado<DispatchSimulation>> {
  try {
    return { ok: true, valor: await simulateDispatch(businessId, cuerpo) };
  } catch (e) {
    return fallo(e, "No se pudo simular. Intenta de nuevo.");
  }
}
