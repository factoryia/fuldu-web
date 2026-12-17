import { Skeleton } from "@/components/ui/skeleton";

/**
 * Esqueleto con la forma real de la pagina: cabecera, buscador y filas.
 * Un spinner centrado no dice nada sobre lo que esta por llegar.
 */
export default function Loading() {
  return (
    <div className="overflow-y-auto px-4 py-6 sm:px-6 lg:px-8 mx-auto max-w-5xl">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-4 w-56" />
        </div>
        <Skeleton className="h-9 w-36" />
      </div>

      <Skeleton className="mb-4 h-9 w-full max-w-xs" />

      <div className="overflow-hidden rounded-xl border border-border">
        <div className="border-b border-border bg-muted/50 px-4 py-3">
          <Skeleton className="h-4 w-24" />
        </div>
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex items-center gap-4 border-b border-border px-4 py-4 last:border-0">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-5 w-16 rounded-md" />
            <Skeleton className="ml-auto h-4 w-12" />
          </div>
        ))}
      </div>
    </div>
  );
}
