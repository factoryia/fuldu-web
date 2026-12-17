import { unstable_rethrow } from "next/navigation";

import { BackendError, listPromotions } from "@/lib/api";
import { requirePage } from "@/lib/access";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import type { Promotion } from "@/lib/admin/promociones";
import { PromocionesAdmin } from "@/components/admin/promociones/promociones-admin";

export const metadata = { title: "Promociones" };

/**
 * Tienda > Promociones (V270). El modulo de catalogo lo exige el layout de
 * /admin; ver la pantalla, GET_PROMOCIONES.
 */
export default async function PromocionesPage() {
  const acceso = await requirePage("GET_PROMOCIONES");
  const user = await getUser();
  const businessId = user!.businessId!;

  let promociones: Promotion[] = [];
  let error: string | null = null;
  try {
    promociones = await withValidSession(() => listPromotions(businessId));
  } catch (e) {
    unstable_rethrow(e);
    error = e instanceof BackendError ? e.message : "No se pudieron cargar las promociones.";
  }

  return (
    <PromocionesAdmin
      businessId={businessId}
      promociones={promociones}
      error={error}
      permisos={{
        crear: can(acceso, "POST_PROMOCIONES"),
        editar: can(acceso, "PUT_PROMOCIONES"),
        borrar: can(acceso, "DELETE_PROMOCIONES"),
      }}
    />
  );
}
