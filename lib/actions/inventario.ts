"use server";

import { revalidatePath } from "next/cache";

import {
  BackendError,
  getInventoryState,
  registerInventoryOperation,
  setProductThreshold,
  startTrackingStock,
  stopTrackingStock,
  updateInventorySettings,
} from "@/lib/api";
import type { InventoryOperationResult, InventoryState, ProductThreshold, TipoDeOperacion } from "@/types";

/** Donde se ve el stock: el inventario, la tabla y la ficha de productos, el inicio de la Tienda. */
const RUTAS = ["/admin/inventario", "/admin/productos", "/admin"];

function refrescar(productId?: string) {
  for (const r of RUTAS) revalidatePath(r);
  if (productId) revalidatePath(`/admin/productos/${productId}`);
}

/**
 * @param code STOCK_CAMBIADO, STOCK_INSUFICIENTE, SIN_CONTROL, FUENTE_EXTERNA,
 *             LLAVE_USADA o CONFLICTO_CONCURRENTE: no se registro nada
 */
export type Resultado<T> = { ok: true; valor: T } | { ok: false; message: string; code?: string };

function fallo<T>(e: unknown, porDefecto: string): Resultado<T> {
  if (e instanceof BackendError) return { ok: false, message: e.message, code: e.code };
  return { ok: false, message: porDefecto };
}

/** Las cifras de Inventario de nuevo, despues de un cambio hecho en la misma pantalla. */
export async function estadoDeInventarioAction(businessId: string): Promise<Resultado<InventoryState>> {
  try {
    return { ok: true, valor: await getInventoryState(businessId) };
  } catch (e) {
    return fallo(e, "No se pudieron leer las cifras del inventario.");
  }
}

/** Una entrada, salida o conteo. La llave la genera quien abre el formulario: la misma en cada reintento. */
export async function registrarOperacionAction(
  businessId: string,
  operacion: {
    type: TipoDeOperacion;
    productId: string;
    quantity: number;
    cause?: string | null;
    note?: string | null;
    seenStock?: number | null;
    locationId?: string | null;
  },
  llave: string,
): Promise<Resultado<InventoryOperationResult>> {
  try {
    const valor = await registerInventoryOperation(businessId, operacion, llave);
    refrescar(operacion.productId);
    return { ok: true, valor };
  } catch (e) {
    return fallo(e, "No se pudo registrar la operacion. Intenta de nuevo.");
  }
}

export async function empezarALlevarAction(
  businessId: string,
  items: { productId: string; quantity: number }[],
  note: string | null,
  llave: string,
): Promise<Resultado<InventoryOperationResult[]>> {
  try {
    const valor = await startTrackingStock(businessId, items, note, llave);
    refrescar();
    return { ok: true, valor };
  } catch (e) {
    return fallo(e, "No se pudo empezar a llevar el stock. Intenta de nuevo.");
  }
}

export async function dejarDeLlevarAction(
  businessId: string,
  productId: string,
): Promise<Resultado<InventoryOperationResult>> {
  try {
    const valor = await stopTrackingStock(businessId, productId);
    refrescar(productId);
    return { ok: true, valor };
  } catch (e) {
    return fallo(e, "No se pudo dejar de llevar el stock. Intenta de nuevo.");
  }
}

/** @param umbral null = usa el del negocio */
export async function cambiarUmbralAction(
  businessId: string,
  productId: string,
  umbral: number | null,
): Promise<Resultado<ProductThreshold>> {
  try {
    const valor = await setProductThreshold(businessId, productId, umbral);
    refrescar(productId);
    return { ok: true, valor };
  } catch (e) {
    return fallo(e, "No se pudo guardar el aviso. Intenta de nuevo.");
  }
}

export async function cambiarAjustesDeInventarioAction(
  businessId: string,
  umbral: number,
  soloConExistencias?: boolean,
  consulta?: { activa: boolean; maximo: number | null },
): Promise<Resultado<InventoryState>> {
  try {
    const valor = await updateInventorySettings(businessId, umbral, soloConExistencias, consulta);
    refrescar();
    return { ok: true, valor };
  } catch (e) {
    return fallo(e, "No se pudieron guardar los ajustes. Intenta de nuevo.");
  }
}
