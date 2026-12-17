import { Skeleton } from "@/components/ui/skeleton";

/** Esqueleto con la forma real de la pagina: cabecera, aviso, filas y el historial. */
export default function Loading() {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:px-6 lg:px-8 w-full">
      <div className="mb-6 space-y-2">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>

      <div className="mb-4 flex items-start justify-between gap-4">
        <Skeleton className="h-14 w-full max-w-2xl rounded-xl" />
        <Skeleton className="h-9 w-52" />
      </div>

      <div className="overflow-hidden rounded-xl border border-border">
        <div className="border-b border-border bg-muted/50 px-4 py-3">
          <Skeleton className="h-4 w-24" />
        </div>
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex items-center gap-4 border-b border-border px-4 py-4 last:border-0">
            <div className="space-y-1.5">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-3 w-52" />
            </div>
            <Skeleton className="h-5 w-24 rounded-md" />
            <Skeleton className="h-4 w-20" />
            <Skeleton className="ml-auto h-8 w-28" />
          </div>
        ))}
      </div>

      <div className="mt-10 space-y-3">
        <Skeleton className="h-5 w-24" />
        <Skeleton className="h-24 w-full rounded-xl" />
      </div>
    </div>
  );
}
