import { Brain } from "lucide-react";

import { BackendError, listLearnings } from "@/lib/api";
import { getUser } from "@/lib/session";
import { requirePage } from "@/lib/access";
import { withValidSession } from "@/lib/session-guard";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { Alert } from "@/components/ui/alert";
import { EmptyState } from "@/components/ui/empty-state";
import { ColaDeAprendizaje } from "@/components/conocimiento/cola-de-aprendizaje";
import type { Learning } from "@/types";

export const metadata = { title: "Lo que aprende el agente" };

/**
 * La cola de aprendizaje.
 *
 * Existe porque lo que entra al conocimiento sale por boca del negocio a
 * clientes reales. Entre "esto lo dijo alguien en un chat" y "esto se lo digo
 * a un cliente" tiene que haber una persona, y esta pantalla es ese hueco.
 */
export default async function AprendizajesPage() {
  const user = await getUser();
  await requirePage("GET_APRENDIZAJES");

  if (!user?.businessId) {
    return (
      <PageContainer>
        <EmptyState
          icon={Brain}
          title="Sin negocio asignado"
          description="El agente aprende sobre un negocio, y tu usuario no pertenece a ninguno."
        />
      </PageContainer>
    );
  }

  let cola: Learning[] | null = null;
  let motivo: string | null = null;
  try {
    cola = await withValidSession(() => listLearnings(user.businessId!));
  } catch (e) {
    motivo = e instanceof BackendError ? `${e.status} ${e.message}` : String(e);
  }

  return (
    <PageContainer content>
      <PageHeader
        title="Lo que aprende el agente"
        description="Lo que le ensenas pasa por aqui antes de que lo use con un cliente."
      />

      <div className="space-y-6">
        <Alert variant="info">
          Nada de esta lista lo sabe el agente todavia. Solo al{" "}
          <strong>aprobar</strong> se guarda en su conocimiento, y desde ese
          momento puede decirselo a un cliente.
        </Alert>

        {motivo ? (
          <Alert variant="error">No se pudo cargar la cola: {motivo}</Alert>
        ) : (
          <ColaDeAprendizaje businessId={user.businessId} iniciales={cola ?? []} />
        )}
      </div>
    </PageContainer>
  );
}
