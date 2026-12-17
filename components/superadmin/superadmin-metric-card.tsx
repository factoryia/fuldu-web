import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export function SuperadminMetricCard({
  icon: Icon,
  label,
  value,
  footer,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  footer: ReactNode;
}) {
  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--sa-border-soft)] bg-background p-5 shadow-[var(--sa-shadow-card)] transition-shadow duration-150 hover:shadow-[var(--sa-shadow-float)]">
      <div className="flex items-center gap-2 text-[13px] text-[var(--sa-text-secondary)]">
        <Icon className="size-4 shrink-0" strokeWidth={1.6} aria-hidden />
        <span className="font-medium">{label}</span>
      </div>

      <p className="mt-3 font-mono text-[28px] font-semibold leading-none tracking-[-0.5px] tabular-nums text-[var(--sa-text-title)]">
        {value}
      </p>

      <div className="mt-2 text-[13px] text-[var(--sa-text-secondary)]">
        {footer}
      </div>
    </div>
  );
}
