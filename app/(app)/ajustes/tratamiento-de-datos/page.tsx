import { Plug } from "lucide-react";

import { getDataConsent } from "@/lib/api";
import { getAccess } from "@/lib/access";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { PageHeader } from "@/components/layout/page-header";
import { PageContainer } from "@/components/layout/page-container";
import { EmptyState } from "@/components/ui/empty-state";
import { DataConsentForm } from "@/components/ajustes/data-consent-form";

export const metadata = { title: "Ajustes · Tratamiento de datos" };

export default async function TratamientoDeDatosPage() {
  const user = await getUser();

  if (!user?.businessId || !can(await getAccess(), "GET_TRATAMIENTO_DATOS")) {
    return (
      <PageContainer>
        <div className="mx-auto max-w-md">
          <EmptyState
            icon={Plug}
            title="Solo el dueno configura esto"
            description="Decidir que autorizacion se le pide a los clientes no es una tarea de la bandeja."
          />
        </div>
      </PageContainer>
    );
  }

  const settings = await withValidSession(() => getDataConsent(user.businessId!));

  return (
    <PageContainer content>
      <PageHeader
        title="Tratamiento de datos"
        description="Pide autorizacion antes de atender, y deja constancia de quien la dio."
      />

      <DataConsentForm businessId={user.businessId} settings={settings} />
    </PageContainer>
  );
}
