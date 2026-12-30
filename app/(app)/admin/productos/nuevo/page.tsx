import { unstable_rethrow } from "next/navigation";

import { getProductFacets, getPromotionAvailability, listCollections, listProductCategories } from "@/lib/api";
import { sugerenciasDeFacetas } from "@/lib/productos-ficha";
import { getUser } from "@/lib/session";
import { requirePage } from "@/lib/access";
import { can } from "@/lib/permissions";
import { withValidSession } from "@/lib/session-guard";
import { ProductoFormularioPagina } from "@/components/admin/producto-formulario-pagina";
import type { ProductFacets } from "@/types";

export const metadata = { title: "Agregar producto" };

const SIN_FACETAS: ProductFacets = { categories: [], brands: [], attributes: [] };

export default async function NuevoProductoPage() {
  const acceso = await requirePage("POST_PRODUCTOS");
  const user = await getUser();
  const businessId = user!.businessId!;
  // Las marcas, atributos y categorias que ya usa el catalogo, para sugerirlos
  // (de las facetas, no del catalogo entero). Si falla, el formulario sirve
  // igual sin sugerencias.
  const [facetas, colecciones, disponibilidad, arbol] = await Promise.all([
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
    withValidSession(() => listProductCategories(businessId)).catch((e) => {
      unstable_rethrow(e);
      return [];
    }),
  ]);
  return (
    <ProductoFormularioPagina
      businessId={businessId}
      producto={null}
      modo="crear"
      sugerencias={sugerenciasDeFacetas(facetas)}
      colecciones={colecciones}
      arbolDeCategorias={arbol}
      disponibilidad={disponibilidad}
      costo={can(acceso, "GET_COSTOS_PRODUCTOS") && can(acceso, "PUT_COSTOS_PRODUCTOS") ? "cambiar" : "nada"}
    />
  );
}
