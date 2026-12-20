import { BackendError, getConexionLucia } from "@/lib/api";
import { requirePage } from "@/lib/access";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminScroll } from "@/components/admin/admin-scroll";
import { ConexionLuciaForm } from "@/components/admin/lucia/conexion-lucia";
import { Alert } from "@/components/ui/alert";
import type { ConexionLucia } from "@/types";

export const metadata = { title: "Facturacion en Lucia" };

/** Cada pedido pagado se registra en Lucia como pedido o venta (V237). */
export default async function AjustesFacturacionPage() {
  const access = await requirePage("GET_FACTURACION_TIENDA");
  const user = await getUser();
  const businessId = user!.businessId!;
  let actual: ConexionLucia | null = null;
  let motivo: string | null = null;
  try {
    actual = await withValidSession(() => getConexionLucia(businessId));
  } catch (e) {
    motivo = e instanceof BackendError ? e.message : "No se pudo cargar la conexion con Lucia.";
  }

  return (
    <AdminScroll>
      <AdminPageHeader
        title="Facturacion en Lucia"
        description="Cuando un pedido queda pagado, se registra solo en Lucia con su consecutivo."
        backHref="/admin/ajustes"
      />
      <div className="mt-8 space-y-6">
        <Alert variant="info">
          El codigo (SKU) de cada producto en fuldu tiene que ser el mismo del catalogo de Lucia. Un cliente sin
          cedula ni NIT entra como consumidor final (222222222222) y su nombre y telefono van en las notas. Si
          Lucia crea un pedido o una venta se elige en Lucia, en Configuraciones de negocio, Ecommerce.
        </Alert>
        {motivo ? <Alert variant="error">{motivo}</Alert> : <ConexionLuciaForm
            businessId={businessId}
            actual={actual}
            puedeCambiar={can(access, "PUT_FACTURACION_TIENDA")}
            puedeQuitar={can(access, "DELETE_FACTURACION_TIENDA")}
          />}
      </div>
    </AdminScroll>
  );
}
