import { Wallet } from "lucide-react";

import { getWallet } from "@/lib/api";
import { getAccess } from "@/lib/access";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { PageHeader } from "@/components/layout/page-header";
import { PageContainer } from "@/components/layout/page-container";
import { EmptyState } from "@/components/ui/empty-state";
import { SaldoPanel } from "@/components/ajustes/saldo-panel";

export const metadata = { title: "Ajustes · Saldo" };

export default async function SaldoPage() {
  const user = await getUser();

  if (!user?.businessId || !can(await getAccess(), "GET_FACTURACION")) {
    return (
      <PageContainer>
        <div className="mx-auto max-w-md">
          <EmptyState
            icon={Wallet}
            title="Solo el dueno ve el saldo"
            description="El saldo cubre conversaciones y plantillas de WhatsApp. Un asesor atiende; no recarga."
          />
        </div>
      </PageContainer>
    );
  }

  const businessId = user.businessId;
  const wallet = await withValidSession(() => getWallet(businessId));

  return (
    <PageContainer content>
      <PageHeader
        title="Saldo"
        description="Paga lo que Meta cobra por cada conversacion y cada plantilla."
      />
      <SaldoPanel wallet={wallet} />
    </PageContainer>
  );
}
