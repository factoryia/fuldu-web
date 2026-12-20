import { Stethoscope } from "lucide-react";

import { BackendError, getDocumentosDeProfesiogramas, getFuenteDeProfesiogramas } from "@/lib/api";
import { getAccess, requirePage } from "@/lib/access";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { businessHasModule } from "@/lib/require-module";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { Alert } from "@/components/ui/alert";
import { EmptyState } from "@/components/ui/empty-state";
import { ConsultarProfesiograma } from "@/components/profesiogramas/consultar-profesiograma";
import { DocumentosDeProfesiogramas } from "@/components/profesiogramas/documentos-de-profesiogramas";
import type { DocumentoDeProfesiograma, FuenteDeProfesiogramas } from "@/types";

export const metadata = { title: "Profesiogramas" };

/**
 * Profesiogramas (Equivida, especificacion v1.0 del 21 oct 2026): la
 * auxiliar consulta que examenes lleva un cargo; Direccion Medica conecta la
 * intranet, lee los profesiogramas y valida lo extraido.
 */
export default async function ProfesiogramasPage() {
  const user = await getUser();
  const businessId = user?.businessId;
  if (!businessId || !(await businessHasModule(businessId, "PROFESIOGRAMAS"))) {
    return (
      <PageContainer>
        <EmptyState icon={Stethoscope} title="Profesiogramas no está activo" description="Lo activa el equipo de fuldu." />
      </PageContainer>
    );
  }
  await requirePage("PUT_PROFESIOGRAMAS", "GET_PROFESIOGRAMAS");
  const acceso = await getAccess();
  const consulta = can(acceso, "GET_PROFESIOGRAMAS");
  const administra = can(acceso, "PUT_PROFESIOGRAMAS");

  let documentos: DocumentoDeProfesiograma[] = [];
  let fuente: FuenteDeProfesiogramas | null = null;
  let error: string | null = null;
  try {
    [documentos, fuente] = await Promise.all([
      withValidSession(() => getDocumentosDeProfesiogramas(businessId)),
      administra ? withValidSession(() => getFuenteDeProfesiogramas(businessId)) : Promise.resolve(null),
    ]);
  } catch (e) {
    error = e instanceof BackendError ? e.message : "No se pudieron cargar los profesiogramas.";
  }

  return (
    <PageContainer>
      <PageHeader
        title="Profesiogramas"
        description="Qué exámenes lleva un cargo según el profesiograma vigente de su empresa. Nada se inventa: cada dato dice de qué celda sale y lo confirmas antes de pasarlo a SGM."
      />
      {error ? (
        <Alert variant="error">{error}</Alert>
      ) : (
        <div className="space-y-10">
          {consulta && <ConsultarProfesiograma businessId={businessId} documentos={documentos} />}
          {administra && (
            <section className="space-y-3">
              <h2 className="text-base font-semibold">Documentos y revisión</h2>
              <DocumentosDeProfesiogramas businessId={businessId} documentos={documentos} fuente={fuente} />
            </section>
          )}
        </div>
      )}
    </PageContainer>
  );
}
