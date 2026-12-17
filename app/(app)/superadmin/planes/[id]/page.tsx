import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Users } from "lucide-react";

import { BackendError, getCupoIaDelPlan, listPlanBusinesses } from "@/lib/api";
import { getUser } from "@/lib/session";
import { formatCop } from "@/lib/format";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { BusinessSearch } from "@/components/negocios/business-search";
import { Dato } from "@/components/negocios/ficha/dato";
import { PlanNegocios } from "@/components/planes/plan-negocios";
import { CupoIaDelPlan } from "@/components/planes/cupo-ia-del-plan";
import { audioDelPlan } from "@/lib/asistentes-personales";
import { CapacidadesPersonalesDelPlan } from "@/components/asistentes-personales/capacidades";
import { PRODUCT_MODULES } from "@/lib/modulos";
import { PLAN_PERIOD_LABEL } from "@/types";

export const metadata = { title: "Plan" };

/**
 * El detalle de un plan: que es y quien lo tiene.
 *
 * Es la pantalla que se abre antes de retirar un plan o de cambiarle el precio,
 * porque las dos cosas afectan a clientes de verdad y la unica forma de saber a
 * cuantos es mirarlo.
 *
 * <h3>Una sola pantalla, sin pestanas</h3>
 *
 * Lo del plan cabe en una tarjeta de seis datos. Esconderla detras de una
 * pestana para ensenar la lista costaria un clic y no ahorraria ninguna
 * consulta: las dos cosas salen de la misma llamada. La ficha de un negocio si
 * tiene pestanas porque cada una trae sus propias filas del servidor.
 *
 * <h3>Editar sigue en el listado</h3>
 *
 * El formulario vive en su dialogo, en {@code /superadmin/planes}. No se
 * duplica aqui: dos formularios del mismo plan son dos sitios donde arreglar el
 * dia que cambie un campo.
 *
 * <h3>Sobre el guardia de aqui</h3>
 *
 * Es de experiencia, no de seguridad. Quien no sea super admin se encuentra un
 * 403 del backend, que es donde vive el permiso de verdad.
 */
export default async function PlanPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const [{ id }, filtros, user] = await Promise.all([params, searchParams, getUser()]);

  if (user?.role !== "SUPER_ADMIN") redirect("/");

  const q = filtros.q?.trim() || undefined;
  const [pagina, cupo, audio] = await Promise.all([
    pedir(() => listPlanBusinesses(id, { q, page: Number(filtros.page ?? 0) || 0 })),
    pedir(() => getCupoIaDelPlan(id)),
    audioDelPlan(id).catch(() => null),
  ]);

  const { plan } = pagina;
  const basePath = `/superadmin/planes/${id}`;

  return (
    <PageContainer>
      <Link
        href="/superadmin/planes"
        className="mb-4 inline-flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" aria-hidden />
        Planes
      </Link>

      <PageHeader
        title={plan.title}
        description={plan.description ?? undefined}
        action={
          plan.active ? (
            <Badge variant="success">Activo</Badge>
          ) : (
            <Badge variant="neutral">Retirado</Badge>
          )
        }
      />

      {!plan.active && (
        <p className="mb-6 rounded-xl border border-[var(--warning)]/30 bg-[var(--warning)]/8 px-3.5 py-2.5 text-sm">
          Este plan esta retirado del catalogo: no se puede asignar a nadie mas. Los
          negocios que lo tienen lo conservan tal cual y siguen apareciendo aqui.
        </p>
      )}

      <section className="mb-6 rounded-xl border border-border bg-card p-4 sm:p-5">
        <h2 className="text-sm font-medium">El plan</h2>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Dato label="Precio">
            {formatCop(plan.priceCents)}
            {/* El equivalente mensual solo cuando el periodo no es mensual:
                repetir el mismo numero dos veces es ruido. */}
            {plan.periodMonths > 1 && (
              <span className="ml-1.5 text-xs text-subtle">
                ({formatCop(plan.monthlyPriceCents)}/mes)
              </span>
            )}
          </Dato>
          <Dato label="Periodo">{PLAN_PERIOD_LABEL[plan.period]}</Dato>
          <Dato label="Agentes permitidos">
            {plan.maxAgents === null ? (
              "Ilimitados"
            ) : (
              <span className="inline-flex items-center gap-1.5">
                <Users className="size-3.5 text-muted-foreground" aria-hidden />
                {plan.maxAgents}
              </span>
            )}
          </Dato>
          <Dato label="Modulos incluidos" vacio="Solo el nucleo">
            {plan.modules.length > 0 ? (
              <span className="flex flex-wrap gap-1">
                {PRODUCT_MODULES.filter((m) => plan.modules.includes(m.id)).map((m) => (
                  <Badge key={m.id} variant="neutral">
                    {m.label}
                  </Badge>
                ))}
              </span>
            ) : null}
          </Dato>
          <Dato label="Negocios con este plan">
            {/* De plan.businesses y NO del total de la lista: con una busqueda
                escrita el total baja a los que coinciden, y este numero es
                cuantos clientes tiene el plan. */}
            {plan.businesses === 0 ? "Ninguno" : String(plan.businesses)}
          </Dato>
        </dl>
      </section>

      <CupoIaDelPlan planId={id} actual={cupo.usd} negocios={plan.businesses} />
      <CapacidadesPersonalesDelPlan planId={id} actorId={user.userId} current={audio} />

      <h2 className="mb-3 text-xs font-medium uppercase tracking-[0.06em] text-subtle">
        Negocios con este plan
      </h2>

      <div className="space-y-4">
        {/* El buscador solo aparece cuando hay algo que buscar: con tres filas
            delante es un control de mas. Se conserva si hay un termino escrito,
            para poder borrarlo aunque no quede ningun resultado. */}
        {(plan.businesses > 0 || q) && <BusinessSearch defaultValue={q} />}

        <PlanNegocios pagina={pagina} basePath={basePath} q={q} />
      </div>
    </PageContainer>
  );
}

/**
 * Una consulta del detalle, con el 404 tratado como lo que es aqui.
 *
 * No se usa {@code withValidSession}: aquel convierte el 404 en cerrar sesion,
 * y esta bien donde nacio -para el dueno de un negocio, "tu negocio no existe"
 * significa que su sesion quedo huerfana-. Aqui no: un plan que no existe no
 * dice nada sobre la sesion del super admin, y pasandolo por alli teclear mal
 * un identificador lo echaria del panel. Mismo criterio que la ficha de un
 * negocio.
 */
async function pedir<T>(consulta: () => Promise<T>): Promise<T> {
  try {
    return await consulta();
  } catch (e) {
    if (e instanceof BackendError && e.status === 401) {
      redirect("/logout?motivo=expirada");
    }
    if (e instanceof BackendError && e.status === 404) notFound();
    throw e;
  }
}
