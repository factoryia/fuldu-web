import { Inbox } from "lucide-react";

import {
  BackendError,
  getBusiness,
  getInboxNow,
  getMetrics,
  getPqrsMetrics,
  getSalesOverview,
  getUsoDeWhatsapp,
  listConversationsPage,
} from "@/lib/api";
import { getAccess } from "@/lib/access";
import { hasModule, type ProductModule } from "@/lib/modulos";
import { can, type Access, type Permission } from "@/lib/permissions";
import { agentsOf, channelsOf, knowledgeOf, setupOf } from "@/lib/server-data";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { panelName } from "@/lib/apariencia";
import { PageContainer } from "@/components/layout/page-container";
import { EmptyState } from "@/components/ui/empty-state";
import { AttentionList } from "@/components/inicio/attention-list";
import { AiPerformance } from "@/components/inicio/ai-performance";
import { ChannelsCard } from "@/components/inicio/channels-card";
import { ConversationsChart } from "@/components/inicio/conversations-chart";
import { DashboardHeader } from "@/components/inicio/dashboard-header";
import { OpsMetrics } from "@/components/inicio/ops-metrics";
import { OpportunitiesCard } from "@/components/inicio/opportunities-card";
import { QueAtenderHoy } from "@/components/inicio/que-atender-hoy";
import { queAtender } from "@/components/inicio/que-atender";
import { RecentActivity } from "@/components/inicio/recent-activity";
import { SetupChecklist } from "@/components/inicio/setup-checklist";
import {
  actividadReciente,
  cambioDeVolumen,
  canalesActivos,
  canalesConProblema,
  contadoresOperativos,
  mensajesDelPeriodo,
  oportunidadesDe,
  priorizarAtencion,
  saludoSegunHora,
} from "@/components/inicio/dashboard-data";

export const metadata = { title: "Inicio" };

const PERIODOS = [1, 7, 30, 90] as const;

function periodoInicio(dias: string | undefined): number {
  const n = Number(dias);
  return PERIODOS.includes(n as (typeof PERIODOS)[number]) ? n : 7;
}

/**
 * Pide un dato de un modulo solo si el negocio lo tiene encendido y quien
 * mira puede abrir su pantalla.
 *
 * undefined = no aplica, null = aplica y fallo. Sin saber los modulos se
 * pregunta igual: el servidor contesta 403 si el modulo esta apagado o falta
 * el permiso, y eso es "no aplica", no un fallo que haya que avisar.
 */
async function siAplica<T>(
  negocio: Promise<{ modules?: readonly ProductModule[] | null } | null>,
  acceso: Promise<Access>,
  modulo: ProductModule,
  pantalla: Permission,
  pedir: () => Promise<T>,
): Promise<T | null | undefined> {
  const [b, a] = await Promise.all([negocio, acceso]);
  if (!can(a, pantalla)) return undefined;
  if (b && !hasModule(b.modules, modulo)) return undefined;
  return pedir().catch((e) => (e instanceof BackendError && e.status === 403 ? undefined : null));
}

