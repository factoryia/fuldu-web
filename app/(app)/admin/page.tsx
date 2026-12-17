import { unstable_rethrow } from "next/navigation";

import { getInventoryState, getMetrics, getProductSummary, getSalesOverview, getWallet } from "@/lib/api";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { AdminDashboard } from "@/components/admin/admin-dashboard";
import type { InboxMetrics, InventoryState, ProductSummary, SalesOverview, Wallet } from "@/types";

export const metadata = { title: "Tienda" };

const METRICAS_VACIAS: InboxMetrics = {
  fromDay: "",
  toDay: "",
  newConversations: 0,
  previousNewConversations: 0,
  open: 0,
  resolved: 0,
  medianFirstReplySeconds: null,
  aiReplies: 0,
  humanReplies: 0,
  aiShare: 0,
  byDay: [],
  byAgent: [],
};

/**
 * Inicio de la Tienda.
 *
 * Las tres consultas arrancan a la vez y NO se esperan aqui: la pagina se
 * pinta enseguida y cada seccion espera la suya dentro de un Suspense
 * (AdminDashboard). Si una falla, su seccion lo dice; las otras no heredan el
 * error. Una sesion vencida sigue mandando a /logout (unstable_rethrow).
 */
export default async function AdminHomePage() {
  const user = await getUser();
  const businessId = user!.businessId!;

  const resumen = withValidSession(() => getProductSummary(businessId)).catch((e): ProductSummary | null => {
    unstable_rethrow(e);
    return null;
  });
  const metricas = withValidSession(() => getMetrics(businessId, 7)).catch((e): InboxMetrics => {
    unstable_rethrow(e);
    return METRICAS_VACIAS;
  });
  const saldo = withValidSession(() => getWallet(businessId)).catch((e): Wallet | null => {
    unstable_rethrow(e);
    return null;
  });
  const ventas = withValidSession(() => getSalesOverview(businessId)).catch((e): SalesOverview | null => {
    unstable_rethrow(e);
    return null;
  });

  // Agotados y pocas unidades (Inventario, Fase 2). Sin permiso de inventario
  // el backend responde 403 y el aviso no aparece.
  const inventario = withValidSession(() => getInventoryState(businessId)).catch((e): InventoryState | null => {
    unstable_rethrow(e);
    return null;
  });

  return (
    <AdminDashboard
      nombre={user!.name}
      resumen={resumen}
      metricas={metricas}
      saldo={saldo}
      ventas={ventas}
      inventario={inventario}
    />
  );
}
