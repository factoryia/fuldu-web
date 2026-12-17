import { notFound } from "next/navigation";

import {
  BackendError,
  getBusiness,
  getConsolidadoDeAbastecimiento,
  getPedidoDeAbastecimiento,
  getTrasladoDelPedido,
} from "@/lib/api";
import { requirePage } from "@/lib/access";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { Alert } from "@/components/ui/alert";
import { conLoQueSale } from "@/lib/traslado-del-pedido";
import { TirillaDelTraslado } from "@/components/abastecimiento/tirilla-del-traslado";
import type {
  ConsolidadoDelPedido,
  PedidoDeAbastecimiento,
  TrasladoDelPedido,
} from "@/types";

export const metadata = { title: "Tirilla del traslado" };

/**
 * La tirilla del traslado definitivo de una sede (TRA-05): solo existe cuando
 * la bodega ya registro el despacho, que es cuando las cantidades no cambian.
 */
export default async function TirillaPage({
  params,
}: {
  params: Promise<{ pedidoId: string }>;
}) {
  const { pedidoId } = await params;
  const user = await getUser();
  const businessId = user?.businessId;
  if (!businessId) notFound();
  await requirePage("GET_PEDIDOS_ABASTECIMIENTO");

  let error: string | null = null;
  let datos: {
    pedido: PedidoDeAbastecimiento;
    traslado: TrasladoDelPedido;
    negocio: string;
    maestro: ConsolidadoDelPedido | null;
  } | null = null;
  try {
    const [pedido, traslado, negocio] = await withValidSession(() =>
      Promise.all([
        getPedidoDeAbastecimiento(businessId, pedidoId),
        getTrasladoDelPedido(businessId, pedidoId),
        getBusiness(businessId),
      ]),
    );
    if (conLoQueSale(pedido)) {
      // El factor de cada insumo viene en el consolidado del dia; sin el, la tirilla sale en lo pedido.
      const maestro = await getConsolidadoDeAbastecimiento(
        businessId,
        pedido.orderDate,
      ).catch(() => null);
      datos = { pedido, traslado, negocio: negocio.name, maestro };
    }
    else
      error =
        "La tirilla se imprime después de registrar el despacho, con las cantidades definitivas.";
  } catch (e) {
    error =
      e instanceof BackendError ? e.message : "No se pudo leer el traslado.";
  }

  return (
    <PageContainer>
      <PageHeader
        title="Tirilla del traslado"
        description={
          datos
            ? `${datos.pedido.sedeName}: lo que de verdad sale, en la unidad del POS.`
            : undefined
        }
      />
      {datos ? (
        <TirillaDelTraslado
          negocio={datos.negocio}
          pedido={datos.pedido}
          traslado={datos.traslado}
          maestro={datos.maestro}
        />
      ) : (
        <Alert variant="error">{error}</Alert>
      )}
    </PageContainer>
  );
}
