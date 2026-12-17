import { Skeleton } from "@/components/ui/skeleton";

/**
 * Esqueleto con la forma real de la pagina: cabecera y tarjetas. Sin las
 * secciones, que solo tienen los negocios con el seguimiento automatico.
 * La lista sale de Meta en vivo y puede tardar un par de segundos; sin esto,
 * al entrar o al cambiar de seccion no se veia que algo estuviera pasando.
 */
export default function Loading() {
  return (
    <div className="min-h-0 w-full flex-1 overflow-y-auto bg-page px-5 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-7">
      <div className="mb-6 space-y-2">
        <Skeleton className="h-6 w-36" />
        <Skeleton className="h-4 w-[28rem] max-w-full" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="space-y-4 rounded-2xl border border-border bg-card p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1.5">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-24" />
              </div>
              <Skeleton className="h-5 w-16 rounded-md" />
            </div>
            <div className="space-y-1.5">
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-4/5" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
