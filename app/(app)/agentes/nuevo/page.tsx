import Link from "next/link";
import { ArrowLeft, Bot } from "lucide-react";

import { getBusiness, getSelectableAgentTools, listAgentActions } from "@/lib/api";
import { getAccess, requirePage } from "@/lib/access";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { NuevoAgente } from "@/components/agentes/nuevo-agente";
import { PLANTILLAS_DE_AGENTE } from "@/lib/plantillas-de-agente";
import type { AgentChannel } from "@/types";

export const metadata = { title: "Nuevo agente" };

function esCanalDeAgente(v: string | undefined): v is AgentChannel {
  return v === "META" || v === "INSTAGRAM" || v === "FACEBOOK";
}

/**
 * Crear un agente, en su propia pagina.
 *
 * Desde Cuentas se llega con ?canal=INSTAGRAM y el formulario arranca con el
 * canal puesto, que es la mitad de lo que hay que decidir.
 */
export default async function NuevoAgentePage({
  searchParams,
}: {
  searchParams: Promise<{ canal?: string; plantilla?: string }>;
}) {
  const [user, filtros] = await Promise.all([getUser(), searchParams]);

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

  await requirePage("POST_AGENTES");
  const businessId = user.businessId;

  if (!can(await getAccess(), "POST_AGENTES")) {
    return (
      <PageContainer>
        <EmptyState
          icon={Bot}
          title="Sin permiso para crear agentes"
          description="Puedes ver los agentes del negocio, pero crearlos es cosa de quien lo administra."
        />
      </PageContainer>
    );
  }

  // Elegir herramientas pide verlas y asignarlas (fase 4); sin eso el agente nace
  // sin manuales opcionales y la pantalla solo ensena lo que hay en el negocio.
  const access = await getAccess();
  const eligeHerramientas = can(access, "GET_HERRAMIENTAS_AGENTE") && can(access, "PUT_HERRAMIENTAS_AGENTE");
  const [negocio, acciones, herramientas] = await Promise.all([
    withValidSession(() => getBusiness(businessId)).catch(() => null),
    withValidSession(() => listAgentActions(businessId)).catch(() => []),
    eligeHerramientas
      ? withValidSession(() => getSelectableAgentTools(businessId)).catch(() => null)
      : Promise.resolve(null),
  ]);

  return (
    <PageContainer>
      <Link
        href="/agentes"
        className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Agentes
      </Link>

      <PageHeader
        title="Nuevo agente"
        description="Elige por que canal atiende, mira lo que puede hacer y escribele como tiene que comportarse. El cliente no ve el nombre: es como lo llamas tu."
      />

      <NuevoAgente
        businessId={businessId}
        businessName={negocio?.name ?? "tu negocio"}
        actions={acciones}
        herramientas={herramientas}
        canalInicial={esCanalDeAgente(filtros.canal) ? filtros.canal : null}
        plantilla={PLANTILLAS_DE_AGENTE.find((p) => p.id === filtros.plantilla) ?? null}
      />
    </PageContainer>
  );
}
