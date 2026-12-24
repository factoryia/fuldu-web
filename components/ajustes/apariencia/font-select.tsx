"use client";

import { FUENTES, applyFont, type UiFont } from "@/lib/apariencia";
import { cn } from "@/lib/utils";

export function AppearanceFonts({
  value,
  onChange,
}: {
  value: UiFont;
  onChange: (font: UiFont) => void;
}) {
  return (
    <section>
      <header className="mb-4 space-y-1">
        <h2 className="text-base font-semibold tracking-tight">Tipografia</h2>
        <p className="max-w-2xl text-sm text-muted-foreground">
          La fuente de la interfaz. Solo en este dispositivo.
        </p>
      </header>

      <div className="flex flex-wrap gap-3">
        {FUENTES.map((font) => {
          const selected = value === font.value;
          return (
            <button
              key={font.value}
              type="button"
              onClick={() => {
                onChange(font.value);
                applyFont(font.value);
              }}
              aria-pressed={selected}
              className={cn(
                "rounded-lg border px-4 py-2 text-sm transition-colors duration-150",
                `font-${font.value}`,
                selected
                  ? "border-primary bg-primary-solid text-primary-foreground"
                  : "border-border bg-muted text-muted-foreground hover:border-primary hover:text-foreground",
              )}
            >
              {font.label}
            </button>
          );
        })}
      </div>
    </section>
  );
}
