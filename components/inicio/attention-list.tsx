import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  CircleAlert,
  Clock,
  Sparkles,
  TriangleAlert,
  Zap,
} from "lucide-react";

import { DashCard, DashCardHeader, DashLink, DashMuted } from "@/components/inicio/dash-ui";
import type { AtenciónItem } from "@/components/inicio/dashboard-data";
import { cn } from "@/lib/utils";

const ESTADO: Record<
  AtenciónItem["estado"],
  { Icon: typeof CircleAlert; chip: string; iconBg: string }
> = {
  urgente: {
    Icon: CircleAlert,
    iconBg: "bg-rose-500/10 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400",
    chip: "bg-rose-500/10 text-rose-700 ring-rose-500/20 dark:text-rose-300",
  },
  atencion: {
    Icon: TriangleAlert,
    iconBg: "bg-amber-500/10 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400",
    chip: "bg-amber-500/10 text-amber-700 ring-amber-500/20 dark:text-amber-300",
  },
  oportunidad: {
    Icon: Sparkles,
    iconBg: "bg-violet-500/10 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400",
    chip: "bg-violet-500/10 text-violet-700 ring-violet-500/20 dark:text-violet-300",
  },
  resuelto: {
    Icon: CheckCircle2,
    iconBg: "bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400",
    chip: "bg-emerald-500/10 text-emerald-700 ring-emerald-500/20 dark:text-emerald-300",
  },
};

function espera(min: number): string {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} h`;
  return `${Math.floor(h / 24)} d`;
}

export function AttentionList({ items }: { items: AtenciónItem[] }) {
  return (
    <DashCard className="flex h-full min-h-0 flex-col overflow-hidden" padding="none">
      {/* Sin numero al lado: es una seleccion de hasta seis chats recientes,
          no el total. Los totales estan en los contadores de arriba. */}
      <DashCardHeader
        icon={Zap}
        title="Recientes que piden atención"
        action={<DashLink href="/inbox">Ver todas</DashLink>}
      />

      {items.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
            <CheckCircle2 className="size-5" strokeWidth={1.8} aria-hidden />
          </span>
          <p className="mt-3.5 text-sm font-semibold text-foreground">
            Nada pendiente entre los chats recientes
          </p>
          <DashMuted className="mt-1 max-w-xs">
            Cuando alguien espere respuesta o pida un asesor, aparecerá aquí.
          </DashMuted>
          <Link
            href="/inbox"
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-3.5 py-2 text-xs font-medium text-foreground shadow-[0_1px_2px_rgba(16,24,40,0.03)] transition-colors hover:bg-accent dark:shadow-none"
          >
            Abrir bandeja
            <ArrowRight className="size-3.5" strokeWidth={1.8} aria-hidden />
          </Link>
        </div>
      ) : (
        <ul className="divide-y divide-border/70">
          {items.map((item) => {
            const est = ESTADO[item.estado];
            const Icon = est.Icon;
            return (
              <li key={item.id}>
                <Link
                  href={`/inbox/${item.id}`}
                  className="group flex items-start gap-3.5 px-5 py-3.5 transition-colors hover:bg-muted/50"
                >
                  <span
                    className={cn(
                      "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl",
                      est.iconBg,
                    )}
                  >
                    <Icon className="size-4" strokeWidth={1.8} aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-[14px] font-semibold text-foreground">
                        {item.nombre}
                      </span>
                      <span className="rounded-md bg-muted px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                        {item.canal}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[13px] text-muted-foreground">{item.motivo}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                      <span className="inline-flex items-center gap-1 font-medium tabular-nums text-muted-foreground">
                        <Clock className="size-3" strokeWidth={1.8} aria-hidden />
                        {espera(item.esperandoMin)}
                      </span>
                      <span
                        className={cn(
                          "rounded-md px-1.5 py-0.5 text-[11px] font-medium ring-1 ring-inset",
                          est.chip,
                        )}
                      >
                        {item.etiqueta}
                      </span>
                    </div>
                  </div>
                  <ArrowUpRight
                    className="mt-1 size-4 shrink-0 text-muted-foreground opacity-0 transition-all duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100"
                    strokeWidth={1.7}
                    aria-hidden
                  />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </DashCard>
  );
}
