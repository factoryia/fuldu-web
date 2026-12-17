import { Plug } from "lucide-react";

import { getPqrsEmail, listPqrsModules } from "@/lib/api";
import { getAccess } from "@/lib/access";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { businessHasModule } from "@/lib/require-module";
import { PageHeader } from "@/components/layout/page-header";
import { PageContainer } from "@/components/layout/page-container";
import { EmptyState } from "@/components/ui/empty-state";
import { PqrsEmailForm } from "@/components/ajustes/pqrs-email-form";

export const metadata = { title: "Ajustes · Correos PQRS" };

export default async function CorreosPqrsPage() {
  const user = await getUser();

  if (!user?.businessId || !can(await getAccess(), "GET_CORREOS_PQRS")) {
    return (
      <PageContainer>
        <div className="mx-auto max-w-md">
          <EmptyState
            icon={Plug}
            title="Solo el dueno configura esto"
            description="Decide a que areas de la empresa llega cada tipo de caso."
          />
        </div>
      </PageContainer>
    );
  }

  const businessId = user.businessId;
  if (!(await businessHasModule(businessId, "PQRS"))) {
    return (
      <PageContainer>
        <div className="mx-auto max-w-md">
          <EmptyState
            icon={Plug}
            title="Este negocio no usa PQRS"
            description="Activalo en Ajustes → Perfil si atiendes quejas o reclamos."
          />
        </div>
      </PageContainer>
    );
  }
  const [config, modulos] = await withValidSession(() =>
    Promise.all([getPqrsEmail(businessId), listPqrsModules(businessId)]),
  );

  return (
    <PageContainer>
      <PageHeader
        title="Correos PQRS"
        description="A que area de la empresa llega cada tipo de caso. Los avisos salen a nombre de tu negocio."
      />

      <PqrsEmailForm businessId={businessId} modules={modulos} initial={config} />
    </PageContainer>
  );
}
