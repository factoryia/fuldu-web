import { notFound } from "next/navigation";

import { listProductCategories, listProductsWithCategory } from "@/lib/api";
import { buscarCategoria } from "@/lib/categorias";
import { requirePage } from "@/lib/access";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { CategoriaProductos } from "@/components/admin/categoria-productos";

export const metadata = { title: "Productos de la categoria" };

export default async function CategoriaPage({ params }: { params: Promise<{ id: string }> }) {
  const acceso = await requirePage("GET_PRODUCTOS");
  const user = await getUser();
  const businessId = user!.businessId!;
  const { id } = await params;
  const [arbol, productos] = await Promise.all([
    withValidSession(() => listProductCategories(businessId)),
    withValidSession(() => listProductsWithCategory(businessId)),
  ]);
  if (!buscarCategoria(arbol, id)) notFound();
  return (
    <CategoriaProductos
      key={id}
      businessId={businessId}
      categoriaId={id}
      arbol={arbol}
      productos={productos}
      puedeEditar={can(acceso, "PUT_PRODUCTOS")}
    />
  );
}
