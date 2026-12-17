import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, type LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

/** Tarjeta del centro de control: superficie limpia, borde hairline, radio 16. */
export function DashCard({
  children,
  className,
  padding = "md",
}: {
  children: ReactNode;
  className?: string;
  padding?: "sm" | "md" | "lg" | "none";
}) {
  return (
    <section
      className={cn(
        "rounded-2xl border border-border/90 bg-card shadow-[0_1px_2px_rgba(16,24,40,0.03)] dark:border-border dark:shadow-none",
        padding === "sm" && "p-4",
        padding === "md" && "p-5",
        padding === "lg" && "p-6",
        className,
      )}
    >
      {children}
    </section>
  );
}

/** Cabecera uniforme para todas las tarjetas del inicio. */
export function DashCardHeader({
  icon: Icon,
  title,
  subtitle,
  action,
  bordered = true,
  className,
}: {
  icon?: LucideIcon;
  title: string;
  subtitle?: string;
  action?: ReactNode;
  bordered?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-3 px-5 py-3.5",
        bordered && "border-b border-border/80",
        className,
      )}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        {Icon && (
          <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
            <Icon className="size-4" strokeWidth={1.7} aria-hidden />
          </span>
        )}
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline gap-x-2">
            <DashTitle>{title}</DashTitle>
            {subtitle && (
              <span className="text-xs text-muted-foreground">{subtitle}</span>
            )}
          </div>
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function DashTitle({ children }: { children: ReactNode }) {
  return (
    <h2 className="text-[14px] font-semibold tracking-[-0.01em] text-foreground">
      {children}
    </h2>
  );
}

export function DashLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="group inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
    >
      <span>{children}</span>
      <ArrowRight
        className="size-3 transition-transform duration-150 group-hover:translate-x-0.5"
        strokeWidth={1.8}
        aria-hidden
      />
    </Link>
  );
}

export function DashMuted({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cn("text-[13px] leading-relaxed text-muted-foreground", className)}>
      {children}
    </p>
  );
}
