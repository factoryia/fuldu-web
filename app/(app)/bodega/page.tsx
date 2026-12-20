import { Warehouse } from "lucide-react";

import { BackendError, listarPedidosDeAbastecimiento } from "@/lib/api";
import { getAccess, requirePage } from "@/lib/access";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { businessHasModule } from "@/lib/require-module";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { Alert } from "@/components/ui/alert";
import { EmptyState } from "@/components/ui/empty-state";
import { AlistamientoDeBodega } from "@/components/abastecimiento/alistamiento-de-bodega";
import { CaminoDePasos } from "@/components/abastecimiento/camino-de-pasos";
import type { ResumenDelPedido } from "@/types";

export const metadata = { title: "Bodega" };

/**
 * Bodega: lo que compras aprobo, sumado por insumo y por sede, para alistarlo
 * y registrar lo que de verdad sale. Lee los mismos pedidos que Control;
 * registrar el despacho pide su propio permiso. Modulo SUPPLY.
 */
export default async function BodegaPage() {
  const user = await getUser();
  const businessId = user?.businessId;

  if (!businessId || !(await businessHasModule(businessId, "SUPPLY"))) {
    return (
      <PageContainer>
        <EmptyState
          icon={Warehouse}
          title="Bodega no está activa"
          description="Aquí se alista y se despacha lo que piden las sedes. Lo activa el equipo de fuldu."
        />
      </PageContainer>
    );
  }

  await requirePage("GET_PEDIDOS_ABASTECIMIENTO");

  let error: string | null = null;
  let pedidos: ResumenDelPedido[] = [];
  try {
    pedidos = await withValidSession(() =>
      listarPedidosDeAbastecimiento(businessId),
    );
  } catch (e) {
    error =
      e instanceof BackendError
        ? e.message
        : "No se pudieron leer los pedidos.";
  }
  const acceso = await getAccess();

  return (
    <PageContainer>
      <PageHeader
        title="Bodega"
        description="Lo que Compras aprobó para cada sede: alístalo, escribe lo que de verdad sale y registra el despacho."
      />
      <CaminoDePasos actual="bodega" />
      {error ? (
        <Alert variant="error">{error}</Alert>
      ) : (
        <AlistamientoDeBodega
          businessId={businessId}
          pedidos={pedidos}
          puedeDespachar={can(acceso, "DISPATCH_PEDIDOS_ABASTECIMIENTO")}
        />
      )}
    </PageContainer>
  );
}
