import { Plug } from "lucide-react";

import { getAgentResume, getAutoClose, getContextReset, getDeactivation } from "@/lib/api";
import { getAccess } from "@/lib/access";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { PageHeader } from "@/components/layout/page-header";
import { PageContainer } from "@/components/layout/page-container";
import { EmptyState } from "@/components/ui/empty-state";
import { AutoCloseForm } from "@/components/ajustes/auto-close-form";
import { DeactivationForm } from "@/components/ajustes/deactivation-form";
import { AgentResumeForm } from "@/components/ajustes/agent-resume-form";
import { ContextResetForm } from "@/components/ajustes/context-reset-form";

export const metadata = { title: "Ajustes · Conversaciones" };

export default async function ConversacionesAjustesPage() {
  const user = await getUser();

  if (!user?.businessId || !can(await getAccess(), "GET_AJUSTES_CONVERSACIONES")) {
    return (
      <PageContainer>
        <div className="mx-auto max-w-md">
          <EmptyState
            icon={Plug}
            title="Solo el dueno configura esto"
            description="Decide que se les manda a los clientes de toda la empresa y cuando se les cierra la conversacion."
          />
        </div>
      </PageContainer>
    );
  }

  const businessId = user.businessId;
  // Las cuatro en paralelo: son peticiones independientes y encadenarlas solo
  // sumaria latencias.
  const [settings, abandono, retoma, reinicio] = await withValidSession(() =>
    Promise.all([
      getAutoClose(businessId),
      getDeactivation(businessId),
      getAgentResume(businessId),
      getContextReset(businessId),
    ]),
  );

  return (
    <PageContainer content>
      <PageHeader
        title="Conversaciones"
        description="Que hace el bot cuando un cliente deja de responder, cuando se esconden las conversaciones que nunca llegaron a serlo, cuando vuelve el agente a un chat donde lo apagaron y cuando empieza una atencion nueva."
      />

      <AutoCloseForm businessId={businessId} settings={settings} />

      <DeactivationForm businessId={businessId} settings={abandono} />

      <AgentResumeForm businessId={businessId} settings={retoma} />

      <ContextResetForm businessId={businessId} settings={reinicio} />
    </PageContainer>
  );
}
