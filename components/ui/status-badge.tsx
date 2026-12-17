import { cn } from "@/lib/utils";
import type { StatusTone } from "@/lib/admin/nav";
import { STATUS_LABELS } from "@/lib/admin/nav";

const TONO: Record<StatusTone, string> = {
  published: "bg-[var(--admin-success-bg)] text-[var(--success)]",
  draft: "bg-muted text-muted-foreground",
  hidden: "bg-muted text-muted-foreground",
  paid: "bg-[var(--admin-success-bg)] text-[var(--success)]",
  pending: "bg-muted text-[var(--admin-warning)]",
  cancelled: "bg-muted text-destructive",
  delivered: "bg-[var(--admin-success-bg)] text-[var(--success)]",
  active: "bg-[var(--admin-success-bg)] text-[var(--success)]",
  inactive: "bg-muted text-muted-foreground",
  fulfilled: "bg-[var(--admin-success-bg)] text-[var(--success)]",
  low: "bg-muted text-[var(--admin-warning)]",
  out: "bg-muted text-destructive",
  neutral: "bg-muted text-muted-foreground",
};

export function StatusBadge({
  tone,
  label,
  className,
}: {
  tone: StatusTone;
  label?: string;
  className?: string;
}) {
  const text = label ?? STATUS_LABELS[tone as keyof typeof STATUS_LABELS] ?? tone;
  return (
    <span
      className={cn(
        "inline-flex h-[22px] items-center rounded-full px-2.5 text-[11px] font-medium leading-none",
        TONO[tone],
        className,
      )}
    >
      {text}
    </span>
  );
}
