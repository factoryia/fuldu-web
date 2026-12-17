import { Skeleton } from "@/components/ui/skeleton";

/**
 * Esqueleto con la forma real del tablero: cabecera, cuatro cifras, pestanas y
 * filas. Un spinner centrado no dice nada sobre lo que esta por llegar.
 */
export default function Loading() {
  return (
    <div className="min-h-0 w-full flex-1 overflow-y-auto px-4 py-5 sm:px-5 lg:px-6">
      <div className="mb-6 space-y-2">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>

      <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-28 w-full rounded-[var(--radius-lg,22px)]" />
        ))}
      </div>

      <div className="mb-5 flex gap-3">
        {[0, 1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-6 w-24" />
        ))}
      </div>

      <div className="divide-y divide-border overflow-hidden rounded-[var(--radius-lg,22px)] border border-border bg-card">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="flex items-start gap-4 px-6 py-4">
            <div className="min-w-0 flex-1 space-y-1.5">
              <Skeleton className="h-3.5 w-40" />
              <Skeleton className="h-3 w-72 max-w-full" />
            </div>
            <Skeleton className="h-5 w-20 shrink-0 rounded-md" />
          </div>
        ))}
      </div>
    </div>
  );
}
