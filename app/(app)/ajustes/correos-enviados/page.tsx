import { Plug } from "lucide-react";

import { listEmailLog } from "@/lib/api";
import { getAccess } from "@/lib/access";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { PageHeader } from "@/components/layout/page-header";
import { PageContainer } from "@/components/layout/page-container";
import { EmptyState } from "@/components/ui/empty-state";
import { EmailLogTable } from "@/components/ajustes/email-log-table";

export const metadata = { title: "Ajustes · Correos enviados" };

export default async function CorreosEnviadosPage() {
  const user = await getUser();

  if (!user?.businessId || !can(await getAccess(), "GET_CORREOS_ENVIADOS")) {
    return (
      <PageContainer>
        <div className="mx-auto max-w-md">
          <EmptyState
            icon={Plug}
            title="Solo el dueno ve el historial"
            description="Los correos llevan destinatarios internos del negocio."
          />
        </div>
      </PageContainer>
    );
  }

  const entries = await withValidSession(() => listEmailLog(user.businessId!, 200));

  return (
    <PageContainer>
      <PageHeader
        title="Correos enviados"
        description="Todo lo que la plataforma envio en nombre de este negocio: avisos de PQRS y correos de cuenta, con su estado."
      />

      <EmailLogTable entries={entries} />
    </PageContainer>
  );
}
