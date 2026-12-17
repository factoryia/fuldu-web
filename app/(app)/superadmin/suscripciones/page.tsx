import { redirect } from "next/navigation";
import {
  AlertTriangle,
  CircleDollarSign,
  CreditCard,
  PauseCircle,
} from "lucide-react";

import { BackendError, listPlatformSubscriptions } from "@/lib/api";
import { dinero } from "@/lib/cobro-del-plan";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { Alert } from "@/components/ui/alert";
import { SuperadminMetricCard } from "@/components/superadmin/superadmin-metric-card";
import { TablaDeSuscripciones } from "@/components/superadmin/suscripciones/tabla-de-suscripciones";
import type { PlatformSubscriptions } from "@/types";

export const metadata = { title: "Suscripciones" };

/**
 * Lo que Mezzi cobra cada mes: cuantos negocios pagan, cuanto entra (MRR),
 * quien esta en mora o suspendido, y las acciones reintentar y cancelar.
 *
 * El guardia de aqui es de experiencia; el permiso de verdad es el
 * {@code @PreAuthorize} de {@code /api/platform/subscriptions}.
 */
export default async function SuscripcionesPage() {
  const user = await getUser();
  if (user?.role !== "SUPER_ADMIN") redirect("/");

  let datos: PlatformSubscriptions | null = null;
  let motivo: string | null = null;
  try {
    datos = await withValidSession(() => listPlatformSubscriptions());
  } catch (e) {
    motivo =
      e instanceof BackendError
        ? e.message
        : "No se pudieron cargar las suscripciones.";
  }

  const mrr = datos
    ? Object.entries(datos.mrrCents)
        .map(([moneda, centavos]) => dinero(centavos, moneda))
        .join(" · ") || dinero(0)
    : "—";

  return (
    <PageContainer content>
      <PageHeader
        title="Suscripciones"
        description="El cobro mensual de cada negocio con Wompi: estado, proximo cobro, errores e ingreso mensual."
      />

      {motivo && <Alert variant="error">{motivo}</Alert>}

      {datos && (
        <div className="space-y-6">
          {!datos.wompiReady && (
            <Alert variant="warning">
              Wompi no esta activo en el servidor (WOMPI_ENABLED y las llaves).
              No se hacen cobros hasta que se configure.
            </Alert>
          )}

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <SuperadminMetricCard
              icon={CircleDollarSign}
              label="Ingreso mensual (MRR)"
              value={mrr}
              footer="Activas y en mora sin suspender"
            />
            <SuperadminMetricCard
              icon={CreditCard}
              label="Activas"
              value={String(datos.active)}
              footer="Al dia con su pago"
            />
            <SuperadminMetricCard
              icon={AlertTriangle}
              label="En mora"
              value={String(datos.pastDue)}
              footer="Cobro fallido, en reintentos o gracia"
            />
            <SuperadminMetricCard
              icon={PauseCircle}
              label="Suspendidas"
              value={String(datos.suspended)}
              footer="Se reactivan solas al pagar"
            />
          </div>

          <TablaDeSuscripciones filas={datos.rows} />
        </div>
      )}
    </PageContainer>
  );
}
