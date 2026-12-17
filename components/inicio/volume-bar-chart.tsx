"use client";

import { useMemo, useState } from "react";

import { cn } from "@/lib/utils";
import type { DayPoint } from "@/types";

const DIAS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"] as const;

function etiquetaDia(iso: string) {
  const d = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 3);
  return DIAS[d.getDay()] ?? iso.slice(5);
}

function indicePico(series: { conversations: number }[]) {
  let idx = 0;
  let best = -1;
  series.forEach((p, i) => {
    if (p.conversations >= best) {
      best = p.conversations;
      idx = i;
    }
  });
  return idx;
}

export function VolumeBarChart({
  points,
  total,
  change,
  days = 7,
}: {
  points: DayPoint[];
  total: number;
  change: number | null;
  days?: number;
}) {
  const series = useMemo(() => {
    if (points.length > 0) {
      // En periodos largos agrupamos ~12 barras para que el gráfico siga legible.
      if (points.length <= 14) return points;
      const target = 12;
      const size = Math.ceil(points.length / target);
      const buckets: { day: string; conversations: number }[] = [];
      for (let i = 0; i < points.length; i += size) {
        const slice = points.slice(i, i + size);
        buckets.push({
          day: slice[0]!.day,
          conversations: slice.reduce((s, p) => s + p.conversations, 0),
        });
      }
      return buckets;
    }
    return Array.from({ length: Math.min(days, 7) }, (_, i) => ({
      day: `d${i}`,
      conversations: 0,
    }));
  }, [points, days]);

  const max = Math.max(1, ...series.map((p) => p.conversations));
  const pico = useMemo(() => indicePico(series), [series]);
  const [hover, setHover] = useState<number | null>(null);
  const activo = hover != null && hover < series.length ? hover : pico;

  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(max * t));

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[34px] font-semibold leading-none tracking-[-1px] tabular-nums text-[var(--sa-text-title)]">
            {total.toLocaleString("es-CO")}
          </p>
          <div className="mt-2 text-[13px]">
            {change === null ? (
              <span className="text-[var(--sa-text-tertiary)]">sin comparación previa</span>
            ) : (
              <span className="inline-flex items-center gap-1.5">
                <span
                  className={cn(
                    "font-semibold",
                    change >= 0 ? "text-[var(--sa-positive)]" : "text-[var(--sa-negative)]",
                  )}
                >
                  {change >= 0 ? "+" : ""}
                  {change}%
                </span>
                <span className="text-[var(--sa-text-tertiary)]">vs periodo anterior</span>
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="relative mt-6 h-[200px]">
        <div className="pointer-events-none absolute inset-0 right-10 flex flex-col justify-between">
          {ticks.map((t) => (
            <div key={t} className="h-px w-full bg-[var(--sa-chart-grid)]" />
          ))}
        </div>

        <div className="pointer-events-none absolute inset-y-0 right-0 flex w-10 flex-col justify-between text-right text-[12px] tabular-nums text-[var(--sa-chart-axis)]">
          {[...ticks].reverse().map((t) => (
            <span key={t} className="leading-none">
              {t}
            </span>
          ))}
        </div>

        <div className="absolute inset-0 right-10 flex items-end gap-2 px-1">
          {series.map((p, i) => {
            const h = Math.max(4, (p.conversations / max) * 100);
            const selected = i === activo;
            return (
              <button
                key={`${p.day}-${i}`}
                type="button"
                onClick={() => setHover(i)}
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
                className="relative flex h-full min-w-0 flex-1 flex-col items-center justify-end"
                aria-label={`${etiquetaDia(p.day)}: ${p.conversations}`}
              >
                {selected && (
                  <>
                    <div
                      className="absolute left-1/2 z-10 -translate-x-1/2 rounded-[7px] bg-[var(--sa-chart-tooltip)] px-2.5 py-1.5 text-[12px] font-medium whitespace-nowrap text-white"
                      style={{ bottom: `calc(${h}% + 12px)` }}
                    >
                      {etiquetaDia(p.day)} : {p.conversations}
                    </div>
                    <div
                      className="absolute left-1/2 top-0 z-[1] w-px -translate-x-1/2 border-l border-dashed border-[#8d9295]"
                      style={{ bottom: `${h}%` }}
                    />
                    <span
                      className="absolute left-1/2 z-10 size-2 -translate-x-1/2 rounded-full bg-[var(--sa-chart-ink)] ring-2 ring-white"
                      style={{ bottom: `calc(${h}% - 4px)` }}
                    />
                  </>
                )}
                <div
                  className={cn(
                    "w-full max-w-[48px] rounded-t-[7px] transition-colors duration-150",
                    selected
                      ? "bg-[var(--sa-chart-ink)]"
                      : i % 2 === 0
                        ? "bg-[var(--sa-chart-bar)]"
                        : "bg-[var(--sa-chart-bar-alt)]",
                  )}
                  style={{ height: `${h}%` }}
                />
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-3 flex gap-2 pr-10 text-center text-[12px] text-[var(--sa-text-tertiary)]">
        {series.map((p, i) => (
          <span key={`${p.day}-label-${i}`} className="min-w-0 flex-1 truncate">
            {p.day.startsWith("d") ? DIAS[i] : etiquetaDia(p.day)}
          </span>
        ))}
      </div>
    </div>
  );
}
