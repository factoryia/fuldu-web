"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, BarChart3 } from "lucide-react";

import { VolumeBarChart } from "@/components/inicio/volume-bar-chart";
import { DashCard, DashCardHeader, DashMuted } from "@/components/inicio/dash-ui";
import { cn } from "@/lib/utils";
import type { DayPoint } from "@/types";

const CHART_PERIODOS = [
  { dias: 7, label: "7 días" },
  { dias: 30, label: "30 días" },
  { dias: 90, label: "3 meses" },
] as const;

export function ConversationsChart({
  points,
  total,
  change,
  days,
  auto,
  humanas,
}: {
  points: DayPoint[];
  total: number;
  change: number | null;
  days: number;
  auto: number;
  humanas: number;
}) {
  const router = useRouter();
  const chartDays = days === 1 ? 7 : days;
  const poco = total < 3;

  return (
    <DashCard padding="none" className="overflow-hidden">
      <DashCardHeader
        icon={BarChart3}
        title="Conversaciones"
        subtitle="Nuevas por día y mensajes enviados"
        action={
          <nav
            className="inline-flex rounded-xl border border-border/80 bg-muted/70 p-0.5"
            aria-label="Periodo de la gráfica"
          >
            {CHART_PERIODOS.map((p) => {
              const activo = (days === 1 ? 7 : days) === p.dias;
              return (
                <button
                  key={p.dias}
                  type="button"
                  onClick={() => {
                    const qs = p.dias === 7 ? "" : `?dias=${p.dias}`;
                    router.push(`/inicio${qs}`);
                  }}
                  className={cn(
                    "rounded-lg px-2.5 py-1 text-xs font-medium transition-all",
                    activo
                      ? "bg-card text-foreground shadow-[0_1px_2px_rgba(16,24,40,0.06)] dark:shadow-none"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {p.label}
                </button>
              );
            })}
          </nav>
        }
      />

      <div className="p-5">
        {poco ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/25 px-6 py-10 text-center">
            <span className="flex size-11 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
              <BarChart3 className="size-5" strokeWidth={1.7} aria-hidden />
            </span>
            <p className="mt-3.5 text-sm font-semibold text-foreground">
              Aún hay poco volumen para una gráfica densa
            </p>
            <DashMuted className="mt-1 max-w-md">
              Cuando entren más conversaciones verás la curva día a día. Mientras tanto, la bandeja
              es el mejor sitio para operar.
            </DashMuted>
            {total > 0 && (
              <p className="mt-4 inline-flex items-baseline gap-1.5 rounded-xl bg-card px-3.5 py-1.5 text-xl font-semibold tabular-nums tracking-[-0.03em] text-foreground ring-1 ring-border/80">
                {total}
                <span className="text-xs font-normal text-muted-foreground">en este periodo</span>
              </p>
            )}
            <Link
              href="/inbox"
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-3.5 py-2 text-xs font-medium text-foreground shadow-[0_1px_2px_rgba(16,24,40,0.03)] transition-colors hover:bg-accent dark:shadow-none"
            >
              Ir a la bandeja
              <ArrowRight className="size-3.5" strokeWidth={1.8} aria-hidden />
            </Link>
          </div>
        ) : (
          <div>
            <VolumeBarChart points={points} total={total} change={change} days={chartDays} />
            <div className="mt-4 flex flex-wrap gap-2 border-t border-border/80 pt-4 text-xs">
              {/* Mensajes, no conversaciones resueltas: antes decia "Resueltas por
                  IA" y el numero era la cantidad de mensajes de IA. */}
              <Legend color="bg-[var(--sa-chart-ink)]" label="Conversaciones nuevas" value={total} />
              <Legend color="bg-primary/70" label="Mensajes de IA y automáticos" value={auto} />
              <Legend color="bg-muted-foreground/40" label="Mensajes del equipo" value={humanas} />
            </div>
          </div>
        )}
      </div>
    </DashCard>
  );
}

function Legend({ color, label, value }: { color: string; label: string; value: number }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-lg bg-muted/50 px-2.5 py-1 text-muted-foreground">
      <span className={cn("size-2 rounded-full", color)} aria-hidden />
      <span>{label}</span>
      <span className="font-semibold tabular-nums text-foreground">
        {value.toLocaleString("es-CO")}
      </span>
    </span>
  );
}
