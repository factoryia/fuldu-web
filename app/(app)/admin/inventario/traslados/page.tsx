import { getStockLocations, getStockTransfers } from "@/lib/api";
import { requirePage } from "@/lib/access";
import { opcional } from "@/lib/consulta-opcional";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminScroll } from "@/components/admin/admin-scroll";
import { NavegacionDeInventario } from "@/components/admin/inventario/navegacion";
import { veReglasDeDespacho } from "@/lib/admin/despacho-visible";
import { TrasladosAdmin } from "@/components/admin/inventario/traslados-admin";

export const metadata = { title: "Traslados de inventario" };

/** Tienda > Inventario > Traslados: mercancia que pasa de una ubicacion a otra. */
export default async function TrasladosPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const acceso = await requirePage("GET_INVENTARIO");
  const user = await getUser();
  const businessId = user!.businessId!;
  const pagina = Math.max(0, Number.parseInt((await searchParams).page ?? "0", 10) || 0);
  const [ubicaciones, traslados] = await Promise.all([
    withValidSession(() => getStockLocations(businessId)),
    opcional(() => getStockTransfers(businessId, pagina, 25)),
  ]);
  return (
    <AdminScroll>
      <AdminPageHeader title="Inventario" description="Traslados de mercancia entre tus ubicaciones." />
      <NavegacionDeInventario actual="/admin/inventario/traslados" conDespacho={await veReglasDeDespacho(acceso, businessId)} />
      <TrasladosAdmin
        businessId={businessId}
        ubicaciones={ubicaciones.lista}
        traslados={traslados}
        activas={ubicaciones.activas}
        puedeTrasladar={can(acceso, "TRANSFER_INVENTARIO")}
      />
    </AdminScroll>
  );
}
