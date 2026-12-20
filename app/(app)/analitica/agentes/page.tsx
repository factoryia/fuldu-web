import { notFound } from "next/navigation";
import { BarChart3 } from "lucide-react";

import { getAgentExecutions, getAgentsAnalytics } from "@/lib/api";
import { requirePage } from "@/lib/access";
import { businessHasModule } from "@/lib/require-module";
import { getUser } from "@/lib/session";
import { opcional } from "@/lib/consulta-opcional";
import { GRUPOS, nombresDeCanales } from "@/lib/analitica";
import { PageHeader } from "@/components/layout/page-header";
import { PageContainer } from "@/components/layout/page-container";
import { EmptyState } from "@/components/ui/empty-state";
import { AgentesIa } from "@/components/analitica/agentes-ia";
import { ErrorDeCarga } from "@/components/analitica/bloques";
import { FiltroDeAnalitica } from "@/components/analitica/filtro-de-analitica";
import { PeriodNav, periodoDe } from "@/components/analitica/period-nav";
import { SECCIONES_DE_LA_BANDEJA, SeccionesDeAnalitica } from "@/components/analitica/secciones";
import type { AttentionGroup } from "@/types";

export const metadata = { title: "Analitica de agentes" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Solo ids con forma de id: un valor cualquiera en la URL no llega al backend. */
function idDe(valor: string | undefined) {
  return valor && UUID.test(valor) ? valor : null;
}

export default async function AnaliticaDeAgentesPage({
  searchParams,
}: {
  searchParams: Promise<{ dias?: string; agente?: string; canal?: string; grupo?: string; page?: string }>;
}) {
  const user = await getUser();
  // Analitica es un modulo: sin el, ni se pide nada al servidor.
  if (user?.businessId && !(await businessHasModule(user.businessId, "ANALYTICS"))) notFound();
  await requirePage("GET_ANALITICA");

  if (!user?.businessId) {
    return (
      <PageContainer>
        <EmptyState
          icon={BarChart3}
          title="Sin negocio asignado"
          description="La analitica es de un negocio, y tu usuario no pertenece a ninguno."
        />
      </PageContainer>
    );
  }

  const q = await searchParams;
  const dias = periodoDe(q.dias);
  const agente = idDe(q.agente);
  const canal = idDe(q.canal);
  const grupo = GRUPOS.some((g) => g.grupo === q.grupo) ? (q.grupo as AttentionGroup) : null;
  const pagina = Math.max(0, Number.parseInt(q.page ?? "0", 10) || 0);
  const businessId = user.businessId;

  // Cada parte por su lado: si el detalle falla, el resumen se ve igual.
  const [datos, detalle] = await Promise.all([
    opcional(() => getAgentsAnalytics(businessId, { days: dias, agentId: agente, channelId: canal })),
    opcional(() =>
      getAgentExecutions(businessId, { days: dias, agentId: agente, channelId: canal, group: grupo, page: pagina, size: 25 }),
    ),
  ]);

  return (
    <PageContainer>
      <PageHeader
        title="Analitica"
        description="Como atienden los agentes de IA: cuanto, como terminan, cuanto tardan y cuanto cuestan."
        action={<PeriodNav actual={dias} base="/analitica/agentes" filtros={{ agente, canal, grupo }} />}
      />
      <SeccionesDeAnalitica secciones={SECCIONES_DE_LA_BANDEJA} actual="/analitica/agentes" dias={dias} />

      {datos == null ? (
        <ErrorDeCarga que="la analitica de los agentes" />
      ) : (
        <>
          <div className="mb-4 flex flex-wrap gap-3">
            <FiltroDeAnalitica
              parametro="agente"
              etiqueta="Agente"
              todos="Todos los agentes"
              opciones={datos.agents.map((a) => ({ id: a.id, nombre: a.name ?? "Sin nombre" }))}
              base="/analitica/agentes"
            />
            {datos.channels.length > 1 && (
              <FiltroDeAnalitica
                parametro="canal"
                etiqueta="Canal"
                todos="Todos los canales"
                opciones={nombresDeCanales(datos.channels)}
                base="/analitica/agentes"
              />
            )}
          </div>
          <AgentesIa datos={datos} detalle={detalle} dias={dias} filtros={{ agente, canal }} grupo={grupo} />
        </>
      )}
    </PageContainer>
  );
}
