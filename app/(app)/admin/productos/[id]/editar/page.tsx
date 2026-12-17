import { unstable_rethrow } from "next/navigation";

import { getProductFacets, getPromotionAvailability, listCollections } from "@/lib/api";
import { cargarProducto } from "@/lib/admin/cargar-producto";
import { sugerenciasDeFacetas } from "@/lib/productos-ficha";
import { withValidSession } from "@/lib/session-guard";
import { getUser } from "@/lib/session";
import { requirePage } from "@/lib/access";
import { can } from "@/lib/permissions";
import { ProductoFormularioPagina } from "@/components/admin/producto-formulario-pagina";
import type { ProductFacets } from "@/types";

export const metadata = { title: "Editar producto" };

const SIN_FACETAS: ProductFacets = { categories: [], brands: [], attributes: [] };

/**
 * Editar: el producto, las colecciones y lo que el catalogo ya usa (marcas,
 * atributos, categorias) para sugerirlo. Lo ultimo sale de las facetas, no del
 * catalogo entero. Las tres consultas van a la vez.
 */
export default async function EditarProductoPage({ params }: { params: Promise<{ id: string }> }) {
  const acceso = await requirePage("PUT_PRODUCTOS");
  const user = await getUser();
  const { id } = await params;
  const businessId = user!.businessId!;

  const [producto, facetas, colecciones, disponibilidad] = await Promise.all([
    cargarProducto(businessId, id),
    // Sin sugerencias el formulario sirve igual.
    withValidSession(() => getProductFacets(businessId)).catch((e) => {
      unstable_rethrow(e);
      return SIN_FACETAS;
    }),
    withValidSession(() => listCollections(businessId)).catch((e) => {
      unstable_rethrow(e);
      return [];
    }),
    // Si se pueden activar promociones. Sin saberlo se deja editar: el backend decide al guardar.
    withValidSession(() => getPromotionAvailability(businessId)).catch((e) => {
      unstable_rethrow(e);
      return null;
    }),
  ]);

  return (
    <ProductoFormularioPagina
      businessId={businessId}
      producto={producto}
      modo="editar"
      puedeCambiarStock={can(acceso, "PUT_INVENTARIO")}
      costo={
        !can(acceso, "GET_COSTOS_PRODUCTOS") ? "nada" : can(acceso, "PUT_COSTOS_PRODUCTOS") ? "cambiar" : "ver"
      }
      sugerencias={sugerenciasDeFacetas(facetas)}
      colecciones={colecciones}
      categorias={facetas.categories}
      disponibilidad={disponibilidad}
    />
  );
}
