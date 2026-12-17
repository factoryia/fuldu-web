import Link from "next/link";
import { Bot, MessagesSquare } from "lucide-react";

import {
  getAutoClose,
  getDataFieldsOverview,
  listAgentFollowUps,
  listAgents,
  listKnowledge,
} from "@/lib/api";
import { getAccess, requirePage } from "@/lib/access";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { PageHeader } from "@/components/layout/page-header";
import { PageContainer } from "@/components/layout/page-container";
import { Alert } from "@/components/ui/alert";
import { EmptyState } from "@/components/ui/empty-state";
import { AgentCard } from "@/components/agentes/agent-card";
import { NewAgent } from "@/components/agentes/new-agent";

export const metadata = { title: "Agentes" };

export default async function AgentesPage() {
  const user = await getUser();

  if (!user?.businessId) {
    return (
      <PageContainer>
        <EmptyState
          icon={Bot}
          title="Sin negocio asignado"
          description="Los agentes pertenecen a un negocio, y tu usuario no pertenece a ninguno."
        />
      </PageContainer>
    );
  }

  await requirePage("GET_AGENTES");
  const businessId = user.businessId;
  const access = await getAccess();
  const puedeEditar = can(access, "PUT_AGENTES");
  const puedeCrear = can(access, "POST_AGENTES");
  const puedeBorrar = can(access, "DELETE_AGENTES");
  // Los seguimientos los cambia el permiso de Ajustes, no el de agentes: son
  // mensajes que el cliente recibe sin que nadie los revise.
  const puedeEditarSeguimientos = can(access, "PUT_SEGUIMIENTOS_AGENTE");

  const [agents, documentos, seguimientos, cierre, datos] = await Promise.all([
    withValidSession(() => listAgents(businessId)),
    // Solo para avisar si no hay conocimiento: un agente sin nada que
    // consultar responde de forma generica, y conviene decirlo antes de que
    // el negocio lo active y se lleve la sorpresa con un cliente delante.
    withValidSession(() => listKnowledge(businessId)).catch(() => []),
    // Si fallan, cada tarjeta lo dice en su seccion y el resto de la pagina
    // sirve igual.
    withValidSession(() => listAgentFollowUps(businessId)).catch(() => null),
    withValidSession(() => getAutoClose(businessId)).catch(() => null),
    withValidSession(() => getDataFieldsOverview(businessId)).catch(() => null),
  ]);

  const conConocimiento = documentos.some((d) => d.usable);

  return (
    <PageContainer>
      <PageHeader
        title="Agentes"
        description="Asistentes que responden a tus clientes usando la informacion de tu negocio."
        action={
          puedeCrear || puedeEditar ? (
            <div className="flex flex-wrap gap-2">
              {puedeEditar && agents.length > 0 && (
                <Link
                  href="/agentes/chat-de-prueba"
                  className="inline-flex h-9 items-center gap-2 rounded-lg border border-border px-3 text-sm font-medium hover:bg-muted"
                >
                  <MessagesSquare className="size-4" aria-hidden />
                  Chat de prueba
                </Link>
              )}
              {puedeCrear && <NewAgent />}
            </div>
          ) : undefined
        }
      />

      {agents.length > 0 && !conConocimiento && (
        <Alert variant="info" className="mb-6">
          Todavia no tienes conocimiento cargado. Tus agentes responderan de forma generica
          hasta que subas documentos en Conocimiento.
        </Alert>
      )}

      {agents.length === 0 ? (
        <div className="mx-auto max-w-md">
          <EmptyState
            icon={Bot}
            title="Todavia no tienes agentes"
            description={
              puedeCrear
                ? "Pulsa Nuevo agente. Mira que puede hacer, cuentale el encargo —o pega lo que ya te escribio ChatGPT— y revisas el manual antes de guardarlo."
                : "El dueno del negocio aun no ha creado ninguno."
            }
          />
        </div>
      ) : (
        <div className="space-y-4">
          {agents.map((a) => (
            <AgentCard
              key={a.id}
              businessId={businessId}
              agent={a}
              followUps={seguimientos?.find((s) => s.agentId === a.id) ?? null}
              autoClose={cierre}
              canEditFollowUps={puedeEditarSeguimientos}
              canDataFields={{
                editar: can(access, "PUT_CAMPOS_AGENTE"),
                crear: can(access, "POST_CAMPOS_AGENTE"),
                quitar: can(access, "DELETE_CAMPOS_AGENTE"),
              }}
              canEdit={puedeEditar}
              canDelete={puedeBorrar}
              canTools={{
                ver: can(access, "GET_HERRAMIENTAS_AGENTE"),
                editar: can(access, "PUT_HERRAMIENTAS_AGENTE"),
              }}
              dataFields={datos?.agents.find((d) => d.agentId === a.id)?.fields ?? (datos ? [] : null)}
              dataCatalog={datos?.catalog ?? []}
              dataSuggestions={datos?.suggestions ?? []}
            />
          ))}
        </div>
      )}
    </PageContainer>
  );
}
