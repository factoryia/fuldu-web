"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Vuelve a pedir al servidor lo que fallo, sin recargar la pagina entera: el
 * resto de lo que ya se ve se queda.
 */
export function ReintentarCarga({ className }: { className?: string }) {
  const router = useRouter();
  const [pendiente, empezar] = useTransition();
  return (
    <button
      type="button"
      disabled={pendiente}
      onClick={() => empezar(() => router.refresh())}
      className={cn(
        "inline-flex items-center gap-1 text-sm font-medium text-foreground underline-offset-2 hover:underline disabled:opacity-60",
        className,
      )}
    >
      <RefreshCw className={cn("size-3.5", pendiente && "animate-spin motion-reduce:animate-none")} aria-hidden />
      {pendiente ? "Reintentando…" : "Reintentar"}
    </button>
  );
}
