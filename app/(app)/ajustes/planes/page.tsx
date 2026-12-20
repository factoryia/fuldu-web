import { Layers } from "lucide-react";
import { unstable_rethrow } from "next/navigation";

import {
  BackendError,
  getBusinessPlan,
  getConsumoIa,
  getCuposIaDePlanes,
  getModeloDeIa,
  getPlanSubscription,
  getPlanSubscriptionCharges,
} from "@/lib/api";
import { agentsOf, channelsOf, teamOf } from "@/lib/server-data";
import { getAccess } from "@/lib/access";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { PlanPicker } from "@/components/ajustes/plan-picker";
import { MiPlan } from "@/components/ajustes/mi-plan";
import { PagoDelPlan } from "@/components/ajustes/pago-del-plan";
import { HistorialDePagos } from "@/components/ajustes/historial-de-pagos";
import type { PlanCharge, PlanSubscriptionView } from "@/types";

export const metadata = { title: "Ajustes · Planes" };

const BILLING_APAGADO: PlanSubscriptionView = {
  wompiReady: false,
  publicKey: null,
  mercadoPagoReady: false,
  subscription: null,
};

/**
 * El plan del negocio: que tiene, como pagarlo y con cual cambiarlo.
 *
 * Con Wompi activo, elegir un plan de pago pide tarjeta, cobra el periodo y
 * renueva solo hasta que cancelen.
 */
export default async function AjustesPlanesPage() {
  const user = await getUser();

  if (!user?.businessId || !can(await getAccess(), "GET_FACTURACION")) {
    return (
      <PageContainer>
        <div className="mx-auto max-w-md">
          <EmptyState
            icon={Layers}
            title="Solo quien configura el negocio ve los planes"
            description="Aqui esta el plan contratado y los que se pueden elegir. Un asesor atiende conversaciones; no configura la empresa."
          />
        </div>
      </PageContainer>
    );
  }

  let plan;
  try {
    plan = await withValidSession(() => getBusinessPlan(user.businessId!));
  } catch (e) {
    unstable_rethrow(e);
    const mensaje =
      e instanceof BackendError
        ? e.message
        : "No se pudo cargar el catalogo de planes.";
    return (
      <PageContainer content>
        <PageHeader
          title="Planes"
          description="El plan de tu negocio y con que puedes cambiarlo."
        />
        <div className="mx-auto max-w-md py-10">
          <EmptyState
            icon={Layers}
            title="No se pudo cargar tu plan"
            description={
              mensaje === "Error interno"
                ? "El servidor fallo al leer los planes. Revisa que la migracion de planes este aplicada y mira el log del backend."
                : mensaje
            }
          />
        </div>
      </PageContainer>
    );
  }

  const businessId = user.businessId;
  const [consumo, cuposIa, equipo, agentes, canales, modelo, billing, cobros] =
    await Promise.all([
      getConsumoIa(businessId).catch(() => null),
      getCuposIaDePlanes(businessId).catch(() => ({}) as Record<string, number>),
      teamOf(businessId).catch(() => null),
      agentsOf(businessId).catch(() => null),
      channelsOf(businessId).catch(() => null),
      getModeloDeIa(businessId).catch(() => null),
      withValidSession(() => getPlanSubscription(businessId)).catch((e) => {
        unstable_rethrow(e);
        return BILLING_APAGADO;
      }),
      getPlanSubscriptionCharges(businessId).catch(() => [] as PlanCharge[]),
    ]);

  return (
    <PageContainer content>
      <PageHeader
        title="Planes"
        description="Tu plan, el pago automatico y con que puedes cambiarlo."
      />

      <MiPlan
        plan={plan.current}
        desde={plan.assignedAt}
        consumo={consumo}
        cupoIaUsd={plan.current ? (cuposIa[plan.current.id] ?? null) : null}
        usuarios={equipo ? equipo.filter((m) => m.enabled).length : null}
        agentes={agentes ? agentes.filter((a) => a.enabled).length : null}
        canales={canales ? canales.length : null}
        modelo={modelo}
      />

      <div className="mt-10">
        <PagoDelPlan
          businessId={businessId}
          plan={plan.current}
          billing={billing}
          defaultEmail={user.email}
        />
      </div>

      {cobros.length > 0 && (
        <div className="mt-6">
          <HistorialDePagos cobros={cobros} />
        </div>
      )}

      <section id="cambiar" className="mt-12 scroll-mt-24 border-t border-border pt-10">
        <h2 className="text-base font-semibold">Cambiar de plan</h2>
        <p className="mt-1 mb-6 text-sm text-muted-foreground">
          {billing.wompiReady
            ? billing.subscription && billing.subscription.status !== "CANCELLED"
              ? "El plan nuevo se cobra y se activa en tu proxima renovacion; hasta entonces sigues con el que pagaste."
              : "Los planes de pago se activan con tarjeta y se renuevan solos."
            : "Compara lo que trae cada uno. Sin pagos en linea activos, elegir no cobra."}
        </p>
        <PlanPicker
          businessId={businessId}
          plan={plan}
          cuposIa={cuposIa}
          billing={billing}
          defaultEmail={user.email}
        />
      </section>
    </PageContainer>
  );
}
