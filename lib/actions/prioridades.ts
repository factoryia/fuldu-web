"use server";

import { revalidatePath } from "next/cache";

import {
  BackendError,
  clearProductPriority,
  setBrandPriority,
  setProductPriority,
} from "@/lib/api";
import type { CatalogPriorities, CatalogPriorityLevel } from "@/types";

/** Lo que quedo guardado, o por que no se pudo. Nunca lo que se pidio. */
export interface PrioridadesState {
  prioridades?: CatalogPriorities;
  error?: string;
}

function mensaje(e: unknown, porDefecto: string) {
  return e instanceof BackendError ? e.message : porDefecto;
}

export async function priorizarMarcaAction(
  businessId: string,
  brand: string,
  prioritized: boolean,
): Promise<PrioridadesState> {
  try {
    const prioridades = await setBrandPriority(businessId, brand, prioritized);
    revalidatePath("/admin/prioridades");
    return { prioridades };
  } catch (e) {
    return { error: mensaje(e, "No se pudo guardar la prioridad de la marca.") };
  }
}

/** null quita la regla propia: el producto vuelve a heredar de su marca. */
export async function prioridadDeProductoAction(
  businessId: string,
  productId: string,
  level: CatalogPriorityLevel | null,
): Promise<PrioridadesState> {
  try {
    const prioridades = level
      ? await setProductPriority(businessId, productId, level)
      : await clearProductPriority(businessId, productId);
    revalidatePath("/admin/prioridades");
    return { prioridades };
  } catch (e) {
    return { error: mensaje(e, "No se pudo guardar la prioridad del producto.") };
  }
}
