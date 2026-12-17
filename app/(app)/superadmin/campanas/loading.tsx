import { Skeleton } from "@/components/ui/skeleton";

/** Esqueleto con la forma real de la pagina: aviso, resumen, tres secciones y el historial. */
export default function Loading() {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:px-6 lg:px-8 w-full">
      <div className="mb-6 space-y-2">
        <Skeleton className="h-6 w-56" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <Skeleton className="mb-6 h-14 w-full rounded-xl" />
      <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-20 rounded-xl" />
        ))}
      </div>
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} className="mb-6 h-40 w-full rounded-xl" />
      ))}
    </div>
  );
}
