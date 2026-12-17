import { getInventoryState, getStockLocations, listBranches } from "@/lib/api";
import { requirePage } from "@/lib/access";
import { opcional } from "@/lib/consulta-opcional";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminScroll } from "@/components/admin/admin-scroll";
import { NavegacionDeInventario } from "@/components/admin/inventario/navegacion";
import { veReglasDeDespacho } from "@/lib/admin/despacho-visible";
import { UbicacionesAdmin } from "@/components/admin/inventario/ubicaciones-admin";

export const metadata = { title: "Ubicaciones de inventario" };

/** Tienda > Inventario > Ubicaciones: donde se guarda la mercancia y cuanto hay en cada lugar. */
export default async function UbicacionesPage() {
  const acceso = await requirePage("GET_UBICACIONES", "GET_INVENTARIO");
  const user = await getUser();
  const businessId = user!.businessId!;
  const [ubicaciones, estado, sedes] = await Promise.all([
    withValidSession(() => getStockLocations(businessId)),
    opcional(() => getInventoryState(businessId)),
    // Las sedes comerciales solo si el negocio las tiene: sin modulo, sin lista.
    opcional(() => listBranches(businessId)),
  ]);
  return (
    <AdminScroll>
      <AdminPageHeader
        title="Inventario"
        description="Tiendas, bodegas y ubicaciones virtuales: cuanto hay en cada lugar y cual vende en linea."
      />
      <NavegacionDeInventario actual="/admin/inventario/ubicaciones" conDespacho={await veReglasDeDespacho(acceso, businessId)} />
      <UbicacionesAdmin
        businessId={businessId}
        ubicaciones={ubicaciones}
        sedes={sedes ?? []}
        delNegocio={estado?.source !== "LUCIA"}
        puedeCrear={can(acceso, "POST_UBICACIONES")}
        puedeCambiar={can(acceso, "PUT_UBICACIONES")}
      />
    </AdminScroll>
  );
}
