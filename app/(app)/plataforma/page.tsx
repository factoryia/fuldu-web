import { redirect } from "next/navigation";
import {
  Building2,
  CalendarRange,
  Coins,
  Layers,
  Star,
  MessageCircle,
  MessageSquarePlus,
  PlugZap,
  Bot,
  Wallet as WalletIcon,
  Activity,
  ClipboardList,
  Unplug,
} from "lucide-react";

import { getPlatformOverview } from "@/lib/api";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { formatCop, formatNumero, formatUsd, nombreDeMes } from "@/lib/format";
import { AltasRecientes } from "@/components/plataforma/altas-recientes";
import { Desglose, type DesgloseFila } from "@/components/plataforma/desglose";
import { PLAN_PERIOD_LABEL, PROVIDER_LABEL, type InboxProvider } from "@/types";
import { SuperadminMetricCard } from "@/components/superadmin/superadmin-metric-card";
import { SuperadminTrend } from "@/components/superadmin/superadmin-trend";

export const metadata = { title: "Plataforma" };

/**
 * El panel de quien administra mezzi.
 *
 * Contesta tres preguntas en este orden: cuantos clientes hay, cuantos llegaron
 * a usar lo que contrataron y cuanto se movio este mes. La analitica de un
 * negocio concreto es otra pantalla, con su negocio y su permiso.
 *
 * <b>El ingreso que sale aqui es ESTIMADO, y la pantalla lo dice en cada
 * sitio donde aparece.</b> No hay pasarela conectada y no existe ningun apunte
 * de pago: es lo que valdrian los planes que hoy tienen asignados los negocios
 * activos, segun el precio del catalogo. Llamarlo "facturado" o "MRR" a secas
 * seria afirmar que se cobro algo que nadie cobro.
 *
 * <b>Lo que esta pantalla sigue sin tener.</b> No hay grafica de evolucion: no
 * se guarda la historia de los planes asignados, asi que una linea temporal
 * habria que inventarla. Tampoco hay porcentaje de consumo del agente: el saldo
 * existe, pero nada lo debita todavia.
 *
 * El guardia de aqui es de experiencia, no de seguridad: quien no sea super
 * admin no deberia ver esta pantalla, pero quien la abra a mano igual se
 * encuentra un 403 del backend, que es donde vive el permiso de verdad.
 */
