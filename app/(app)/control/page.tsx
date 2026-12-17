import { ShieldCheck } from "lucide-react";

import { BackendError, listarPedidosDeAbastecimiento } from "@/lib/api";
import { getAccess, requirePage } from "@/lib/access";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { businessHasModule } from "@/lib/require-module";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { Alert } from "@/components/ui/alert";
import { CaminoDePasos } from "@/components/abastecimiento/camino-de-pasos";
import { EmptyState } from "@/components/ui/empty-state";
import { ControlDePedidos } from "@/components/abastecimiento/control-de-pedidos";
import type { ResumenDelPedido } from "@/types";

export const metadata = { title: "Control" };

/**
 * Control: los pedidos que envian las sedes, lo que se pasaron de su maximo y
 * por que, y el consolidado de todas las sedes contra la bodega. Quien
 * administra aprueba o devuelve. Modulo SUPPLY.
 */
export default async function ControlPage() {
  const user = await getUser();
  const businessId = user?.businessId;

  if (!businessId || !(await businessHasModule(businessId, "SUPPLY"))) {
    return (
      <PageContainer>
        <EmptyState
          icon={ShieldCheck}
          title="Control no está activo"
          description="Aquí se aprueban los pedidos de las sedes. Lo activa el equipo de mezzi."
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
  const puedeDecidir = can(acceso, "APPROVE_PEDIDOS_ABASTECIMIENTO");

  return (
    <PageContainer>
      <PageHeader
        title="Control"
        description="Aquí llegan los pedidos que envía cada sede desde Abastecimiento. Los apruebas o los devuelves, y ves lo que pide todo el grupo contra la bodega."
      />
      <CaminoDePasos actual="control" />
      {error ? (
        <Alert variant="error">{error}</Alert>
      ) : (
        <ControlDePedidos
          businessId={businessId}
          pedidos={pedidos}
          puedeDecidir={puedeDecidir}
          puedeDespachar={can(acceso, "DISPATCH_PEDIDOS_ABASTECIMIENTO")}
        />
      )}
    </PageContainer>
  );
}
