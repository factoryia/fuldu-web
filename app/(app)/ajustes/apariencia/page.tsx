import { Palette } from "lucide-react";

import { getSetup } from "@/lib/api";
import { getAccess } from "@/lib/access";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { PageHeader } from "@/components/layout/page-header";
import { PageContainer } from "@/components/layout/page-container";
import { EmptyState } from "@/components/ui/empty-state";
import { AparienciaForm } from "@/components/ajustes/apariencia-form";

export const metadata = { title: "Ajustes · Apariencia" };

export default async function AparienciaPage() {
  const user = await getUser();

  if (!user?.businessId || !can(await getAccess(), "GET_NEGOCIO")) {
    return (
      <PageContainer>
        <div className="mx-auto max-w-md">
          <EmptyState
            icon={Palette}
            title="Solo el dueno personaliza el panel"
            description="El color y el nombre del panel se ven en todo el equipo. Un asesor atiende; no cambia la apariencia."
          />
        </div>
      </PageContainer>
    );
  }

  const setup = await withValidSession(getSetup);

  return (
    <PageContainer content>
      <PageHeader
        title="Apariencia"
        description="Tema, color, tipografia y tamano del panel. El logo se cambia en Perfil."
      />
      <AparienciaForm
        legalName={setup.name}
        displayName={setup.displayName ?? null}
        accentColor={setup.accentColor ?? null}
      />
    </PageContainer>
  );
}
