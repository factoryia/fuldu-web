import { Plug } from "lucide-react";

import { getEscalation } from "@/lib/api";
import { getAccess } from "@/lib/access";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { PageHeader } from "@/components/layout/page-header";
import { PageContainer } from "@/components/layout/page-container";
import { EmptyState } from "@/components/ui/empty-state";
import { AvisosForm } from "@/components/ajustes/avisos-form";

export const metadata = { title: "Ajustes · Avisos" };

export default async function AvisosPage() {
  const user = await getUser();

  if (!user?.businessId || !can(await getAccess(), "GET_AVISOS")) {
    return (
      <PageContainer>
        <div className="mx-auto max-w-md">
          <EmptyState
            icon={Plug}
            title="Solo el dueno configura esto"
            description="Decidir desde que cifra se avisa al equipo no es una tarea de la bandeja."
          />
        </div>
      </PageContainer>
    );
  }

  const settings = await withValidSession(() => getEscalation(user.businessId!));

  return (
    <PageContainer content>
      <PageHeader
        title="Avisos"
        description="Que una conversacion no se te pase por alto, aunque el agente la este atendiendo bien."
      />

      <AvisosForm businessId={user.businessId} settings={settings} />
    </PageContainer>
  );
}
