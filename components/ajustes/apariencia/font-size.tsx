"use client";

import { TAMANOS, applyFontSize, type UiFontSize } from "@/lib/apariencia";
import { cn } from "@/lib/utils";

export function AppearanceFontSize({
  value,
  onChange,
}: {
  value: UiFontSize;
  onChange: (size: UiFontSize) => void;
}) {
  return (
    <section>
      <header className="mb-4 space-y-1">
        <h2 className="text-base font-semibold tracking-tight">Tamano de fuente</h2>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Ajusta el texto para leer mejor. Solo en este dispositivo.
        </p>
      </header>

      <div className="flex flex-wrap gap-4">
        {TAMANOS.map((size) => {
          const selected = value === size.value;
          return (
            <button
              key={size.value}
              type="button"
              onClick={() => {
                onChange(size.value);
                applyFontSize(size.value);
              }}
              aria-pressed={selected}
              className={cn(
                "min-w-[200px] flex-1 basis-[calc(33.333%-1rem)] rounded-lg border px-4 py-3 text-left transition-colors duration-150",
                selected
                  ? "border-primary bg-primary/10"
                  : "border-border hover:border-foreground",
              )}
            >
              <div className={cn("font-medium", size.sample)}>Aa</div>
              <div className="mt-1 text-sm font-semibold">{size.label}</div>
              <div className="text-xs text-muted-foreground">{size.description}</div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
