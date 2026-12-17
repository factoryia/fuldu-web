import Link from "next/link";
import {
  ArrowUpRight,
  CheckCircle2,
  Clock,
  type LucideIcon,
  MessageCircleQuestion,
  UserRound,
} from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Los cuatro contadores del inicio.
 *
 * Los cuenta el servidor sobre TODAS las conversaciones del negocio; antes
 * salian de las 50 mas recientes. Cada rotulo dice exactamente lo que se cuenta:
 * "Escaladas a humano" contaba los chats asignados (asignar no es escalar) y
 * "Atendidas hoy" mezclaba chats cerrados con chats en los que solo habia
 * salido un mensaje automatico.
 */
const METRICAS = [
  {
    key: "esperando",
    label: "Esperando respuesta",
    hint: "El cliente escribió de último",
    href: "/inbox",
    Icon: MessageCircleQuestion,
    iconBg: "bg-amber-500/10 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400",
    activeBorder: "border-amber-500/30 dark:border-amber-500/35",
    num: "text-amber-600 dark:text-amber-400",
    dot: "bg-amber-500",
    pulse: true,
  },
  {
    key: "esperandoMas15",
    label: "Esperan hace +15 min",
    hint: "Sin respuesta de nadie",
    href: "/inbox",
    Icon: Clock,
    iconBg: "bg-rose-500/10 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400",
    activeBorder: "border-rose-500/30 dark:border-rose-500/35",
    num: "text-rose-600 dark:text-rose-400",
    dot: "bg-rose-500",
    pulse: true,
  },
  {
    key: "derivadas",
    label: "Derivadas sin atender",
    hint: "El agente las pasó a una persona",
    href: "/inbox",
    Icon: UserRound,
    iconBg: "bg-violet-500/10 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400",
    activeBorder: "border-violet-500/30 dark:border-violet-500/35",
    num: "text-violet-600 dark:text-violet-400",
    dot: "bg-violet-500",
    pulse: true,
  },
  {
    key: "respondidasHoy",
    label: "Respondidas hoy",
    hint: "Escribieron hoy y ya tienen respuesta",
    href: "/inbox",
    Icon: CheckCircle2,
    iconBg: "bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400",
    activeBorder: "",
    num: "text-emerald-600 dark:text-emerald-400",
    dot: "bg-emerald-500",
    pulse: false,
  },
] as const satisfies ReadonlyArray<{
  key: "esperando" | "esperandoMas15" | "derivadas" | "respondidasHoy";
  label: string;
  hint: string;
  href: string;
  Icon: LucideIcon;
  iconBg: string;
  activeBorder: string;
  num: string;
  dot: string;
  pulse: boolean;
}>;

export function OpsMetrics({
  esperando,
  esperandoMas15,
  derivadas,
  respondidasHoy,
}: {
  /** null = el servidor no respondio: se dice "sin datos", no se pinta un cero. */
  esperando: number | null;
  esperandoMas15: number | null;
  derivadas: number | null;
  respondidasHoy: number | null;
}) {
  const valores = { esperando, esperandoMas15, derivadas, respondidasHoy };

  return (
    <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:gap-4">
      {METRICAS.map((m) => {
        const n = valores[m.key];
        const vivo = n != null && n > 0;
        const alerta = vivo && m.pulse;
        const Icon = m.Icon;

        return (
          <Link
            key={m.key}
            href={m.href}
            className={cn(
              "group relative flex flex-col justify-between rounded-2xl border border-border/90 bg-card p-4 shadow-[0_1px_2px_rgba(16,24,40,0.03)] transition-all duration-150 hover:border-foreground/15 hover:shadow-[0_6px_20px_rgba(16,24,40,0.06)] dark:shadow-none sm:p-5",
              alerta && m.activeBorder,
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2">
                <p className="truncate text-[13px] font-medium text-muted-foreground">
                  {m.label}
                </p>
                {alerta && (
                  <span className="relative flex size-2 shrink-0">
                    <span
                      className={cn(
                        "absolute inline-flex size-full animate-ping rounded-full opacity-60",
                        m.dot,
                      )}
                    />
                    <span className={cn("relative inline-flex size-2 rounded-full", m.dot)} />
                  </span>
                )}
              </div>

              <span
                className={cn(
                  "flex size-8 shrink-0 items-center justify-center rounded-xl transition-transform duration-150 group-hover:scale-105",
                  m.iconBg,
                )}
              >
                <Icon className="size-4" strokeWidth={1.8} aria-hidden />
              </span>
            </div>

            <div className="mt-4 flex items-baseline justify-between gap-2">
              <p
                className={cn(
                  "text-[32px] font-semibold leading-none tracking-[-0.04em] tabular-nums",
                  vivo ? m.num : "text-foreground",
                )}
              >
                {n ?? "—"}
              </p>
              <ArrowUpRight
                className="size-4 shrink-0 text-muted-foreground/60 opacity-0 transition-all duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100"
                strokeWidth={1.7}
                aria-hidden
              />
            </div>

            <p className="mt-2.5 text-xs text-muted-foreground">
              {n == null ? "Sin datos por ahora" : m.hint}
            </p>
          </Link>
        );
      })}
    </div>
  );
}
