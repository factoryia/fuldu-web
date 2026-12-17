import { getInventoryImports, getInventoryState } from "@/lib/api";
import { requirePage } from "@/lib/access";
import { opcional } from "@/lib/consulta-opcional";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminScroll } from "@/components/admin/admin-scroll";
import { ImportacionesAdmin } from "@/components/admin/inventario/importaciones-admin";
import { NavegacionDeInventario } from "@/components/admin/inventario/navegacion";
import { veReglasDeDespacho } from "@/lib/admin/despacho-visible";

export const metadata = { title: "Importaciones de inventario" };

/** Tienda > Inventario > Importaciones: existencias desde Excel, con su historial. */
export default async function ImportacionesPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const acceso = await requirePage("GET_INVENTARIO");
  const user = await getUser();
  const businessId = user!.businessId!;
  const pagina = Math.max(0, Number.parseInt((await searchParams).page ?? "0", 10) || 0);
  const [importaciones, estado] = await Promise.all([
    opcional(() => getInventoryImports(businessId, pagina, 25)),
    opcional(() => getInventoryState(businessId)),
  ]);
  return (
    <AdminScroll>
      <AdminPageHeader title="Inventario" description="Importar existencias desde Excel y lo importado hasta hoy." />
      <NavegacionDeInventario actual="/admin/inventario/importaciones" conDespacho={await veReglasDeDespacho(acceso, businessId)} />
      <ImportacionesAdmin
        businessId={businessId}
        importaciones={importaciones}
        delNegocio={estado?.source !== "LUCIA"}
        puedeImportar={can(acceso, "IMPORT_INVENTARIO")}
      />
    </AdminScroll>
  );
}
