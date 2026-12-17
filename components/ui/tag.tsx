import { X } from "lucide-react";

import { cn } from "@/lib/utils";

export function Tag({
  children,
  onRemove,
  className,
}: {
  children: React.ReactNode;
  onRemove?: () => void;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center gap-1 rounded-full border border-border bg-muted px-2 text-xs text-foreground",
        className,
      )}
    >
      {children}
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          className="rounded-full p-0.5 text-muted-foreground hover:text-foreground"
          aria-label="Quitar"
        >
          <X className="size-3" aria-hidden />
        </button>
      )}
    </span>
  );
}
