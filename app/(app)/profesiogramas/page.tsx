import { Stethoscope } from "lucide-react";

import { BackendError, getCelularesDeProfesiogramas, getDocumentosDeProfesiogramas, getFuenteDeProfesiogramas } from "@/lib/api";
import { getAccess, requirePage } from "@/lib/access";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { businessHasModule } from "@/lib/require-module";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { Alert } from "@/components/ui/alert";
import { EmptyState } from "@/components/ui/empty-state";
import { PantallaDeProfesiogramas } from "@/components/profesiogramas/pantalla-de-profesiogramas";
import type { CelularDeProfesiogramas, DocumentoDeProfesiograma, FuenteDeProfesiogramas } from "@/types";

export const metadata = { title: "Profesiogramas" };

function sinCelulares(e: unknown) {
  if (e instanceof BackendError) return null;
  throw e;
}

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
  let celulares: CelularDeProfesiogramas[] | null = null;
  let error: string | null = null;
  try {
    [documentos, fuente, celulares] = await Promise.all([
      withValidSession(() => getDocumentosDeProfesiogramas(businessId)),
      administra ? withValidSession(() => getFuenteDeProfesiogramas(businessId)) : Promise.resolve(null),
      // Sin esta lista la pantalla sirve igual: un servidor que aún no la tiene no la tumba.
      administra ? withValidSession(() => getCelularesDeProfesiogramas(businessId)).catch(sinCelulares) : Promise.resolve(null),
    ]);
  } catch (e) {
    error = e instanceof BackendError ? e.message : "No se pudieron cargar los profesiogramas.";
  }

  return (
    <PageContainer content>
      <PageHeader title="Profesiogramas" description="Qué exámenes lleva cada cargo, según su empresa." />
      {error ? (
        <Alert variant="error">{error}</Alert>
      ) : (
        <PantallaDeProfesiogramas
          businessId={businessId}
          documentos={documentos}
          fuente={fuente}
          celulares={celulares}
          consulta={consulta}
          administra={administra}
        />
      )}
    </PageContainer>
  );
}
