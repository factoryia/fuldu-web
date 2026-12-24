"use client";

import { ACENTOS, applyAccent } from "@/lib/apariencia";
import { cn } from "@/lib/utils";

export function AppearanceColors({
  value,
  onChange,
}: {
  value: string;
  onChange: (hex: string) => void;
}) {
  return (
    <section>
      <header className="mb-4 space-y-1">
        <h2 className="text-base font-semibold tracking-tight">Esquema de colores</h2>
        <p className="max-w-2xl text-sm text-muted-foreground">
          El acento de botones, foco y la marca si no hay logo. Se aplica al
          momento; Guardar lo deja fijo para todo el equipo.
        </p>
      </header>

      <div className="flex flex-wrap items-center gap-3">
        {ACENTOS.map((scheme) => {
          const selected = value.toLowerCase() === scheme.hex.toLowerCase();
          return (
            <button
              key={scheme.id}
              type="button"
              title={scheme.label}
              aria-label={scheme.label}
              aria-pressed={selected}
              onClick={() => {
                onChange(scheme.hex);
                applyAccent(scheme.hex);
              }}
              className={cn(
                "size-10 rounded-full border-4 transition-transform duration-150",
                selected
                  ? "scale-110 border-background ring-2 ring-primary"
                  : "border-transparent hover:scale-105 hover:ring-2 hover:ring-border",
              )}
              style={{ backgroundColor: scheme.hex }}
            />
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {ACENTOS.map((scheme) => {
          const selected = value.toLowerCase() === scheme.hex.toLowerCase();
          return (
            <span
              key={scheme.id}
              className={cn(
                "rounded-md px-2 py-0.5 text-xs font-medium",
                selected
                  ? "bg-primary-solid text-primary-foreground"
                  : "bg-secondary text-muted-foreground",
              )}
            >
              {scheme.label}
            </span>
          );
        })}
      </div>
    </section>
  );
}
