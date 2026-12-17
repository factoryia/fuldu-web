import { BackendError, getProductFacets, listCollections, listProductsPage } from "@/lib/api";
import { requirePage } from "@/lib/access";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { ProductosAdmin } from "@/components/admin/productos-admin";
import { AdminEmptyState } from "@/components/admin/admin-empty-state";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminScroll } from "@/components/admin/admin-scroll";
import { ReintentarCarga } from "@/components/admin/reintentar-carga";
import { ShoppingBag } from "lucide-react";
import { unstable_rethrow } from "next/navigation";
import type { ProductFacets } from "@/types";

export const metadata = { title: "Productos" };

/** Lo que se ve por pagina al entrar: lo que ya usaba la tabla. */
const POR_PAGINA = 6;

const SIN_FACETAS: ProductFacets = { categories: [], brands: [], attributes: [] };

/**
 * Tienda > Productos.
 *
 * Trae la PRIMERA pagina y las opciones de los filtros, no el catalogo: lo
 * demas lo pide la tabla al cambiar de pagina o de filtro. Las tres consultas
 * van a la vez.
 */
export default async function AdminProductosPage() {
  const user = await getUser();
  const businessId = user!.businessId!;

  const [pagina, facetas, colecciones, acceso] = await Promise.all([
    withValidSession(() => listProductsPage(businessId, {}, { page: 0, size: POR_PAGINA })).catch((e) => {
      unstable_rethrow(e);
      return e instanceof BackendError ? e.message : "No se pudo cargar el catalogo ahora mismo.";
    }),
    // Sin facetas la tabla sirve igual: solo no salen esos filtros.
    withValidSession(() => getProductFacets(businessId)).catch((e) => {
      unstable_rethrow(e);
      return SIN_FACETAS;
    }),
    // Sin colecciones la lista sirve igual: solo no sale ese filtro.
    withValidSession(() => listCollections(businessId)).catch((e) => {
      unstable_rethrow(e);
      return [];
    }),
    requirePage("GET_PRODUCTOS"),
  ]);

  if (typeof pagina === "string") {
    return (
      <AdminScroll>
        <AdminPageHeader title="Productos" />
        <AdminEmptyState
          icon={ShoppingBag}
          title="No se pudieron cargar los productos"
          description={pagina}
          action={<ReintentarCarga />}
          className="mt-6"
        />
      </AdminScroll>
    );
  }

  return (
    <ProductosAdmin
      businessId={businessId}
      inicial={pagina}
      facetas={facetas}
      puedeEditar={can(acceso, "PUT_PRODUCTOS")}
      puedeCrear={can(acceso, "POST_PRODUCTOS")}
      puedeEliminar={can(acceso, "DELETE_PRODUCTOS")}
      puedeImportar={can(acceso, "IMPORT_PRODUCTOS")}
      colecciones={colecciones}
    />
  );
}
