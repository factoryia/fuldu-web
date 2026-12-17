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
import { CATEGORY_LABEL } from "@/types";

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
  const rubro = setup.category ? CATEGORY_LABEL[setup.category] : "Sin rubro";
  const titular =
    setup.legalType === "COMPANY"
      ? "Empresa"
      : setup.legalType === "NATURAL"
        ? "Persona natural"
        : "Sin titular";
  const documento = setup.taxId
    ? `${setup.legalType === "COMPANY" ? "NIT" : "Cedula"} ${setup.taxId}`
    : null;
  const meta = [rubro, titular, documento].filter(Boolean).join(" · ");

  return (
    <PageContainer content>
      <PageHeader
        title="Negocio"
        description="Los datos con los que te registraste: nombre, logo, titular y rubro."
      />

      <div className="mb-6 flex items-center gap-4 rounded-xl border border-border bg-card p-4 sm:p-5">
        <div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted/40">
          {setup.logoUrl ? (
            // URL firmada que caduca: next/image no aporta aqui.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={setup.logoUrl} alt="" className="size-full object-contain" />
          ) : (
            <Building2 className="size-5 text-muted-foreground" aria-hidden />
          )}
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{setup.name}</p>
          <p className="truncate text-xs text-muted-foreground">{meta}</p>
        </div>
      </div>

      <NegocioForm setup={setup} />
    </PageContainer>
  );
}
