"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Calendar, MoreHorizontal } from "lucide-react";

import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

const PERIODOS = [
  { dias: 1, label: "Hoy" },
  { dias: 7, label: "7 días" },
  { dias: 30, label: "30 días" },
] as const;

export function DashboardHeader({ periodo }: { periodo: number }) {
  const router = useRouter();

  return (
    <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <h2 className="text-lg font-semibold tracking-[-0.02em] text-foreground">Tu negocio en números</h2>

      <div className="flex flex-wrap items-center gap-2">
        <nav
          className="inline-flex items-center gap-0.5 rounded-xl border border-border/90 bg-muted/70 p-1"
          aria-label="Periodo"
        >
          <Calendar
            className="mx-1.5 hidden size-3.5 text-muted-foreground sm:block"
            strokeWidth={1.7}
            aria-hidden
          />
          {PERIODOS.map((p) => {
            const activo = p.dias === periodo;
            const href = p.dias === 7 ? "/inicio" : `/inicio?dias=${p.dias}`;
            return (
              <Link
                key={p.dias}
                href={href}
                aria-current={activo ? "page" : undefined}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-xs font-medium transition-all",
                  activo
                    ? "bg-card text-foreground shadow-[0_1px_2px_rgba(16,24,40,0.08)] dark:shadow-none"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {p.label}
              </Link>
            );
          })}
        </nav>

        <DropdownMenu
          align="end"
          aria-label="Opciones del panel"
          triggerClassName="inline-flex size-9 items-center justify-center rounded-xl border border-border/90 bg-card text-muted-foreground shadow-[0_1px_2px_rgba(16,24,40,0.03)] transition-colors hover:bg-accent hover:text-foreground dark:shadow-none"
          trigger={<MoreHorizontal className="size-4" strokeWidth={1.6} aria-hidden />}
          items={[
            { label: "Ir a la bandeja", onClick: () => router.push("/inbox") },
            { label: "Analítica", onClick: () => router.push("/analitica") },
            { label: "Agentes", onClick: () => router.push("/agentes") },
            { label: "Canales", onClick: () => router.push("/ajustes/cuentas") },
          ]}
        />
      </div>
    </header>
  );
}
