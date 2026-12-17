import { Skeleton } from "@/components/ui/skeleton";

/**
 * Esqueleto con la forma real: migaja, cabecera, tarjeta del plan y filas.
 * Un spinner centrado no dice nada sobre lo que esta por llegar.
 */
export default function Loading() {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:px-6 lg:px-8 w-full">
      <Skeleton className="mb-4 h-4 w-20" />

      <div className="mb-6 flex items-start justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-4 w-64" />
        </div>
        <Skeleton className="h-6 w-16 rounded-md" />
      </div>

      <div className="mb-6 rounded-xl border border-border p-5">
        <Skeleton className="h-4 w-20" />
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="space-y-1.5">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-4 w-28" />
            </div>
          ))}
        </div>
      </div>

      <Skeleton className="mb-3 h-3 w-40" />
      <Skeleton className="mb-4 h-9 w-full max-w-xs" />

      <div className="overflow-hidden rounded-xl border border-border">
        <div className="border-b border-border bg-muted/50 px-4 py-3">
          <Skeleton className="h-4 w-24" />
        </div>
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="flex items-center gap-4 border-b border-border px-4 py-4 last:border-0"
          >
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-5 w-16 rounded-md" />
            <Skeleton className="ml-auto h-4 w-20" />
          </div>
        ))}
      </div>
    </div>
  );
}
