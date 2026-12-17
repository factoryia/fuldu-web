"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpIcon, CheckIcon, ChevronDownIcon, Loader2Icon } from "lucide-react";
import { cn } from "@/lib/utils";
import { avisoDeLargo } from "@/lib/sitios";
import type { ModeloConIcono } from "@/components/sitios/nextly/modelos";

/**
 * Las piezas del cuadro de pedido, comunes a la portada (ProjectForm) y al
 * chat (MessageForm): la tarjeta, el chip del modelo abajo a la izquierda y el
 * boton redondo de enviar abajo a la derecha, como en v0.
 */

export function PromptCard({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative w-full rounded-xl border bg-card text-card-foreground shadow-[0_1px_2px_rgb(0_0_0/0.04),0_8px_24px_-12px_rgb(0_0_0/0.12)] transition-colors focus-within:border-ring/60",
        className
      )}
    >
      {children}
    </div>
  );
}

/** Por que no se puede enviar (SIT-15): debajo del cuadro, solo si sobra texto. */
export function AvisoDelPrompt({ texto }: { texto: string }) {
  const aviso = avisoDeLargo(texto ?? "");
  if (!aviso) return null;
  return (
    <p role="alert" className="mt-2 px-1 text-xs leading-relaxed text-destructive">
      {aviso}
    </p>
  );
}

/** El chip del modelo y su menu. `openUp` lo abre hacia arriba (en el chat). */
export function ModelSelector({
  models,
  value,
  onChange,
  openUp = false,
  disabled = false,
}: {
  models: ModeloConIcono[];
  value: ModeloConIcono | null;
  onChange: (model: ModeloConIcono) => void;
  openUp?: boolean;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Se cierra al tocar fuera o con Escape.
  useEffect(() => {
    if (!open) return;
    const fuera = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", fuera);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", fuera);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative min-w-0">
      <button
        type="button"
        aria-label="Modelo"
        aria-haspopup="listbox"
        aria-expanded={open}
        disabled={disabled || models.length === 0}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex h-8 max-w-full min-w-0 items-center gap-1.5 rounded-md px-2 text-xs font-medium whitespace-nowrap text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:opacity-50 aria-expanded:bg-accent aria-expanded:text-foreground"
      >
        {value?.icon && <span className="flex size-3.5 items-center justify-center [&_svg]:size-3.5">{value.icon}</span>}
        <span className="truncate">{value?.label ?? "Sin modelos disponibles"}</span>
        <ChevronDownIcon className="size-3.5 opacity-60" aria-hidden />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Modelos"
          className={cn(
            "absolute left-0 z-50 w-72 rounded-lg border bg-popover p-1 text-popover-foreground shadow-lg animate-in fade-in-0 zoom-in-95 duration-100",
            openUp ? "bottom-full mb-2" : "top-full mt-2"
          )}
        >
          {models.map((model) => {
            const disabled = !model.available;
            const selected = value?.name === model.name;
            return (
              <button
                key={model.name}
                type="button"
                role="option"
                aria-selected={selected}
                disabled={disabled}
                onClick={() => {
                  if (!disabled) onChange(model);
                  setOpen(false);
                }}
                className="flex w-full items-start gap-2 rounded-md px-2 py-1.5 text-left transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent"
              >
                <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center [&_svg]:size-3.5">
                  {model.icon}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2 text-sm font-medium">
                    {model.label}
                    {disabled && (
                      <span className="rounded border px-1 py-px text-[10px] font-medium text-muted-foreground">
                        No disponible
                      </span>
                    )}
                  </span>
                  <span className="block text-xs text-muted-foreground">{model.description}</span>
                </span>
                {selected && <CheckIcon className="mt-0.5 size-4 shrink-0" aria-hidden />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/** El ⌘ Enter y el boton redondo negro. */
export function SendButton({
  label,
  disabled,
  pending,
  title,
}: {
  label: string;
  disabled: boolean;
  pending: boolean;
  title?: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <kbd className="hidden select-none items-center gap-0.5 font-mono text-[11px] text-muted-foreground sm:inline-flex">
        <span>⌘</span>
        <span>Enter</span>
      </kbd>
      <button
        type="submit"
        aria-label={label}
        title={title}
        disabled={disabled}
        className="inline-flex size-8 items-center justify-center rounded-full bg-primary text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-30"
      >
        {pending ? (
          <Loader2Icon className="size-4 animate-spin" aria-hidden />
        ) : (
          <ArrowUpIcon className="size-4" aria-hidden />
        )}
      </button>
    </div>
  );
}
