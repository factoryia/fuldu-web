import { BackendError, getConexionSiigo } from "@/lib/api";
import { requirePage } from "@/lib/access";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminScroll } from "@/components/admin/admin-scroll";
import { ConexionSiigoForm } from "@/components/admin/siigo/conexion-siigo";
import { Alert } from "@/components/ui/alert";
import type { ConexionSiigo } from "@/types";

export const metadata = { title: "Complementos · Siigo" };

export default async function SiigoPage() {
  const access = await requirePage("GET_FACTURACION_TIENDA");
  const businessId = (await getUser())!.businessId!;
  let actual: ConexionSiigo | null = null;
  let motivo: string | null = null;
  try {
    actual = await withValidSession(() => getConexionSiigo(businessId));
  } catch (e) {
    motivo = e instanceof BackendError ? e.message : "No se pudo cargar la conexion con Siigo.";
  }

  return (
    <AdminScroll>
      <AdminPageHeader
        title="Siigo"
        description="Cuando un pedido queda pagado, la factura se crea sola en Siigo como borrador."
        backHref="/ajustes/complementos"
      />
      <div className="mt-8 max-w-2xl">
        {motivo ? (
          <Alert variant="error">{motivo}</Alert>
        ) : (
          <ConexionSiigoForm
            businessId={businessId}
            actual={actual}
            puedeCambiar={can(access, "PUT_FACTURACION_TIENDA")}
            puedeQuitar={can(access, "DELETE_FACTURACION_TIENDA")}
            puedeTraerProductos={can(access, "IMPORT_PRODUCTOS")}
          />
        )}
      </div>
    </AdminScroll>
  );
}
