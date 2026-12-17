import { Sparkles } from "lucide-react";

import { getModeloDeIa, listChannels, listIntegrations } from "@/lib/api";
import { getUser } from "@/lib/session";
import { requirePage } from "@/lib/access";
import { withValidSession } from "@/lib/session-guard";
import { fichaDelCanal, fichaDeIntegracion, type ComplementoId } from "@/lib/complementos";
import { PageContainer } from "@/components/layout/page-container";
import { EmptyState } from "@/components/ui/empty-state";
import { AsistenteWorkspace } from "@/components/asistente/asistente-workspace";

export const metadata = { title: "Asistente" };

/**
 * El asistente interno del negocio.
 *
 * Aqui la sesion ya dice quien eres, y es de eso -y no de nada que mande el
 * navegador- de donde sale que el asistente pueda mirar el correo del negocio.
 */
export default async function AsistentePage() {
  const user = await getUser();
  await requirePage("POST_ASISTENTE");

  if (!user?.businessId) {
    return (
      <PageContainer>
        <EmptyState
          icon={Sparkles}
          title="Sin negocio asignado"
          description="El asistente trabaja sobre un negocio, y tu usuario no pertenece a ninguno."
        />
      </PageContainer>
    );
  }

  const instalados = await withValidSession(async () => {
    const [canales, integraciones] = await Promise.all([
      listChannels(user.businessId!).catch(() => []),
      listIntegrations(user.businessId!).catch(() => []),
    ]);
    const delCorreo = canales
      .filter((ch) => ch.provider === "EMAIL")
      .map((ch) => fichaDelCanal(ch.emailProvider));
    const deIntegraciones = integraciones.map((i) => fichaDeIntegracion(i.type));
    return [...delCorreo, ...deIntegraciones].filter((id): id is ComplementoId => id !== null);
  }).catch(() => [] as ComplementoId[]);

  // Que modelo contesta. Si falla la consulta se asume el de mezzi: la
  // cabecera es informativa y no vale la pena tumbar el asistente por ella.
  const modelo = await withValidSession(() => getModeloDeIa(user.businessId!))
    .catch(() => null);

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <AsistenteWorkspace
        modelo={modelo?.activo ? modelo : null}
        businessId={user.businessId}
        nombre={user.name}
        instalados={instalados}
      />
    </div>
  );
}
