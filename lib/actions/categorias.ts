"use server";

import { revalidatePath } from "next/cache";

import {
  assignProductsToCategory,
  BackendError,
  createProductCategory,
  deleteProductCategory,
  removeProductsFromCategory,
  updateProductCategory,
} from "@/lib/api";
import type { ProductCategoryNode } from "@/types";

export interface CategoriaState {
  error?: string;
  categoria?: ProductCategoryNode;
}

function revalidar() {
  revalidatePath("/admin/categorias", "layout");
  revalidatePath("/admin/productos");
}

function mensaje(e: unknown, porDefecto: string) {
  return e instanceof BackendError ? e.message : porDefecto;
}

export async function crearCategoriaAction(
  businessId: string,
  datos: { name: string; parentId?: string | null },
): Promise<CategoriaState> {
  const name = datos.name.trim();
  if (!name) return { error: "Ponle nombre a la categoria." };
  try {
    const categoria = await createProductCategory(businessId, {
      name,
      parentId: datos.parentId ?? null,
    });
    revalidar();
    return { categoria };
  } catch (e) {
    return { error: mensaje(e, "No se pudo crear la categoria.") };
  }
}

export async function guardarCategoriaAction(
  businessId: string,
  categoryId: string,
  datos: { name: string; parentId?: string | null; position?: number },
): Promise<CategoriaState> {
  const name = datos.name.trim();
  if (!name) return { error: "Ponle nombre a la categoria." };
  try {
    const categoria = await updateProductCategory(businessId, categoryId, {
      name,
      parentId: datos.parentId ?? null,
      position: datos.position,
    });
    revalidar();
    return { categoria };
  } catch (e) {
    return { error: mensaje(e, "No se pudo guardar.") };
  }
}

export async function borrarCategoriaAction(
  businessId: string,
  categoryId: string,
): Promise<{ error?: string }> {
  try {
    await deleteProductCategory(businessId, categoryId);
  } catch (e) {
    return { error: mensaje(e, "No se pudo borrar.") };
  }
  revalidar();
  return {};
}

/** Asocia productos a una categoria (o los pasa a otra: cada producto esta en una sola). */
export async function asociarProductosAction(
  businessId: string,
  categoryId: string,
  productIds: string[],
): Promise<{ error?: string }> {
  try {
    await assignProductsToCategory(businessId, categoryId, productIds);
  } catch (e) {
    return { error: mensaje(e, "No se pudieron asociar los productos.") };
  }
  revalidar();
  return {};
}

export async function retirarProductosAction(
  businessId: string,
  categoryId: string,
  productIds: string[],
): Promise<{ error?: string }> {
  try {
    await removeProductsFromCategory(businessId, categoryId, productIds);
  } catch (e) {
    return { error: mensaje(e, "No se pudieron retirar los productos.") };
  }
  revalidar();
  return {};
}
