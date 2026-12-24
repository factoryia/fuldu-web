"use client";

import { Check, Info, Monitor, Moon, Sun } from "lucide-react";

import { applyTheme, type ThemeChoice } from "@/lib/apariencia";
import { cn } from "@/lib/utils";

const TEMAS = [
  {
    value: "light" as const,
    label: "Claro",
    description: "Siempre fondo claro. Sirve de dia o en una oficina luminosa.",
    preview: "light" as const,
    icon: Sun,
  },
  {
    value: "dark" as const,
    label: "Oscuro",
    description: "Siempre fondo oscuro. Cansa menos la vista de noche.",
    preview: "dark" as const,
    icon: Moon,
  },
  {
    value: "system" as const,
    label: "Sistema",
    subtitle: "Automatico",
    description: "Sigue al dispositivo. Cambia solo al amanecer y al anochecer.",
    preview: "system" as const,
    icon: Monitor,
  },
];

function PreviewWindow({ type }: { type: "light" | "dark" | "system" }) {
  const oscuro = type === "dark";
  const claro = type === "light";

  return (
    <div
      className={cn(
        "relative h-24 w-full overflow-hidden rounded-lg border-2",
        oscuro
          ? "border-[#27272e] bg-[#131316]"
          : claro
            ? "border-[#e9e9ec] bg-white"
            : "border-[#96969d] bg-linear-to-r from-[#131316] via-[#696970] to-white",
      )}
    >
      <div
        className={cn(
          "flex items-center gap-1.5 border-b p-2",
          oscuro
            ? "border-[#27272e] bg-[#17171b]"
            : claro
              ? "border-[#e9e9ec] bg-[#f4f4f6]"
              : "border-[#74747d] bg-[#3a3a42]",
        )}
      >
        <span className="size-2 rounded-full bg-[#ef5155]" />
        <span className="size-2 rounded-full bg-[#e6b325]" />
        <span className="size-2 rounded-full bg-[#3d9a5f]" />
      </div>
      <div className="space-y-1 p-2">
        <div
          className={cn("h-2 rounded", oscuro ? "bg-[#27272e]" : claro ? "bg-[#e9e9ec]" : "bg-[#5a5a63]")}
          style={{ width: "80%" }}
        />
        <div
          className={cn("h-2 rounded", oscuro ? "bg-[#22222a]" : claro ? "bg-[#f4f4f6]" : "bg-[#6e6e77]")}
          style={{ width: "60%" }}
        />
        <div
          className={cn("h-2 rounded", oscuro ? "bg-[#27272e]" : claro ? "bg-[#e9e9ec]" : "bg-[#5a5a63]")}
          style={{ width: "90%" }}
        />
      </div>
    </div>
  );
}

export function AppearanceTheme({
  value,
  onChange,
}: {
  value: ThemeChoice;
  onChange: (value: ThemeChoice) => void;
}) {
  return (
    <section>
      <header className="mb-4 space-y-1">
        <h2 className="text-base font-semibold tracking-tight">Tema</h2>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Elige el aspecto de la interfaz. Puedes fijarlo o dejar que siga al
          sistema.
        </p>
      </header>

      <div className="flex flex-wrap gap-4">
        {TEMAS.map((option) => {
          const Icon = option.icon;
          const selected = value === option.value;
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => {
                onChange(option.value);
                applyTheme(option.value);
              }}
              aria-pressed={selected}
              className={cn(
                "relative min-w-[240px] flex-1 basis-[calc(33.333%-1rem)] rounded-xl border-2 p-4 text-left transition-colors duration-150",
                selected
                  ? "border-primary bg-primary/5"
                  : "border-border hover:border-primary/40 hover:bg-primary/5",
              )}
            >
              <div className="mb-4">
                <PreviewWindow type={option.preview} />
              </div>
              <div className="flex items-center gap-2">
                <Icon
                  className={cn("size-4", selected ? "text-primary" : "text-muted-foreground")}
                  aria-hidden
                />
                <span className="text-sm font-medium">{option.label}</span>
                {option.subtitle && (
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[11px]",
                      selected
                        ? "bg-primary-solid text-primary-foreground"
                        : "bg-muted text-muted-foreground",
                    )}
                  >
                    {option.subtitle}
                  </span>
                )}
              </div>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                {option.description}
              </p>
              {selected && (
                <span className="absolute top-2 right-2 flex size-5 items-center justify-center rounded-full bg-primary">
                  <Check className="size-3 text-primary-foreground" aria-hidden />
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-6 flex items-start gap-3 rounded-lg bg-muted/50 p-4">
        <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
          <Info className="size-4" aria-hidden />
        </span>
        <div>
          <p className="text-sm font-medium">Cambio automatico de tema</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Con el tema del sistema, la interfaz pasa de claro a oscuro segun el
            dispositivo. Es lo mas comodo a lo largo del dia.
          </p>
        </div>
      </div>
    </section>
  );
}
