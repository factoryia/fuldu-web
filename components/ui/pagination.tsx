"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

/**
 * Numeros visibles alrededor de la pagina actual, con la primera y la ultima
 * siempre a mano. Los huecos van como "…".
 *
 * Ejemplos (actual / total):
 *   1/45  → 1 2 3 4 5 … 45
 *   9/89  → 1 … 8 9 10 … 89
 *   45/45 → 1 … 41 42 43 44 45
 */
export function paginasVisibles(
  page: number,
  totalPages: number,
): Array<number | "ellipsis"> {
  const total = Math.max(1, totalPages);
  const actual = Math.min(Math.max(1, page), total);

  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  const vecinos = new Set<number>([1, total, actual]);
  for (let d = 1; d <= 1; d++) {
    if (actual - d >= 1) vecinos.add(actual - d);
    if (actual + d <= total) vecinos.add(actual + d);
  }
  // Al inicio o al final, rellenar hasta 5 numeros seguidos para no dejar
  // el control "cojo" (1 2 3 … 89 se ve pobre; mejor 1 2 3 4 5 … 89).
  if (actual <= 3) {
    for (let p = 1; p <= 5; p++) vecinos.add(p);
  } else if (actual >= total - 2) {
    for (let p = total - 4; p <= total; p++) vecinos.add(p);
  }

  const ordenados = [...vecinos].sort((a, b) => a - b);
  const out: Array<number | "ellipsis"> = [];
  for (let i = 0; i < ordenados.length; i++) {
    const n = ordenados[i]!;
    if (i > 0 && n - ordenados[i - 1]! > 1) {
      out.push("ellipsis");
    }
    out.push(n);
  }
  return out;
}

export function Pagination({
  page,
  totalPages,
  pageSize,
  onPageChange,
  onPageSizeChange,
  className,
}: {
  page: number;
  totalPages: number;
  pageSize: number;
  onPageChange?: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  className?: string;
}) {
  const pages = paginasVisibles(page, totalPages);

  return (
    <div
      className={cn(
        "flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between",
        className,
      )}
    >
      <p className="text-xs text-muted-foreground">
        Pagina {page} de {totalPages}
      </p>

      <div className="flex items-center gap-1">
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-8 rounded-lg"
          disabled={page <= 1}
          onClick={() => onPageChange?.(page - 1)}
          aria-label="Pagina anterior"
        >
          <ChevronLeft className="size-4" aria-hidden />
        </Button>

        {pages.map((p, i) =>
          p === "ellipsis" ? (
            <span
              key={`e-${i}`}
              className="flex size-8 items-center justify-center text-xs text-muted-foreground"
              aria-hidden
            >
              …
            </span>
          ) : (
            <Button
              key={p}
              type="button"
              variant={p === page ? "primary" : "ghost"}
              size="sm"
              className={cn("size-8 rounded-lg px-0", p === page && "shadow-[var(--admin-shadow-sm)]")}
              onClick={() => onPageChange?.(p)}
              aria-current={p === page ? "page" : undefined}
            >
              {p}
            </Button>
          ),
        )}

        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-8 rounded-lg"
          disabled={page >= totalPages}
          onClick={() => onPageChange?.(page + 1)}
          aria-label="Pagina siguiente"
        >
          <ChevronRight className="size-4" aria-hidden />
        </Button>
      </div>

      <label className="flex items-center gap-2 text-xs text-muted-foreground">
        <span>Por pagina</span>
        <select
          value={pageSize}
          onChange={(e) => onPageSizeChange?.(Number(e.target.value))}
          className="admin-control h-8 rounded-lg px-2 text-xs"
        >
          {[6, 12, 24, 48].map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
