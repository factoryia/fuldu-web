import "server-only";

import { notFound } from "next/navigation";

import { BackendError, getProduct, getProductKit, type FichaDelKit } from "@/lib/api";
import { withValidSession } from "@/lib/session-guard";
import type { Product } from "@/types";

/**
 * Un producto del panel: se pide ESE producto. Antes el detalle y la edicion
 * traian el catalogo entero (3,6 MB con The Body Shop) para buscarlo con find().
 *
 * 404 (no existe o es de otro negocio) y 400 (el id ni siquiera es un UUID)
 * son "no encontrado"; lo demas sube a error.tsx.
 */
export async function cargarProducto(businessId: string, id: string): Promise<Product> {
  try {
    return await withValidSession(() => getProduct(businessId, id));
  } catch (e) {
    if (e instanceof BackendError && (e.status === 404 || e.status === 400)) notFound();
    throw e;
  }
}

/**
 * La ficha de kit del producto (V307), o null si no es un kit. Si la lectura
 * falla, la ficha del producto se ve igual: solo sin la composicion.
 */
export async function cargarKitDelProducto(businessId: string, id: string): Promise<FichaDelKit | null> {
  try {
    return await withValidSession(() => getProductKit(businessId, id));
  } catch {
    return null;
  }
}
