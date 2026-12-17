import Link from "next/link";
import { Activity, ArrowUpRight } from "lucide-react";

import { DashCard, DashCardHeader, DashLink, DashMuted } from "@/components/inicio/dash-ui";
import type { ActividadEvento } from "@/components/inicio/dashboard-data";

export function RecentActivity({ eventos }: { eventos: ActividadEvento[] }) {
  return (
    <DashCard padding="none" className="overflow-hidden">
      <DashCardHeader
        icon={Activity}
        title="Actividad reciente"
        action={<DashLink href="/inbox">Ver toda</DashLink>}
      />

      {eventos.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
          <span className="flex size-10 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
            <Activity className="size-4" strokeWidth={1.7} aria-hidden />
          </span>
          <p className="mt-3 text-sm font-semibold text-foreground">
            Sin eventos recientes
          </p>
          <DashMuted className="mt-1 max-w-md">
            Los chats que esperan respuesta y los canales con el permiso vencido aparecerán aquí.
          </DashMuted>
        </div>
      ) : (
        <ul className="divide-y divide-border/70">
          {eventos.map((e) => {
            const inner = (
              <div className="flex items-start gap-3">
                <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary/70" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-medium text-foreground">
                    {e.titulo}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {e.detalle}
                    <span className="text-muted-foreground/70"> · {e.hace}</span>
                  </p>
                </div>
                {e.href && (
                  <ArrowUpRight
                    className="mt-0.5 size-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100"
                    strokeWidth={1.7}
                    aria-hidden
                  />
                )}
              </div>
            );
            return (
              <li key={e.id}>
                {e.href ? (
                  <Link
                    href={e.href}
                    className="group block px-5 py-3.5 transition-colors hover:bg-muted/50"
                  >
                    {inner}
                  </Link>
                ) : (
                  <div className="px-5 py-3.5">{inner}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </DashCard>
  );
}
