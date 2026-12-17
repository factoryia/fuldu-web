import { MessageSquareQuote } from "lucide-react";

import {
  BackendError,
  getStyle,
  getVoiceProfiles,
  type EstiloDelNegocio,
  type PerfilDeVoz,
} from "@/lib/api";
import { getAccess, requirePage } from "@/lib/access";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { Alert } from "@/components/ui/alert";
import { EmptyState } from "@/components/ui/empty-state";
import { ComoHablamos } from "@/components/conocimiento/como-hablamos";

export const metadata = { title: "Como hablas" };

/**
 * La voz del negocio: en general y con cada persona.
 *
 * Es la hermana de la cola de aprendizaje y conviene no confundirlas: alla
 * se decide QUE sabe el agente, aqui COMO lo dice. Lo aprobado alla entra
 * como CONTEXTO y el prompt lo trata como fuente de verdad; esto entra como
 * manera de escribir y no como dato.
 */
export default async function ComoHablamosPage() {
  const user = await getUser();
  await requirePage("GET_ESTILO");

  if (!user?.businessId) {
    return (
      <PageContainer>
        <EmptyState
          icon={MessageSquareQuote}
          title="Sin negocio asignado"
          description="La voz es la de un negocio, y tu usuario no pertenece a ninguno."
        />
      </PageContainer>
    );
  }

  const businessId = user.businessId;
  const puedeEditar = can(await getAccess(), "PUT_ESTILO");

  let estilo: EstiloDelNegocio | null = null;
  let perfiles: PerfilDeVoz[] = [];
  let motivo: string | null = null;
  try {
    [estilo, perfiles] = await withValidSession(() =>
      Promise.all([getStyle(businessId), getVoiceProfiles(businessId)]),
    );
  } catch (e) {
    motivo = e instanceof BackendError ? e.message : "No se pudo cargar como hablas.";
  }

  return (
    <PageContainer>
      <PageHeader
        title="Como hablas"
        description="El agente imita tu forma de escribir: en general, y con cada persona de la que aprendio."
      />

      {motivo && <Alert variant="error">{motivo}</Alert>}

      {estilo && (
        <ComoHablamos
          businessId={businessId}
          estilo={estilo}
          perfiles={perfiles}
          puedeEditar={puedeEditar}
        />
      )}
    </PageContainer>
  );
}
