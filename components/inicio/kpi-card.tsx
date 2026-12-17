import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import Link from "next/link";

import { cn } from "@/lib/utils";

/** KPI con contenedor gris + cuerpo blanco (patrón del design system). */
export function KpiCard({
  icon: Icon,
  label,
  value,
  footer,
  href,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  footer?: ReactNode;
  href?: string;
}) {
  const body = (
    <>
      <div className="ds-module-header">
        <div className="flex items-center gap-2 text-[14px]">
          <Icon className="size-4 shrink-0 text-[var(--sa-icon)]" strokeWidth={1.6} aria-hidden />
          <span className="font-medium text-[var(--sa-text-label)]">{label}</span>
        </div>
      </div>
      <div className="ds-module-body">
        <p className="text-[32px] font-semibold leading-none tracking-[-1px] tabular-nums text-[var(--sa-text-title)]">
          {value}
        </p>
        {footer && <div className="mt-3 text-[12px] text-[var(--sa-text-secondary)]">{footer}</div>}
      </div>
    </>
  );

  if (href) {
    return (
      <Link href={href} className="ds-module block transition-colors duration-150 hover:border-[var(--sa-border-active)]">
        {body}
      </Link>
    );
  }

  return <div className="ds-module">{body}</div>;
}

export function TrendValue({
  porcentaje,
  contra,
}: {
  porcentaje: number | null;
  contra: string;
}) {
  if (porcentaje === null) {
    return <span className="text-[var(--sa-text-tertiary)]">sin comparación</span>;
  }

  if (porcentaje === 0) {
    return <span className="text-[var(--sa-text-tertiary)]">igual que {contra}</span>;
  }

  const sube = porcentaje > 0;

  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        className={cn(
          "font-semibold",
          sube ? "text-[var(--sa-positive)]" : "text-[var(--sa-negative)]",
        )}
      >
        {sube ? "+" : ""}
        {porcentaje}%
      </span>
      <span className="text-[var(--sa-text-tertiary)]">vs {contra}</span>
    </span>
  );
}
