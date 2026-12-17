import { unstable_rethrow } from "next/navigation";

import { BackendError, getCatalogPriorities, listProducts } from "@/lib/api";
import { requirePage } from "@/lib/access";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { PrioridadesAdmin } from "@/components/admin/prioridades-admin";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminScroll } from "@/components/admin/admin-scroll";
import { Alert } from "@/components/ui/alert";
import { DESCRIPCION_PRIORIDADES } from "@/lib/prioridades";
import type { CatalogPriorities, Product } from "@/types";

export const metadata = { title: "Prioridades del agente" };

/**
 * Tienda > Prioridades. El modulo de catalogo lo exige el layout de /admin.
 *
 * Si no se pudo leer el estado, no se ensenan controles: cambiar algo sobre un
 * estado que no se conoce es cambiar a ciegas.
 */
export default async function PrioridadesPage() {
  const user = await getUser();
  const businessId = user!.businessId!;
  const acceso = await requirePage("GET_PRIORIDADES");

  let datos: [CatalogPriorities, Product[]] | null = null;
  let motivo: string | null = null;
  try {
    datos = await Promise.all([
      withValidSession(() => getCatalogPriorities(businessId)),
      withValidSession(() => listProducts(businessId)),
    ]);
  } catch (e) {
    // La sesion vencida redirige: eso no es un error de esta pagina.
    unstable_rethrow(e);
    motivo = e instanceof BackendError ? e.message : String(e);
  }

  if (!datos) {
    return (
      <AdminScroll>
        <AdminPageHeader title="Prioridades del agente" description={DESCRIPCION_PRIORIDADES} />
        <Alert variant="error" className="mt-6" title="No se pudieron cargar las prioridades">
          {motivo}
        </Alert>
      </AdminScroll>
    );
  }

  const [prioridades, productos] = datos;
  return (
    <PrioridadesAdmin
      businessId={businessId}
      prioridades={prioridades}
      productos={productos}
      puedeEditar={can(acceso, "PUT_PRIORIDADES")}
    />
  );
}
