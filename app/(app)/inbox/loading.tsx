import { InboxListSkeleton } from "@/components/inbox/inbox-list-pane";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Fallback de la pagina (no del layout). El layout ya tiene su propio
 * Suspense; esto cubre el hueco del hilo al entrar a /inbox sin conversacion.
 */
export default function Loading() {
  return (
    <div className="flex min-h-0 flex-1">
      <div className="flex w-full flex-col border-border md:hidden">
        <InboxListSkeleton />
      </div>
      <div className="hidden flex-1 items-center justify-center md:flex">
        <Skeleton className="size-12 rounded-2xl" />
      </div>
    </div>
  );
}
