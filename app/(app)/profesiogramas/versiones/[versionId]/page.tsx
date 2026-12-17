import { Stethoscope } from "lucide-react";

import { BackendError, getVersionDeProfesiograma } from "@/lib/api";
import { requirePage } from "@/lib/access";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { businessHasModule } from "@/lib/require-module";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { Alert } from "@/components/ui/alert";
import { ButtonLink } from "@/components/ui/button-link";
import { EmptyState } from "@/components/ui/empty-state";
import { RevisionDeVersion } from "@/components/profesiogramas/revision-de-version";
import type { DetalleDeVersion } from "@/types";

export const metadata = { title: "Revisar profesiograma" };

/** La revision de una version: lo extraido celda por celda, los avisos y validar o rechazar. */
export default async function VersionPage({ params }: { params: Promise<{ versionId: string }> }) {
  const user = await getUser();
  const businessId = user?.businessId;
  if (!businessId || !(await businessHasModule(businessId, "PROFESIOGRAMAS"))) {
    return (
      <PageContainer>
        <EmptyState icon={Stethoscope} title="Profesiogramas no está activo" description="Lo activa el equipo de mezzi." />
      </PageContainer>
    );
  }
  await requirePage("PUT_PROFESIOGRAMAS");
  const { versionId } = await params;

  let detalle: DetalleDeVersion | null = null;
  let error: string | null = null;
  try {
    detalle = await withValidSession(() => getVersionDeProfesiograma(businessId, versionId));
  } catch (e) {
    error = e instanceof BackendError ? e.message : "No se pudo cargar la versión.";
  }

  return (
    <PageContainer>
      <PageHeader
        title="Revisar profesiograma"
        description="Compara lo extraído con el archivo. Solo lo validado se usa en las consultas."
        action={
          <ButtonLink href="/profesiogramas" variant="outline" size="sm">
            Volver
          </ButtonLink>
        }
      />
      {error || !detalle ? (
        <Alert variant="error">{error ?? "No se encontró la versión."}</Alert>
      ) : (
        <RevisionDeVersion businessId={businessId} detalle={detalle} />
      )}
    </PageContainer>
  );
}
