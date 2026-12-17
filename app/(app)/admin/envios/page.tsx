import { unstable_rethrow } from "next/navigation";

import { BackendError, listShippingRates } from "@/lib/api";
import { requirePage } from "@/lib/access";
import { DESCRIPCION_ENVIOS } from "@/lib/envios";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { EnviosAdmin } from "@/components/admin/envios-admin";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminScroll } from "@/components/admin/admin-scroll";
import { Alert } from "@/components/ui/alert";
import type { ShippingRate } from "@/types";

export const metadata = { title: "Envios" };

/**
 * Tienda > Envios. El modulo de catalogo lo exige el layout de /admin.
 *
 * Si no se pudieron leer las tarifas no se ensena la tabla: guardar una tabla
 * vacia encima de la que no se pudo leer borraria la de verdad.
 */
export default async function EnviosPage() {
  const user = await getUser();
  const businessId = user!.businessId!;
  const acceso = await requirePage("GET_ENVIOS");

  let tarifas: ShippingRate[] | null = null;
  let motivo: string | null = null;
  try {
    tarifas = await withValidSession(() => listShippingRates(businessId));
  } catch (e) {
    unstable_rethrow(e);
    motivo = e instanceof BackendError ? e.message : String(e);
  }

  if (!tarifas) {
    return (
      <AdminScroll>
        <AdminPageHeader title="Envios" description={DESCRIPCION_ENVIOS} />
        <Alert variant="error" className="mt-6" title="No se pudieron cargar las tarifas de envio">
          {motivo}
        </Alert>
      </AdminScroll>
    );
  }

  return (
    <EnviosAdmin
      businessId={businessId}
      tarifas={tarifas}
      puedeEditar={can(acceso, "PUT_ENVIOS")}
      puedeCrear={can(acceso, "POST_ENVIOS")}
      puedeEliminar={can(acceso, "DELETE_ENVIOS")}
    />
  );
}
