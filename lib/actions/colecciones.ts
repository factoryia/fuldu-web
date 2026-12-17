"use server";

import { revalidatePath } from "next/cache";

import {
  BackendError,
  createCollection,
  deleteCollection,
  setCollectionProducts,
  updateCollection,
} from "@/lib/api";
import type { ProductCollection } from "@/types";

export interface ColeccionState {
  error?: string;
  coleccion?: ProductCollection;
  guardadoAt?: number;
}

function revalidar() {
  revalidatePath("/admin/colecciones");
  revalidatePath("/admin/productos");
}

function mensaje(e: unknown, porDefecto: string) {
  return e instanceof BackendError ? e.message : porDefecto;
}

export async function crearColeccionAction(
  businessId: string,
  _prev: ColeccionState,
  formData: FormData,
): Promise<ColeccionState> {
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  if (!name) return { error: "Ponle nombre a la coleccion." };
  try {
    const coleccion = await createCollection(businessId, { name, description });
    revalidar();
    return { coleccion, guardadoAt: Date.now() };
  } catch (e) {
    return { error: mensaje(e, "No se pudo crear la coleccion.") };
  }
}

/** Guarda nombre, descripcion, si se ve en la tienda y sus productos, en un solo paso. */
export async function guardarColeccionAction(
  businessId: string,
  collectionId: string,
  datos: { name: string; description: string; published: boolean; productIds: string[] },
): Promise<ColeccionState> {
  if (!datos.name.trim()) return { error: "Ponle nombre a la coleccion." };
  try {
    await updateCollection(businessId, collectionId, {
      name: datos.name.trim(),
      description: datos.description.trim(),
      published: datos.published,
    });
    const coleccion = await setCollectionProducts(businessId, collectionId, datos.productIds);
    revalidar();
    return { coleccion, guardadoAt: Date.now() };
  } catch (e) {
    return { error: mensaje(e, "No se pudo guardar la coleccion.") };
  }
}

export async function borrarColeccionAction(businessId: string, collectionId: string): Promise<{ error?: string }> {
  try {
    await deleteCollection(businessId, collectionId);
  } catch (e) {
    return { error: mensaje(e, "No se pudo borrar la coleccion.") };
  }
  revalidar();
  return {};
}