export default async function PlataformaPage() {
  const user = await getUser();
  // A la raiz y no a una ruta fija: es ella la que sabe donde aterriza cada
  // rol, y repetir esa decision aqui seria tener dos sitios que se contradicen.
  if (user?.role !== "SUPER_ADMIN") redirect("/");

  const overview = await withValidSession(getPlatformOverview);
  const { businesses, connectivity, currentMonth, previousMonth, balance, plans } = overview;

  const mes = nombreDeMes(overview.month);
  const mesAnterior = mesPrevio(overview.month);
  const sinConectar = connectivity.neverConnected + connectivity.disconnected;
  const saludo = user.name.split(" ")[0] ?? user.name;

  /*
    El reparto sale del catalogo de planes de verdad y ya viene ordenado del que
    mas negocios tiene al que menos. Un plan retirado que todavia tiene clientes
    sale marcado: esconderlo dejaria el reparto sin cuadrar con el total.
  */
  const planes: DesgloseFila[] = plans.distribution.map((p) => ({
    label: p.active ? p.title : `${p.title} (retirado)`,
    value: p.businesses,
    tono: p.active ? undefined : ("aviso" as const),
    hint: `${formatCop(p.priceCents)} ${PLAN_PERIOD_LABEL[p.period].toLowerCase()}`,
  }));

  const canales: DesgloseFila[] = (
    Object.entries(connectivity.activeChannelsByProvider) as [InboxProvider, number][]
  )
    .map(([provider, total]) => ({ label: PROVIDER_LABEL[provider], value: total }))
    .sort((a, b) => b.value - a.value);

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-[28px] font-semibold tracking-[-0.8px] text-[var(--sa-text-title)]">
          Hola, {saludo} 👋
        </h1>
        <p className="mt-1.5 text-[15px] text-[var(--sa-text-secondary)]">
          Estado general de fuldu. Actividad de {mes}.
        </p>
      </div>

      <h2 className="mb-3 text-[13px] font-medium uppercase tracking-[0.06em] text-[var(--sa-text-tertiary)]">
        Negocios
      </h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SuperadminMetricCard
          icon={Building2}
          label="Negocios"
          value={formatNumero(businesses.total)}
          footer={
            <span className="font-normal text-[var(--sa-text-secondary)]">
              {formatNumero(businesses.active)} activos
            </span>
          }
        />
        <SuperadminMetricCard
          icon={PlugZap}
          label="Conectados"
          value={formatNumero(connectivity.connected)}
          footer={
            <span className="font-normal text-[var(--sa-text-secondary)]">
              {businesses.total === 0
                ? "sin negocios todavia"
                : `${porcentaje(connectivity.connected, businesses.total)}% de los negocios`}
            </span>
          }
        />
        <SuperadminMetricCard
          icon={Unplug}
          label="Sin conectar"
          value={formatNumero(sinConectar)}
          footer={
            <span className="font-normal text-[var(--sa-text-secondary)]">
              {formatNumero(connectivity.neverConnected)} nunca conectaron
            </span>
          }
        />
        <SuperadminMetricCard
          icon={ClipboardList}
          label="Sin configurar"
          value={formatNumero(businesses.withoutSetup)}
          footer={
            <span className="font-normal text-[var(--sa-text-secondary)]">
              no terminaron el asistente
            </span>
          }
        />
      </div>

      <h2 className="mb-3 mt-8 text-[13px] font-medium uppercase tracking-[0.06em] text-[var(--sa-text-tertiary)]">
        Actividad de {mes}
      </h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SuperadminMetricCard
          icon={MessageSquarePlus}
          label="Conversaciones"
          value={formatNumero(currentMonth.conversations)}
          footer={
            <SuperadminTrend
              porcentaje={overview.conversationsChange}
              contra={`vs. ${mesAnterior}`}
            />
          }
        />
        <SuperadminMetricCard
          icon={MessageCircle}
          label="Mensajes"
          value={formatNumero(currentMonth.messages)}
          footer={
            <SuperadminTrend porcentaje={overview.messagesChange} contra={`vs. ${mesAnterior}`} />
          }
        />
        <SuperadminMetricCard
          icon={Activity}
          label="Negocios con actividad"
          value={formatNumero(currentMonth.activeBusinesses)}
          footer={
            <span className="font-normal text-[var(--sa-text-secondary)]">
              de {formatNumero(businesses.total)} dados de alta
            </span>
          }
        />
        <SuperadminMetricCard
          icon={Bot}
          label="Respuestas del agente"
          value={formatNumero(currentMonth.aiReplies)}
          footer={
            <span className="font-normal text-[var(--sa-text-secondary)]">
              {currentMonth.aiReplies + currentMonth.humanReplies === 0
                ? "nadie contesto este mes"
                : `${currentMonth.aiShare}% de las respuestas`}
            </span>
          }
        />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Desglose
          title="Conectividad"
          hint="Un negocio esta conectado si tiene al menos un canal activo."
          total={businesses.total}
          empty="Todavia no hay negocios."
          rows={[
            { label: "Conectados", value: connectivity.connected, tono: "ok" },
            {
              label: "Nunca conectaron",
              value: connectivity.neverConnected,
              tono: "aviso",
              hint: "se dieron de alta y no llegaron a recibir un mensaje",
            },
            {
              label: "Se desconectaron",
              value: connectivity.disconnected,
              tono: "aviso",
              hint: "tuvieron canal y hoy no lo tienen activo",
            },
          ]}
        />

        <Desglose
          title="Canales activos"
          hint="Por proveedor. Un negocio con dos canales cuenta en los dos."
          total={canales.reduce((suma, c) => suma + c.value, 0)}
          empty="Ningun canal conectado."
          rows={canales}
        />

        <Desglose
          title="Planes"
          hint={
            plans.businessesWithoutPlan > 0
              ? `Cuantos negocios hay en cada plan. ${formatNumero(plans.businessesWithoutPlan)} sin plan asignado.`
              : "Cuantos negocios hay en cada plan."
          }
          total={businesses.total}
          empty="Ningun negocio tiene un plan asignado todavia."
          rows={planes}
        />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <SuperadminMetricCard
          icon={WalletIcon}
          label="Saldo de los negocios"
          value={formatUsd(balance.cents)}
          footer={
            <span className="font-normal text-[var(--sa-text-secondary)]">
              suma de los saldos. Todavia no se descuenta consumo
            </span>
          }
        />
        <SuperadminMetricCard
          icon={MessageCircle}
          label={`Mensajes en ${mesAnterior}`}
          value={formatNumero(previousMonth.messages)}
          footer={
            <span className="font-normal text-[var(--sa-text-secondary)]">
              {formatNumero(previousMonth.conversations)} conversaciones
            </span>
          }
        />
        <SuperadminMetricCard
          icon={Building2}
          label="Suspendidos"
          value={formatNumero(businesses.suspended)}
          footer={
            <span className="font-normal text-[var(--sa-text-secondary)]">
              hoy. No se guarda cuando se suspendio cada uno
            </span>
          }
        />
      </div>

      <h2 className="mb-3 mt-8 text-[13px] font-medium uppercase tracking-[0.06em] text-[var(--sa-text-tertiary)]">
        Planes
      </h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SuperadminMetricCard
          icon={Coins}
          label="Ingreso mensual estimado"
          value={formatCop(plans.estimatedMonthlyCents)}
          footer={
            <span className="font-normal text-[var(--sa-text-secondary)]">
              {plans.operativeWithPlan === 0
                ? "estimacion: ningun negocio activo tiene plan"
                : `estimacion sobre ${formatNumero(plans.operativeWithPlan)} ${
                    plans.operativeWithPlan === 1 ? "negocio activo" : "negocios activos"
                  }. No se cobra nada`}
            </span>
          }
        />
        <SuperadminMetricCard
          icon={CalendarRange}
          label="Ingreso anual estimado"
          value={formatCop(plans.estimatedYearlyCents)}
          footer={
            <span className="font-normal text-[var(--sa-text-secondary)]">
              el mensual por 12, si todo siguiera igual
            </span>
          }
        />
        <SuperadminMetricCard
          icon={Layers}
          label="Planes activos"
          value={formatNumero(plans.activePlans)}
          footer={
            <span className="font-normal text-[var(--sa-text-secondary)]">
              {formatNumero(plans.businessesWithPlan)}{" "}
              {plans.businessesWithPlan === 1 ? "negocio con plan" : "negocios con plan"}
            </span>
          }
        />
        <SuperadminMetricCard
          icon={Star}
          label="Plan mas usado"
          value={plans.mostUsed ? plans.mostUsed.title : "Ninguno"}
          footer={
            <span className="font-normal text-[var(--sa-text-secondary)]">
              {plans.mostUsed
                ? `${formatNumero(plans.mostUsed.businesses)} ${
                    plans.mostUsed.businesses === 1 ? "negocio" : "negocios"
                  }`
                : "ningun negocio tiene plan asignado"}
            </span>
          }
        />
      </div>

      <h2 className="mb-3 mt-8 text-[13px] font-medium uppercase tracking-[0.06em] text-[var(--sa-text-tertiary)]">
        Últimas altas
      </h2>
      <AltasRecientes signups={overview.recentSignups} />
    </div>
  );
}

function porcentaje(parte: number, total: number): number {
  return total === 0 ? 0 : Math.round((parte * 100) / total);
}

/** El nombre del mes anterior al que describe el panel. */
function mesPrevio(iso: string): string {
  const [ano, mes] = iso.split("-").map(Number);
  const previo = mes === 1 ? `${ano - 1}-12` : `${ano}-${String(mes - 1).padStart(2, "0")}`;
  return nombreDeMes(previo);
}
