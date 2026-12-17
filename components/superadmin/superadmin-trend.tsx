import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function SuperadminTrend({
  porcentaje,
  contra,
}: {
  porcentaje: number | null;
  contra: string;
}) {
  if (porcentaje === null) {
    return (
      <span className="text-[var(--sa-text-tertiary)]">sin comparacion con {contra}</span>
    );
  }

  if (porcentaje === 0) {
    return <span className="text-[var(--sa-text-tertiary)]">igual que {contra}</span>;
  }

  const sube = porcentaje > 0;
  const Icono = sube ? ArrowUpRight : ArrowDownRight;

  return (
    <span className="inline-flex items-center gap-1">
      <span
        className={cn(
          "inline-flex items-center gap-0.5 font-semibold",
          sube ? "text-[var(--sa-positive)]" : "text-[var(--sa-negative)]",
        )}
      >
        <Icono className="size-3" strokeWidth={2} aria-hidden />
        {sube ? "+" : ""}
        {porcentaje}%
      </span>
      <span className="text-[var(--sa-text-tertiary)]">{contra}</span>
    </span>
  );
}
