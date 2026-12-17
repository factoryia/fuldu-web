import Link from "next/link";
import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

export function Tarjeta({
  label,
  value,
  hint,
  icon: Icon,
  href,
  urgente = false,
}: {
  label: string;
  value: string;
  hint?: string;
  icon: LucideIcon;
  href?: string;
  urgente?: boolean;
}) {
  const contenido = (
    <>
      <div className="flex items-center gap-2 text-[var(--sa-text-secondary)]">
        <Icon className="size-[18px] shrink-0" strokeWidth={1.6} aria-hidden />
        <span className="text-[14px] font-medium">{label}</span>
      </div>
      <p
        className={cn(
          "mt-5 font-mono text-[36px] font-semibold leading-none tabular-nums tracking-[-1px] text-[var(--sa-text-title)]",
          urgente && "text-[var(--sa-tag-orange-text)]",
        )}
      >
        {value}
      </p>
      {hint && <p className="mt-3 text-[14px] text-[var(--sa-text-tertiary)]">{hint}</p>}
    </>
  );

  const clases = cn("ds-widget block transition-[box-shadow,border-color] duration-150", href && "hover:shadow-[var(--sa-shadow-float)]");

  return href ? (
    <Link href={href} className={clases}>
      {contenido}
    </Link>
  ) : (
    <div className={clases}>{contenido}</div>
  );
}
