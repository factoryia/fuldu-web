import { Skeleton } from "@/components/ui/skeleton";

/**
 * Esqueleto con la forma real de la ficha: migaja, cabecera, pestanas y dos
 * bloques de datos. Un spinner centrado no dice nada sobre lo que esta por
 * llegar, y aqui lo que llega son fichas de datos, no una lista.
 */
export default function Loading() {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:px-6 lg:px-8">
      <Skeleton className="mb-4 h-4 w-24" />

      <div className="mb-6 flex items-start justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-6 w-56" />
          <Skeleton className="h-4 w-64" />
        </div>
        <Skeleton className="h-6 w-20 rounded-md" />
      </div>

      <div className="mb-6 flex gap-4 border-b border-border pb-2.5">
        {[0, 1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-4 w-16" />
        ))}
      </div>

      {[0, 1].map((bloque) => (
        <div key={bloque} className="mb-3 rounded-xl border border-border bg-card p-5">
          <Skeleton className="h-4 w-28" />
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="space-y-1.5">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-4 w-32" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
