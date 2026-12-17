"use client";

import { useRouter } from "next/navigation";
import { CalendarDays, ChevronDown, MoreVertical, Ticket } from "lucide-react";

import { VolumeBarChart } from "@/components/inicio/volume-bar-chart";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { PERIODOS, type Periodo } from "@/components/analitica/period-nav";
import type { DayPoint } from "@/types";

const ETIQUETA: Record<Periodo, string> = {
  7: "Última semana",
  30: "Últimos 30 días",
  90: "Últimos 90 días",
};

const ETIQUETA_CORTA: Record<Periodo, string> = {
  7: "Últimos 7 días",
  30: "Últimos 30 días",
  90: "Últimos 90 días",
};

function PeriodPicker({
  actual,
  etiqueta,
}: {
  actual: Periodo;
  etiqueta: string;
}) {
  const router = useRouter();

  return (
    <DropdownMenu
      align="end"
      triggerClassName="ds-btn"
      aria-label="Elegir periodo"
      trigger={
        <>
          <CalendarDays className="size-4" strokeWidth={1.6} aria-hidden />
          {etiqueta}
          <ChevronDown className="size-3.5 text-[var(--sa-text-tertiary)]" strokeWidth={1.7} aria-hidden />
        </>
      }
      items={PERIODOS.map((p) => ({
        label: ETIQUETA[p],
        onClick: () => {
          if (p === actual) return;
          const params = new URLSearchParams();
          if (p !== 7) params.set("dias", String(p));
          const qs = params.toString();
          router.push(qs ? `/inicio?${qs}` : "/inicio");
        },
      }))}
    />
  );
}

export function AnalyticsModule({
  points,
  total,
  change,
  days,
}: {
  points: DayPoint[];
  total: number;
  change: number | null;
  days: Periodo;
}) {
  return (
    <div className="ds-module">
      <div className="ds-module-header min-h-[48px]">
        <div className="flex items-center gap-2">
          <Ticket className="size-[18px] text-[var(--sa-icon)]" strokeWidth={1.6} aria-hidden />
          <span className="text-[15px] font-medium text-[var(--sa-text-title)]">
            Volumen de conversaciones
          </span>
        </div>
        <PeriodPicker actual={days} etiqueta={ETIQUETA_CORTA[days]} />
      </div>
      <div className="ds-module-body-lg">
        <VolumeBarChart points={points} total={total} change={change} days={days} />
      </div>
    </div>
  );
}

export function DashboardToolbar({ days }: { days: Periodo }) {
  const router = useRouter();

  return (
    <div className="flex items-center gap-2">
      <PeriodPicker actual={days} etiqueta={ETIQUETA[days]} />
      <DropdownMenu
        align="end"
        triggerClassName="ds-icon-btn"
        aria-label="Más opciones"
        trigger={<MoreVertical className="size-4" strokeWidth={1.6} aria-hidden />}
        items={[
          {
            label: "Ver analítica completa",
            onClick: () => router.push(`/analitica?dias=${days}`),
          },
          {
            label: "Actualizar",
            onClick: () => router.refresh(),
          },
        ]}
      />
    </div>
  );
}
