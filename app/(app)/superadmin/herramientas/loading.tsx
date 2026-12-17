import { Skeleton } from "@/components/ui/skeleton";

/** Esqueleto con la forma real de la pagina: aviso, cifras, filtros y la tabla. */
export default function Loading() {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:px-6 lg:px-8 w-full">
      <div className="mb-6 space-y-2">
        <Skeleton className="h-6 w-64" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <Skeleton className="mb-6 h-16 w-full rounded-xl" />
      <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {[0, 1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-16 rounded-xl" />
        ))}
      </div>
      <div className="mb-4 flex gap-3">
        <Skeleton className="h-10 w-52" />
        <Skeleton className="h-10 w-52" />
      </div>
      <Skeleton className="h-96 w-full rounded-xl" />
    </div>
  );
}
