import { Loader2 } from "lucide-react";

import { cn } from "@/lib/utils";

/** Spinner minimo para markers de progreso. */
export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cn("size-3.5 animate-spin", className)} aria-hidden />;
}
