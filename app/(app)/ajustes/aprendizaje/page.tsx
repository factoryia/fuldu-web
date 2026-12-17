import { GraduationCap } from "lucide-react";

import { getVoiceLearning } from "@/lib/api";
import { getAccess } from "@/lib/access";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { PageHeader } from "@/components/layout/page-header";
import { PageContainer } from "@/components/layout/page-container";
import { EmptyState } from "@/components/ui/empty-state";
import { AprendizajeAutomaticoForm } from "@/components/ajustes/aprendizaje-automatico-form";

export const metadata = { title: "Ajustes · Aprendizaje automatico" };

export default async function AprendizajeAjustesPage() {
  const user = await getUser();

  // La pantalla se esconde a quien no configura el negocio, pero la reja de
  // verdad es el backend: sin MANAGE_SETTINGS responde 403 aunque se llame a
  // mano.
  if (!user?.businessId || !can(await getAccess(), "GET_APRENDIZAJE_VOZ")) {
    return (
      <PageContainer>
        <div className="mx-auto max-w-md">
          <EmptyState
            icon={GraduationCap}
            title="Solo el dueno configura esto"
            description="Decide si el agente aprende solo como le escribes a tus clientes y a que hora lo hace."
          />
        </div>
      </PageContainer>
    );
  }

  const businessId = user.businessId;
  const settings = await withValidSession(() => getVoiceLearning(businessId));

  return (
    <PageContainer content>
      <PageHeader
        title="Aprendizaje automatico"
        description="Cuando aprende solo el agente como le hablas a tus clientes."
      />

      <AprendizajeAutomaticoForm businessId={businessId} settings={settings} />
    </PageContainer>
  );
}
