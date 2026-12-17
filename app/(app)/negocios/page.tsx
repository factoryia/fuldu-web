import { redirect } from "next/navigation";
import { Building2, CheckCircle2, Clock, PauseCircle, Plus, SearchX } from "lucide-react";

import { listPlans, listPlatformBusinesses } from "@/lib/api";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { formatNumero } from "@/lib/format";
import { PageHeader } from "@/components/layout/page-header";
import { PageContainer } from "@/components/layout/page-container";
import { ButtonLink } from "@/components/ui/button-link";
import { EmptyState } from "@/components/ui/empty-state";
import { UrlPagination } from "@/components/ui/url-pagination";
import { BusinessFilters } from "@/components/negocios/business-filters";
import { BusinessTable } from "@/components/negocios/business-table";
import { SuperadminMetricCard } from "@/components/superadmin/superadmin-metric-card";
import {
  BUSINESS_STATUSES,
  PROVIDERS,
  type BusinessStatus,
  type InboxProvider,
  type PlanRef,
} from "@/types";

export const metadata = { title: "Negocios" };

/**
 * El censo de negocios: el punto de consulta operativa de la plataforma.
 *
 * Contesta, en este orden, tres preguntas: como esta la cartera -las cuatro
 * cifras de arriba-, quien cumple una condicion concreta -los filtros- y que
 * tiene cada uno -la tabla, con su plan-. La analitica de la plataforma es otra
 * pantalla, {@code /plataforma}, y la ficha de un negocio es otra mas.
 *
 * <h3>Todo se resuelve en el servidor</h3>
 *
 * La lista viene paginada, asi que los filtros van en la consulta y no en el
 * navegador: filtrar las veinticinco filas que ya llegaron esconderia el resto
 * y dejaria el contador diciendo un total que no coincide con lo que se ve. Los
 * filtros viajan en la URL, asi que el resultado es enlazable, sobrevive a un
 * refresco y el boton de atras hace lo que se espera.
 *
 * <h3>Las cuatro cifras no responden a los filtros</h3>
 *
 * Son el estado de la cartera entera y salen del mismo conteo que alimenta
 * {@code /plataforma}: no hay un segundo calculo que pueda decir otra cosa. Si
 * bajaran con cada filtro no habria contra que comparar lo que se esta mirando.
 * Lo que si responde a los filtros es el "1-25 de N" de abajo.
 *
 * Los tres estados suman el total, que es justo lo que las hace legibles: cada
 * tarjeta es tambien un filtro, y entre las tres esta cada negocio una vez.
 *
 * <h3>Sobre el guardia de aqui</h3>
 *
 * Es de experiencia, no de seguridad: quien no sea super admin no deberia ver
 * esta pantalla, pero quien la abra a mano igual se encuentra un 403 del
 * backend, que es donde vive el permiso de verdad. Mismo criterio que
 * {@code /plataforma}.
 */
