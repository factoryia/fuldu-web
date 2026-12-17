"use server";

import { revalidatePath } from "next/cache";

import {
  BackendError,
  createPromotion,
  deletePromotion,
  getPromotionCatalog,
  reviewPromotion,
  updatePromotion,
} from "@/lib/api";
import type {
  CatalogFilters,
  CatalogPage,
  PromotionChange,
  PromotionResolution,
  PromotionReview,
  PromotionSaveResult,
} from "@/lib/admin/promociones";

/**
 * Tienda > Promociones. Lo que no se pudo hacer vuelve con el motivo del
 * backend, que es lo que hay que ensenar. Un 409 REVISION_DESACTUALIZADA dice
 * que algo cambio desde la revision (o que falta decidir sobre los cruces): la
 * pantalla vuelve a revisar y lo muestra.
 */

export type Resultado<T> = { ok: true; valor: T } | { ok: false; mensaje: string; codigo?: string };

const RUTA = "/admin/promociones";

async function intentar<T>(hacer: () => Promise<T>, porDefecto: string, revalidar = false): Promise<Resultado<T>> {
  try {
    const valor = await hacer();
    if (revalidar) revalidatePath(RUTA, "layout");
    return { ok: true, valor };
  } catch (e) {
    if (e instanceof BackendError) return { ok: false, mensaje: e.message, codigo: e.code };
    return { ok: false, mensaje: porDefecto };
  }
}

export async function catalogoDePromocionesAction(
  businessId: string,
  filtros: CatalogFilters,
  page: number,
  size: number,
): Promise<Resultado<CatalogPage>> {
  return intentar(() => getPromotionCatalog(businessId, filtros, page, size), "No se pudo cargar el catalogo.");
}

export async function revisarPromocionAction(
  businessId: string,
  promotionId: string | null,
  change: PromotionChange,
): Promise<Resultado<PromotionReview>> {
  return intentar(() => reviewPromotion(businessId, promotionId, change), "No se pudo revisar la promocion.");
}

export async function guardarPromocionAction(
  businessId: string,
  promotionId: string | null,
  change: PromotionChange,
  resolution: PromotionResolution | null,
): Promise<Resultado<PromotionSaveResult>> {
  return intentar(
    () =>
      promotionId
        ? updatePromotion(businessId, promotionId, change, resolution)
        : createPromotion(businessId, change, resolution),
    "No se pudo guardar la promocion.",
    true,
  );
}

export async function borrarPromocionAction(businessId: string, promotionId: string): Promise<Resultado<null>> {
  return intentar(
    async () => {
      await deletePromotion(businessId, promotionId);
      return null;
    },
    "No se pudo borrar la promocion.",
    true,
  );
}
