"use client";

import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";

import { cn } from "@/lib/utils";
import {
  dismiss,
  subscribeToasts,
  type ToastItem,
  type ToastVariant,
} from "@/lib/toast";

const ICONO: Record<ToastVariant, typeof CheckCircle2> = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
};

const TONO: Record<ToastVariant, string> = {
  success: "text-[var(--success)]",
  error: "text-destructive",
  info: "text-muted-foreground",
};

/**
 * La bandeja de toasts. Vive en el layout raiz, una sola vez.
 *
 * Abajo a la derecha: no empuja el contenido y no tapa el rail. Se anuncia
 * con aria-live para quien no esta mirando esa esquina.
 */
export function Toaster() {
  const [items, setItems] = useState<ToastItem[]>([]);

  useEffect(() => subscribeToasts(setItems), []);

  if (items.length === 0) return null;

  return (
    <div
      className="pointer-events-none fixed inset-x-4 bottom-6 z-[100] flex flex-col items-end gap-2 sm:inset-x-auto sm:right-6"
      aria-live="polite"
      aria-relevant="additions"
    >
      {items.map((t) => {
        const Icon = ICONO[t.variant];
        return (
          <div
            key={t.id}
            role="status"
            className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border border-border bg-card px-3.5 py-3 text-sm shadow-md sm:w-96"
          >
            <Icon className={cn("mt-0.5 size-4 shrink-0", TONO[t.variant])} aria-hidden />
            <p className="min-w-0 flex-1 text-foreground">{t.message}</p>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              className="rounded-md p-0.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              aria-label="Cerrar aviso"
            >
              <X className="size-3.5" aria-hidden />
            </button>
          </div>
        );
      })}
    </div>
  );
}
