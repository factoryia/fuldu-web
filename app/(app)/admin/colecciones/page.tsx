import { listCollections, listProducts } from "@/lib/api";
import { requirePage } from "@/lib/access";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { ColeccionesAdmin } from "@/components/admin/colecciones-admin";

export const metadata = { title: "Colecciones" };

export default async function ColeccionesPage() {
  const user = await getUser();
  const businessId = user!.businessId!;
  const [colecciones, productos, acceso] = await Promise.all([
    withValidSession(() => listCollections(businessId)),
    withValidSession(() => listProducts(businessId)),
    requirePage("GET_COLECCIONES"),
  ]);
  return (
    <ColeccionesAdmin
      businessId={businessId}
      colecciones={colecciones}
      productos={productos}
      puedeEditar={can(acceso, "PUT_COLECCIONES")}
      puedeCrear={can(acceso, "POST_COLECCIONES")}
    />
  );
}