export default async function BusinessesPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    status?: string;
    plan?: string;
    provider?: string;
    page?: string;
  }>;
}) {
  const [user, filtros] = await Promise.all([getUser(), searchParams]);
  if (user?.role !== "SUPER_ADMIN") redirect("/");

  const q = filtros.q?.trim() || undefined;
  const status = estadoValido(filtros.status);
  const provider = proveedorValido(filtros.provider);
  const plan = filtros.plan || undefined;
  const page = Number(filtros.page ?? 0) || 0;

  /*
    Los planes se piden para el selector, no para la tabla: cada fila ya trae el
    suyo. Se piden con los retirados incluidos -y se marcan- porque un negocio
    que quedo en un plan archivado tiene que poder encontrarse; los retirados
    que no tiene nadie se dejan fuera para que el selector no crezca con
    opciones que no devuelven ninguna fila.
  */
  const [directorio, catalogo] = await withValidSession(() =>
    Promise.all([
      listPlatformBusinesses({ q, status, plan, provider, page }),
      listPlans(true),
    ]),
  );

  const opcionesDePlan: PlanRef[] = catalogo
    .filter((p) => p.active || p.businesses > 0)
    .map((p) => ({ id: p.id, title: p.title, active: p.active }));

  const { items, total, size, summary } = directorio;
  const hayFiltros = Boolean(q || status || plan || provider);

  // Sin ningun negocio dado de alta no hay nada que filtrar ni que contar: la
  // pantalla es la invitacion a crear el primero, no una tabla vacia con cuatro
  // ceros encima.
  if (summary.total === 0) {
    return (
      <PageContainer>
        <PageHeader
          title="Negocios"
          description="Cada negocio tiene su propia bandeja, gestionada por nosotros o del cliente."
        />
        <div className="rounded-xl border border-border bg-card">
          <EmptyState
            icon={Building2}
            title="Todavia no hay negocios"
            description="Puedes crearles la cuenta en Chatwoot o conectar la que el cliente ya tenga en YCloud."
            action={
              <ButtonLink href="/negocios/nuevo">
                <Plus aria-hidden />
                Crear el primero
              </ButtonLink>
            }
          />
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <PageHeader
        title="Negocios"
        description="Quien hay, en que estado, con que plan y por donde recibe."
        action={
          <ButtonLink href="/negocios/nuevo">
            <Plus aria-hidden />
            Nuevo negocio
          </ButtonLink>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SuperadminMetricCard
          icon={Building2}
          label="Negocios"
          value={formatNumero(summary.total)}
          footer={
            <span className="font-normal text-[var(--sa-text-secondary)]">
              {summary.withoutSetup === 0
                ? "todos terminaron el asistente"
                : `${formatNumero(summary.withoutSetup)} sin configurar`}
            </span>
          }
        />
        <SuperadminMetricCard
          icon={CheckCircle2}
          label="Activos"
          value={formatNumero(summary.active)}
          footer={
            <span className="font-normal text-[var(--sa-text-secondary)]">
              {porcentaje(summary.active, summary.total)}% de la cartera
            </span>
          }
        />
        {/* Pendientes cierra el reparto: los tres estados suman el total, asi
            que entre las tres tarjetas esta cada negocio una vez. Ademas es la
            cola de trabajo -el alta que se quedo sin bandeja- y no una cifra
            elegida para completar cuatro huecos. */}
        <SuperadminMetricCard
          icon={Clock}
          label="Pendientes"
          value={formatNumero(summary.pending)}
          footer={
            <span className="font-normal text-[var(--sa-text-secondary)]">
              {summary.pending === 0 ? "ninguno sin conectar" : "dados de alta, sin conectar"}
            </span>
          }
        />
        <SuperadminMetricCard
          icon={PauseCircle}
          label="Suspendidos"
          value={formatNumero(summary.suspended)}
          footer={
            <span className="font-normal text-[var(--sa-text-secondary)]">
              hoy. No se guarda cuando se suspendio cada uno
            </span>
          }
        />
      </div>

      <div className="space-y-4">
        <BusinessFilters planes={opcionesDePlan} />

        {total === 0 ? (
          <div className="rounded-xl border border-border bg-card">
            <EmptyState
              icon={SearchX}
              title="Sin resultados"
              description={
                hayFiltros
                  ? "Ningun negocio coincide con lo que estas buscando."
                  : "No hay negocios que mostrar."
              }
              action={
                hayFiltros ? (
                  <ButtonLink href="/negocios" variant="outline">
                    Quitar filtros
                  </ButtonLink>
                ) : null
              }
            />
          </div>
        ) : (
          <>
            <BusinessTable businesses={items} />
            <UrlPagination page={page} size={size} total={total} basePath="/negocios" />
          </>
        )}
      </div>
    </PageContainer>
  );
}

function porcentaje(parte: number, total: number): number {
  return total === 0 ? 0 : Math.round((parte * 100) / total);
}

/*
  Un valor que no esta en el enum se descarta en vez de mandarse al backend, que
  responderia 400 y tumbaria la pantalla entera. Viene de una URL que alguien
  pudo editar o compartir a medias: ensenarla sin ese filtro es mejor.

  Las dos listas son las del selector -BUSINESS_STATUSES y PROVIDERS-, no unas
  copias: dos listas del mismo enum acaban ofreciendo una opcion que la pagina
  descarta en silencio.
*/
function estadoValido(valor?: string): BusinessStatus | undefined {
  return BUSINESS_STATUSES.find((e) => e === valor);
}

function proveedorValido(valor?: string): InboxProvider | undefined {
  return PROVIDERS.find((p) => p === valor);
}
