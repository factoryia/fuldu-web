import { Bot } from "lucide-react";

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
import { PageContainer } from "@/components/layout/page-container";
import { Alert } from "@/components/ui/alert";
import { EmptyState } from "@/components/ui/empty-state";
import { AgentCard } from "@/components/agentes/agent-card";
import { AgentesVista } from "@/components/agentes/agentes-vista";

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
      <AgentesVista
        puedeCrear={puedeCrear}
        puedeProbar={puedeEditar && agents.length > 0}
        aviso={
          agents.length > 0 && !conConocimiento ? (
            <Alert variant="info">
              Todavia no tienes conocimiento cargado. Tus agentes responderan de forma generica
              hasta que subas documentos en Conocimiento.
            </Alert>
          ) : undefined
        }
        agentes={agents.map((a) => ({
          id: a.id,
          nombre: a.name,
          detalle: a.role || "Agente de la empresa",
          temas: a.topics ?? "",
          estado: !a.enabled ? "Apagado" : a.autoReply ? "Responde solo" : "Solo sugiere",
          activo: a.enabled && a.autoReply,
          ficha: (
            <AgentCard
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
          ),
        }))}
      />
    </PageContainer>
  );
}
