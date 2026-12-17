import { Megaphone } from "lucide-react";

import { unstable_rethrow } from "next/navigation";

import { BackendError, getAnunciosVistos, getCampanas, listAgents } from "@/lib/api";
import { getUser } from "@/lib/session";
import { requirePage } from "@/lib/access";
import { withValidSession } from "@/lib/session-guard";
import { businessHasModule } from "@/lib/require-module";
import { PageHeader } from "@/components/layout/page-header";
import { PageContainer } from "@/components/layout/page-container";
import { Alert } from "@/components/ui/alert";
import { EmptyState } from "@/components/ui/empty-state";
import { CampanasPanel } from "@/components/campanas/campanas-panel";
import type { AiAgent, AnuncioVisto, ReglaCampana } from "@/types";

export const metadata = { title: "Campañas" };

/**
 * El enfoque del agente segun el anuncio del que llega el cliente.
 *
 * MvL pauta un video por servicio y cambia la pauta cada semana. Escribir el
 * enfoque aqui, y no en las instrucciones de cada agente, es lo que permite
 * cambiar de campaña sin tocar como atiende el agente al resto de clientes.
 */
export default async function CampanasPage() {
  const user = await getUser();

  if (!user?.businessId) {
    return (
      <PageContainer>
        <EmptyState
          icon={Megaphone}
          title="Sin negocio asignado"
          description="Las campañas son de un negocio, y tu usuario no pertenece a ninguno."
        />
      </PageContainer>
    );
  }

  await requirePage("GET_CAMPANAS");

  if (!(await businessHasModule(user.businessId, "CAMPAIGNS"))) {
    return (
      <PageContainer>
        <EmptyState
          icon={Megaphone}
          title="Este negocio no tiene campañas"
          description="Es un módulo que por ahora se activa desde la plataforma. Escríbenos si lo necesitas."
        />
      </PageContainer>
    );
  }

  const businessId = user.businessId;
  let datos: { reglas: ReglaCampana[]; anuncios: AnuncioVisto[]; agentes: AiAgent[] } | null = null;
  let motivo: string | null = null;
  try {
    const [reglas, anuncios, agentes] = await withValidSession(() =>
      Promise.all([getCampanas(businessId), getAnunciosVistos(businessId), listAgents(businessId)]),
    );
    datos = { reglas, anuncios, agentes };
  } catch (e) {
    // withValidSession hace redirect() ante 401. Si se traga, Next muestra
    // "Algo salio mal" con digest en vez de mandar a login.
    unstable_rethrow(e);
    motivo = e instanceof BackendError ? e.message : String(e);
  }

  return (
    <PageContainer content>
      <PageHeader
        title="Campañas"
        description="Según el anuncio del que llega el cliente, quién lo atiende y con qué enfoque empieza."
      />

      {datos ? (
        <CampanasPanel businessId={businessId} {...datos} />
      ) : (
        <Alert variant="error">{motivo ?? "No se pudieron cargar las campañas."}</Alert>
      )}
    </PageContainer>
  );
}