export default async function InicioPage({
  searchParams,
}: {
  searchParams: Promise<{ dias?: string }>;
}) {
  const user = await getUser();

  if (!user?.businessId) {
    return (
      <PageContainer>
        <EmptyState
          icon={Inbox}
          title="Sin negocio asignado"
          description="Tu usuario no pertenece a ningún negocio."
        />
      </PageContainer>
    );
  }

  const { dias } = await searchParams;
  const periodo = periodoInicio(dias);
  const businessId = user.businessId;
  // La gráfica pide 7+ días; “Hoy” usa métricas de 1 día y la curva de 7.
  const diasMetricas = periodo === 1 ? 1 : periodo;
  const diasGrafica = periodo === 1 ? 7 : periodo;

  // "Que atender hoy": cada fuente solo si su modulo esta encendido y quien
  // mira puede abrir la pantalla del enlace. Los canales y el pago de
  // WhatsApp se arreglan en Ajustes -> Cuentas, que pide MANAGE_SETTINGS.
  const negocioP = getBusiness(businessId).catch(() => null);
  const accessP = getAccess();
  const canalesP = channelsOf(businessId).catch(() => null);
  const ventasP = siAplica(negocioP, accessP, "CATALOG", "GET_VENTAS", () => getSalesOverview(businessId));
  const pqrsP = siAplica(negocioP, accessP, "PQRS", "GET_PQRS", () => getPqrsMetrics(businessId));
  const usoP = Promise.all([accessP, canalesP]).then(([access, cs]) =>
    can(access, "GET_CANALES") && cs?.some((c) => c.provider === "YCLOUD" || c.provider === "META")
      ? getUsoDeWhatsapp(businessId).catch(() => null)
      : undefined,
  );

  // Los contadores salen de la bandeja contada en el servidor (getInboxNow),
  // sobre todas las conversaciones del negocio. La pagina de 50 chats solo
  // alimenta la lista de recientes que piden atencion.
  const [
    page,
    ahora,
    metricas,
    metricasGrafica,
    agentes,
    documentos,
    setup,
    canalesLeidos,
    access,
    ventas,
    pqrs,
    usoDeWhatsapp,
  ] = await Promise.all([
    withValidSession(() => listConversationsPage(businessId, { limit: 50, counts: false })),
    getInboxNow(businessId).catch(() => null),
    getMetrics(businessId, diasMetricas).catch(() => null),
    getMetrics(businessId, diasGrafica).catch(() => null),
    agentsOf(businessId).catch(() => []),
    knowledgeOf(businessId).catch(() => []),
    setupOf().catch(() => null),
    canalesP,
    accessP,
    ventasP,
    pqrsP,
    usoP,
  ]);

  const canales = canalesLeidos ?? [];
  const pendientesDeHoy = queAtender({
    bandeja: ahora,
    ventas,
    pqrs,
    canales: can(access, "GET_CANALES") ? canalesLeidos : undefined,
    usoDeWhatsapp,
  });

  const ops = contadoresOperativos(ahora);
  const atencion = priorizarAtencion(page.items);
  const mensajes = mensajesDelPeriodo(metricas);
  const oportunidades = oportunidadesDe(ahora);
  const canalesFilas = canalesActivos(canales, ahora);

  // Las nuevas del periodo frente a los dias justo anteriores, de la misma
  // longitud, como las cuenta el servidor.
  const volumeTotal = metricasGrafica?.newConversations ?? 0;
  const volumeChange = cambioDeVolumen(metricasGrafica);

  const whatsapp = canales.some((c) => c.provider === "YCLOUD" || c.provider === "META");
  const ig = canales.some((c) => c.provider === "INSTAGRAM");
  const conocimientoListo = documentos.some((d) => d.usable);

  const eventos = actividadReciente({
    atencion,
    canalesProblema: canalesConProblema(canales),
  });

  const nombre = user.name?.split(" ")[0] ?? "";
  const nombreNegocio = panelName(setup?.displayName, setup?.name ?? "tu negocio");

  return (
    <PageContainer>
      <div className="w-full space-y-5 lg:space-y-6">
        <DashboardHeader
          saludo={saludoSegunHora()}
          nombre={nombre}
          negocio={nombreNegocio}
          periodo={periodo}
        />

        <QueAtenderHoy datos={pendientesDeHoy} />

        <SetupChecklist
          pasos={[
            {
              id: "wa",
              label: "Conectar WhatsApp",
              href: "/ajustes/cuentas/whatsapp",
              done: whatsapp,
            },
            {
              id: "ig",
              label: "Conectar Instagram",
              href: "/ajustes/cuentas/instagram",
              done: ig,
            },
            {
              id: "agente",
              label: "Crear agente de IA",
              href: "/agentes",
              done: agentes.length > 0,
            },
            {
              id: "conocimiento",
              label: "Configurar base de conocimiento",
              href: "/conocimiento",
              done: conocimientoListo,
            },
          ]}
        />

        <OpsMetrics
          esperando={ops.esperando}
          esperandoMas15={ops.esperandoMas15}
          derivadas={ops.derivadas}
          respondidasHoy={ops.respondidasHoy}
        />

        <div className="grid gap-4 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <AttentionList items={atencion} />
          </div>
          <div className="lg:col-span-5">
            <AiPerformance
              mensajes={mensajes}
              derivadas={ops.derivadas}
              agenteListo={agentes.length > 0}
            />
          </div>
        </div>

        <ConversationsChart
          points={metricasGrafica?.byDay ?? []}
          total={volumeTotal}
          change={volumeChange}
          days={periodo}
          auto={metricasGrafica?.aiReplies ?? 0}
          humanas={metricasGrafica?.humanReplies ?? 0}
        />

        <div className="grid gap-4 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <OpportunitiesCard
              total={oportunidades.total}
              etiquetaDeVenta={oportunidades.etiquetaDeVenta}
              seguimiento={oportunidades.seguimiento}
              cotizacion={oportunidades.cotizacion}
            />
          </div>
          <div className="lg:col-span-5">
            <ChannelsCard filas={canalesFilas} />
          </div>
        </div>

        <RecentActivity eventos={eventos} />
      </div>
    </PageContainer>
  );
}
