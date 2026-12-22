import { BackendError, getProductFacets, listCollections, listProductsPage } from "@/lib/api";
import { requirePage } from "@/lib/access";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { leerVistaDeProductos } from "@/lib/admin/vista-de-productos";
import { ProductosAdmin } from "@/components/admin/productos-admin";
import { AdminEmptyState } from "@/components/admin/admin-empty-state";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminScroll } from "@/components/admin/admin-scroll";
import { ReintentarCarga } from "@/components/admin/reintentar-carga";
import { ShoppingBag } from "lucide-react";
import { unstable_rethrow } from "next/navigation";
import type { ProductFacets, ProductPage } from "@/types";

export const metadata = { title: "Productos" };

const SIN_FACETAS: ProductFacets = { categories: [], brands: [], attributes: [] };

/**
 * Tienda > Productos.
 *
 * Trae la pagina que pide la direccion (la primera, si no dice) y las opciones de los filtros, no el catalogo: lo
 * demas lo pide la tabla al cambiar de pagina o de filtro. Las tres consultas
 * van a la vez.
 */
export default async function AdminProductosPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = new URLSearchParams();
  for (const [clave, valor] of Object.entries(await searchParams)) {
    if (typeof valor === "string") params.set(clave, valor);
  }
  const { filtro, page, size } = leerVistaDeProductos(params);

  const user = await getUser();
  const businessId = user!.businessId!;

  /** Si la pagina pedida ya no existe (se borraron productos), la ultima que si. */
  async function paginaQueExista(): Promise<ProductPage> {
    const pedida = await listProductsPage(businessId, filtro, { page, size });
    if (page === 0 || pedida.items.length > 0) return pedida;
    const ultima = Math.max(0, Math.ceil(pedida.total / size) - 1);
    return listProductsPage(businessId, filtro, { page: ultima, size });
  }

  const [pagina, facetas, colecciones, acceso] = await Promise.all([
    withValidSession(() => paginaQueExista()).catch((e) => {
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
      filtroInicial={filtro}
      facetas={facetas}
      puedeEditar={can(acceso, "PUT_PRODUCTOS")}
      puedeCrear={can(acceso, "POST_PRODUCTOS")}
      puedeEliminar={can(acceso, "DELETE_PRODUCTOS")}
      puedeImportar={can(acceso, "IMPORT_PRODUCTOS")}
      colecciones={colecciones}
    />
  );
}
