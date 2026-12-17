import { Skeleton } from "@/components/ui/skeleton";

/**
 * Esqueleto con la forma real de la pagina: cabecera, barra de filtros y filas
 * del registro. Un spinner centrado no dice nada sobre lo que esta por llegar.
 */
export default function Loading() {
  return (
    <div className="min-h-0 w-full flex-1 overflow-y-auto px-4 py-5 sm:px-5 lg:px-6">
      <div className="mb-6 space-y-2">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>

      <div className="space-y-4">
        <div className="flex flex-wrap items-end gap-3 rounded-xl border border-border bg-card p-3 sm:p-4">
          {[0, 1, 2].map((i) => (
            <div key={i} className="min-w-0 flex-1 basis-40 space-y-1">
              <Skeleton className="h-3 w-16" />
              <Skeleton className="h-9 w-full rounded-lg" />
            </div>
          ))}
        </div>

        <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="flex items-start gap-3 px-4 py-3">
              <Skeleton className="size-7 shrink-0 rounded-lg" />
              <div className="min-w-0 flex-1 space-y-1.5">
                <Skeleton className="h-3.5 w-64 max-w-full" />
                <Skeleton className="h-3 w-80 max-w-full" />
              </div>
              <Skeleton className="h-5 w-16 shrink-0 rounded-md" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
