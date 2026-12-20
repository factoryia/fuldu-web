import { Building2 } from "lucide-react";

import { getSetup } from "@/lib/api";
import { getAccess } from "@/lib/access";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { PageHeader } from "@/components/layout/page-header";
import { PageContainer } from "@/components/layout/page-container";
import { EmptyState } from "@/components/ui/empty-state";
import { NegocioForm } from "@/components/ajustes/negocio-form";

export const metadata = { title: "Ajustes · Negocio" };

export default async function AjustesPage() {
  const user = await getUser();

  if (!user?.businessId || !can(await getAccess(), "GET_NEGOCIO")) {
    return (
      <PageContainer>
        <div className="mx-auto max-w-md">
          <EmptyState
            icon={Building2}
            title="Solo el dueno ve el perfil del negocio"
            description="Aqui estan el logo, el titular y el rubro. Un asesor atiende conversaciones; no configura la empresa."
          />
        </div>
      </PageContainer>
    );
  }

  const setup = await withValidSession(getSetup);
  return (
    <PageContainer content>
      <PageHeader
        title="Mi negocio"
        description="Logo, nombre y documento. Los ve todo tu equipo."
      />

      <NegocioForm setup={setup} />
    </PageContainer>
  );
}
