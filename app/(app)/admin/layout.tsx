import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { requirePage } from "@/lib/access";
import { COOKIE_SIDEBAR_ADMIN, sidebarContraido } from "@/lib/admin/sidebar";
import { getBusiness } from "@/lib/api";
import { panelName } from "@/lib/apariencia";
import { businessHasModule } from "@/lib/require-module";
import { getUser } from "@/lib/session";
import { AdminChrome } from "@/components/admin/admin-chrome";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser();
  if (!user?.businessId) redirect("/inicio");

  if (!(await businessHasModule(user.businessId, "CATALOG"))) {
    redirect("/inicio");
  }
  // /admin es Tienda (y Sitios): entra quien consulta al menos una de sus
  // secciones; cada pagina pide despues la suya (permisos v2).
  await requirePage("GET_PRODUCTOS", "GET_COLECCIONES", "GET_PRIORIDADES", "GET_PROMOCIONES", "GET_CONDICIONES_COMERCIALES", "GET_INVENTARIO", "GET_PEDIDOS", "GET_CLIENTES", "GET_VENTAS", "GET_ENVIOS", "GET_PAGOS", "GET_FACTURACION_TIENDA", "GET_CONFIG_TIENDA", "GET_SITIOS", "GET_DOMINIOS");

  let brandName = "Tienda";
  let logoUrl: string | null = null;
  try {
    const business = await getBusiness(user.businessId);
    brandName = panelName(business.displayName, business.name);
    logoUrl = business.logoUrl ?? null;
  } catch {
    /* sidebar con nombre generico */
  }

  // Abierto o contraido, como lo dejo la ultima vez: se lee aqui para que el
  // primer pintado ya tenga el ancho bueno.
  const contraido = sidebarContraido((await cookies()).get(COOKIE_SIDEBAR_ADMIN)?.value);

  return (
    <div className="admin-shell flex min-h-0 min-w-0 flex-1 overflow-hidden">
      <AdminChrome brandName={brandName} logoUrl={logoUrl} sidebarContraido={contraido}>
        {children}
      </AdminChrome>
    </div>
  );
}
