import { Skeleton } from "@/components/ui/skeleton";

/**
 * Esqueleto con la forma real: cabecera, tarjeta del plan actual y las de los
 * disponibles. Un spinner centrado no dice nada sobre lo que esta por llegar.
 */
export default function Loading() {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:px-6 lg:px-8 w-full">
      <div className="mb-6 space-y-2">
        <Skeleton className="h-6 w-24" />
        <Skeleton className="h-4 w-80" />
      </div>

      <div className="mb-6 rounded-xl border border-border p-5">
        <Skeleton className="h-4 w-32" />
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="space-y-1.5">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-4 w-28" />
            </div>
          ))}
        </div>
      </div>

      <Skeleton className="mb-1 h-4 w-40" />
      <Skeleton className="mb-4 h-3 w-72" />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="rounded-xl border border-border p-4">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="mt-2 h-6 w-28" />
            <Skeleton className="mt-1 h-3 w-20" />
            <div className="mt-4 border-t border-border pt-3">
              <Skeleton className="h-3 w-32" />
              <Skeleton className="mt-2 h-5 w-40 rounded-md" />
            </div>
            <Skeleton className="ml-auto mt-4 h-8 w-32" />
          </div>
        ))}
      </div>
    </div>
  );
}
