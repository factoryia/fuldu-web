import { unstable_rethrow } from "next/navigation";

import {
  BackendError,
  getCommercialConditionOptions,
  getWholesaleProgram,
  listCommercialConditions,
} from "@/lib/api";
import type { WholesaleProgram } from "@/types";
import { requirePage } from "@/lib/access";
import type { CommercialCondition, CustomerTypeOption } from "@/lib/admin/condiciones-comerciales";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { CondicionesComercialesAdmin } from "@/components/admin/condiciones-comerciales/condiciones-comerciales-admin";

export const metadata = { title: "Condiciones comerciales" };

/**
 * Tienda > Condiciones comerciales (Fase 2, V296). El modulo de catalogo lo
 * exige el layout de /admin; ver la pantalla, GET_CONDICIONES_COMERCIALES.
 * Crear, editar y activar piden cada uno su permiso (el backend tambien).
 */
export default async function CondicionesComercialesPage() {
  const acceso = await requirePage("GET_CONDICIONES_COMERCIALES");
  const user = await getUser();
  const businessId = user!.businessId!;

  let condiciones: CommercialCondition[] = [];
  let tipos: CustomerTypeOption[] = [];
  let error: string | null = null;
  // El programa mayorista abierto (Fase 3). Si no se puede leer, la pantalla de condiciones abre igual, sin el.
  let programa: WholesaleProgram | null = null;
  try {
    programa = await withValidSession(() => getWholesaleProgram(businessId));
  } catch (e) {
    unstable_rethrow(e);
    programa = null;
  }
  try {
    const [lista, opciones] = await withValidSession(() =>
      Promise.all([listCommercialConditions(businessId), getCommercialConditionOptions(businessId)]),
    );
    condiciones = lista;
    tipos = opciones.customerTypes;
  } catch (e) {
    unstable_rethrow(e);
    error = e instanceof BackendError ? e.message : "No se pudieron cargar las condiciones comerciales.";
  }

  return (
    <CondicionesComercialesAdmin
      businessId={businessId}
      condiciones={condiciones}
      tipos={tipos}
      error={error}
      programa={programa}
      permisos={{
        crear: can(acceso, "POST_CONDICIONES_COMERCIALES"),
        editar: can(acceso, "PUT_CONDICIONES_COMERCIALES"),
        activar: can(acceso, "STATUS_CONDICIONES_COMERCIALES"),
      }}
    />
  );
}
