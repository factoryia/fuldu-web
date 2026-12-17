import { Skeleton } from "@/components/ui/skeleton";

/** Esqueleto con la forma real del detalle: cabecera, ficha y tarjetas. */
export default function Loading() {
  return (
    <div className="min-h-0 w-full flex-1 overflow-y-auto px-4 py-5 sm:px-5 lg:px-6">
      <Skeleton className="mb-4 h-3.5 w-32" />

      <div className="mb-6 flex items-start justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-6 w-56" />
          <Skeleton className="h-4 w-72 max-w-full" />
        </div>
        <Skeleton className="h-9 w-48 shrink-0 rounded-lg" />
      </div>

      <div className="space-y-6">
        <Skeleton className="h-40 w-full rounded-2xl" />
        <Skeleton className="h-32 w-full rounded-2xl" />
        <Skeleton className="h-48 w-full rounded-2xl" />
      </div>
    </div>
  );
}
