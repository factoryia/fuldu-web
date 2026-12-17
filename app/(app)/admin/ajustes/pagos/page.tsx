import { listPaymentProviders } from "@/lib/api";
import { requirePage } from "@/lib/access";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { IntegracionesAdmin } from "@/components/admin/integraciones-admin";

export const metadata = { title: "Pasarelas de pago" };

export default async function AjustesPagosPage() {
  await requirePage("GET_PAGOS");
  const user = await getUser();
  const businessId = user!.businessId!;
  const pasarelas = await withValidSession(() => listPaymentProviders(businessId)).catch(() => []);
  return <IntegracionesAdmin businessId={businessId} pasarelas={pasarelas} />;
}
