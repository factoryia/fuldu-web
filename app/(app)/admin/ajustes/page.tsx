import { AjustesAdmin } from "@/components/admin/ajustes-admin";
import { getAccess } from "@/lib/access";
import { can } from "@/lib/permissions";

export const metadata = { title: "Ajustes" };

/** Solo los ajustes de la tienda que el paquete deja consultar (permisos v2). */
export default async function AdminAjustesPage() {
  const access = await getAccess();
  const permisos = (["GET_SITIOS", "GET_PAGOS", "GET_FACTURACION_TIENDA"] as const).filter((p) => can(access, p));
  return <AjustesAdmin permisos={permisos} />;
}
