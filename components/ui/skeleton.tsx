import { cn } from "@/lib/utils";

/** Bloque de carga. Debe imitar la forma del contenido real, no ser un spinner. */
export function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  // Sin parpadeo para quien pidio menos movimiento en su sistema.
  return <div className={cn("animate-pulse rounded-md bg-muted motion-reduce:animate-none", className)} {...props} />;
}
