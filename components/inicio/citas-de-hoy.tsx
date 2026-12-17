import Link from "next/link";
import { ArrowRight, CalendarDays } from "lucide-react";

import { clockTime } from "@/lib/format";
import type { Appointment } from "@/types";

/** La agenda del dia, en orden. Solo si el negocio tiene el modulo. */
export function CitasDeHoy({ citas }: { citas: Appointment[] }) {
  const ordenadas = [...citas].sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const ahora = Date.now();

  return (
    <section className="flex h-full flex-col rounded-xl border border-border bg-card">
      <header className="flex items-center justify-between gap-3 px-5 pb-3 pt-4">
        <div>
          <h2 className="text-sm font-medium">Citas de hoy</h2>
          <p className="text-xs text-muted-foreground">
            {ordenadas.length === 0 ? "Sin citas" : `${ordenadas.length} ${ordenadas.length === 1 ? "cita" : "citas"}`}
          </p>
        </div>
        <Link href="/agenda" className="inline-flex items-center gap-1 text-xs font-medium hover:underline">
          Ver agenda <ArrowRight className="size-3" aria-hidden />
        </Link>
      </header>

      {ordenadas.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center px-5 py-10 text-center">
          <span className="flex size-10 items-center justify-center rounded-full bg-muted">
            <CalendarDays className="size-4 text-muted-foreground" aria-hidden />
          </span>
          <p className="mt-3 text-sm font-medium">Dia libre</p>
          <p className="mt-1 text-xs text-muted-foreground">Las citas que agende el agente o tu equipo salen aqui.</p>
        </div>
      ) : (
        <ol className="divide-y divide-border border-t border-border">
          {ordenadas.map((c) => {
            const pasada = new Date(c.endsAt).getTime() < ahora;
            return (
              <li key={c.id} className={pasada ? "opacity-50" : undefined}>
                <Link
                  href={c.conversationId ? `/inbox/${c.conversationId}` : "/agenda"}
                  className="flex items-center gap-4 px-5 py-3 transition-colors hover:bg-muted/50"
                >
                  <span className="w-14 shrink-0 text-sm font-semibold tabular-nums">{clockTime(c.startsAt)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{c.displayName}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {c.title} · {c.durationMin} min
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
