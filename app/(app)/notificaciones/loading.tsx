import { Skeleton } from "@/components/ui/skeleton";

/** Esqueleto con la forma real: cabecera y filas de avisos. */
export default function Loading() {
  return (
    <div className="min-h-0 w-full flex-1 overflow-y-auto px-8 py-8 sm:px-10 sm:py-10 lg:px-12">
      <div className="mx-auto w-full max-w-4xl">
        <div className="mb-6 space-y-2">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-80 max-w-full" />
        </div>

        <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex gap-3 p-4 sm:px-5">
              <Skeleton className="mt-1.5 size-2 shrink-0 rounded-full" />
              <div className="min-w-0 flex-1 space-y-2">
                <Skeleton className="h-3.5 w-56 max-w-full" />
                <Skeleton className="h-3 w-full max-w-md" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
