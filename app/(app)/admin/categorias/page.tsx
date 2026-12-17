import { listProductCategories } from "@/lib/api";
import { requirePage } from "@/lib/access";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { CategoriasAdmin } from "@/components/admin/categorias-admin";

export const metadata = { title: "Categorias" };

export default async function CategoriasPage() {
  const user = await getUser();
  const businessId = user!.businessId!;
  const [categorias, acceso] = await Promise.all([
    withValidSession(() => listProductCategories(businessId)),
    requirePage("GET_PRODUCTOS"),
  ]);
  return (
    <CategoriasAdmin
      businessId={businessId}
      categorias={categorias}
      puedeEditar={can(acceso, "PUT_PRODUCTOS")}
    />
  );
}
