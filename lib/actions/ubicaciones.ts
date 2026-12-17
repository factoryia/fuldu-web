"use server";

import { revalidatePath } from "next/cache";

import {
  BackendError,
  createStockLocation,
  enableStockLocations,
  getProductStockByLocation,
  getProductsInLocation,
  setPrincipalStockLocation,
  transferStock,
  updateStockLocation,
  type DatosDeUbicacion,
} from "@/lib/api";
import type {
  ExistenciasDelProducto,
  PaginaDeInventario,
  ProductoEnUbicacion,
  TrasladoDeInventario,
  UbicacionDeInventario,
} from "@/types";

/** Donde se ven las ubicaciones y lo que hay en ellas. */
const RUTAS = ["/admin/inventario", "/admin/inventario/ubicaciones", "/admin/inventario/traslados", "/admin/productos", "/admin"];

export type Resultado<T> = { ok: true; valor: T } | { ok: false; message: string; code?: string };

function fallo<T>(e: unknown, porDefecto: string): Resultado<T> {
  if (e instanceof BackendError) return { ok: false, message: e.message, code: e.code };
  return { ok: false, message: porDefecto };
}

function refrescar() {
  for (const r of RUTAS) revalidatePath(r);
}

export async function activarUbicacionesAction(
  businessId: string,
  principal: DatosDeUbicacion,
): Promise<Resultado<UbicacionDeInventario>> {
  try {
    const valor = await enableStockLocations(businessId, principal);
    refrescar();
    return { ok: true, valor };
  } catch (e) {
    return fallo(e, "No se pudieron activar las ubicaciones. Intenta de nuevo.");
  }
}

export async function guardarUbicacionAction(
  businessId: string,
  id: string | null,
  datos: DatosDeUbicacion,
): Promise<Resultado<UbicacionDeInventario>> {
  try {
    const valor = id ? await updateStockLocation(businessId, id, datos) : await createStockLocation(businessId, datos);
    refrescar();
    return { ok: true, valor };
  } catch (e) {
    return fallo(e, "No se pudo guardar la ubicacion. Intenta de nuevo.");
  }
}

export async function hacerPrincipalAction(businessId: string, id: string): Promise<Resultado<UbicacionDeInventario>> {
  try {
    const valor = await setPrincipalStockLocation(businessId, id);
    refrescar();
    return { ok: true, valor };
  } catch (e) {
    return fallo(e, "No se pudo cambiar la principal. Intenta de nuevo.");
  }
}

/** Lo que hay de un producto en cada ubicacion, para registrar o trasladar desde la tabla. */
export async function existenciasDelProductoAction(
  businessId: string,
  productId: string,
): Promise<Resultado<ExistenciasDelProducto>> {
  try {
    return { ok: true, valor: await getProductStockByLocation(businessId, productId) };
  } catch (e) {
    return fallo(e, "No se pudieron leer las existencias por ubicacion.");
  }
}

export async function productosEnUbicacionAction(
  businessId: string,
  id: string,
  f: { q?: string; page?: number; size?: number },
): Promise<Resultado<PaginaDeInventario<ProductoEnUbicacion>>> {
  try {
    return { ok: true, valor: await getProductsInLocation(businessId, id, f) };
  } catch (e) {
    return fallo(e, "No se pudieron leer los productos de la ubicacion.");
  }
}

/** Un traslado. La llave la genera el formulario: la misma en cada reintento. */
export async function trasladarAction(
  businessId: string,
  traslado: { fromLocationId: string; toLocationId: string; lines: { productId: string; quantity: number }[]; note?: string | null },
  llave: string,
): Promise<Resultado<TrasladoDeInventario>> {
  try {
    const valor = await transferStock(businessId, traslado, llave);
    refrescar();
    return { ok: true, valor };
  } catch (e) {
    return fallo(e, "No se pudo registrar el traslado. Intenta de nuevo.");
  }
}
