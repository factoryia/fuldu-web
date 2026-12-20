import { notFound } from "next/navigation";
import { BarChart3, Clock, Inbox, MessageSquare, MessageSquarePlus } from "lucide-react";

import { getAttentionAnalytics, getMetrics } from "@/lib/api";
import { requirePage } from "@/lib/access";
import { businessHasModule } from "@/lib/require-module";
import { opcional } from "@/lib/consulta-opcional";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { AtencionDeConversaciones } from "@/components/analitica/atencion-de-conversaciones";
import { ErrorDeCarga } from "@/components/analitica/bloques";
import { SECCIONES_DE_LA_BANDEJA, SeccionesDeAnalitica } from "@/components/analitica/secciones";
import { PageHeader } from "@/components/layout/page-header";
import { PageContainer } from "@/components/layout/page-container";
import { EmptyState } from "@/components/ui/empty-state";
import { MetricCard } from "@/components/analitica/metric-card";
import { VolumeChart } from "@/components/analitica/volume-chart";
import { WeekdayChart } from "@/components/analitica/weekday-chart";
import { WhoAnswers } from "@/components/analitica/who-answers";
import { PeriodNav, periodoDe } from "@/components/analitica/period-nav";
import { duracion } from "@/components/analitica/duracion";

export const metadata = { title: "Analitica" };

function hintNuevas(n: number, dias: number) {
  if (n === 0) return `en ${dias} dias`;
  const media = n / dias;
  const cifra = media < 1 ? media.toFixed(1) : String(Math.round(media));
  return `${cifra} al dia`;
}

export default async function AnaliticaPage({
  searchParams,
}: {
  searchParams: Promise<{ dias?: string }>;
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

  const { dias } = await searchParams;
  // Solo se aceptan los periodos de la lista: un valor cualquiera en la URL
  // no deberia poder pedir una ventana arbitraria al backend.
  const periodo = periodoDe(dias);

  const businessId = user.businessId;
  // La atencion de la Fase 3 va aparte: si falla, lo de siempre se ve igual.
  const [m, atencion] = await Promise.all([
    withValidSession(() => getMetrics(businessId, periodo)),
    opcional(() => getAttentionAnalytics(businessId, { days: periodo })),
  ]);
  const respuestas = m.aiReplies + m.humanReplies;

  return (
    <PageContainer>
      <PageHeader
        title="Analitica"
        description="Cuanto entra, quien contesta y cuanto se tarda."
        action={<PeriodNav actual={periodo} />}
      />
      <SeccionesDeAnalitica secciones={SECCIONES_DE_LA_BANDEJA} actual="/analitica" dias={periodo} />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          icon={MessageSquarePlus}
          label="Nuevas"
          value={String(m.newConversations)}
          hint={hintNuevas(m.newConversations, periodo)}
        />
        <MetricCard icon={Inbox} label="Abiertas" value={String(m.open)} hint="ahora mismo" />
        <MetricCard
          icon={MessageSquare}
          label="Respuestas"
          value={String(respuestas)}
          /* "IA y automaticos" y no "agentes": el "sigues ahi" y la despedida
             del cierre automatico tambien van con la IA y hoy no se pueden
             separar. */
          hint={
            respuestas === 0
              ? "en el periodo"
              : `${m.aiShare}% de IA y automaticos`
          }
        />
        <MetricCard
          icon={Clock}
          label="Primera respuesta"
          /* Sin datos se dice, no se pinta un cero: un cero se lee como
             "contestamos al instante". */
          value={
            m.medianFirstReplySeconds === null
              ? "—"
              : duracion(m.medianFirstReplySeconds)
          }
          hint={m.medianFirstReplySeconds === null ? "sin datos aun" : "mediana"}
        />
      </div>

      <div className="mt-3">
        <VolumeChart points={m.byDay} days={periodo} />
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <WeekdayChart points={m.byDay} />
        <WhoAnswers
          aiReplies={m.aiReplies}
          humanReplies={m.humanReplies}
          aiShare={m.aiShare}
          byAgent={m.byAgent}
        />
      </div>

      <div className="mt-6">
        {atencion == null ? (
          <ErrorDeCarga que="los tiempos de atencion" />
        ) : (
          <AtencionDeConversaciones datos={atencion} />
        )}
      </div>
    </PageContainer>
  );
}
