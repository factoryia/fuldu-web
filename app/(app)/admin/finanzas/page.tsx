import { getSalesOverview, getWallet } from "@/lib/api";
import { requirePage } from "@/lib/access";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { FinanzasAdmin } from "@/components/admin/finanzas-admin";

export const metadata = { title: "Finanzas" };

export default async function FinanzasPage() {
  await requirePage("GET_VENTAS");
  const user = await getUser();
  const businessId = user!.businessId!;
  const [wallet, ventas] = await Promise.all([
    withValidSession(() => getWallet(businessId)).catch(() => null),
    // La misma fuente que el inicio de la Tienda: las cifras tienen que coincidir.
    withValidSession(() => getSalesOverview(businessId)).catch(() => null),
  ]);
  return <FinanzasAdmin wallet={wallet} ventas={ventas} />;
}
