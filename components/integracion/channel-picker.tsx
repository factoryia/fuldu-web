"use client";

import { cn } from "@/lib/utils";
import { CHANNEL_OPTIONS } from "@/lib/channels";
import { ChannelLogo } from "./channel-logo";
import type { ChannelChoice } from "@/types";

interface ChannelPickerProps {
  value: ChannelChoice;
  onChange: (value: ChannelChoice) => void;
  disabled?: boolean;
}

/**
 * Las tres formas de atender WhatsApp, con el logo de cada una.
 *
 * Siguen siendo radios reales: flechas, foco y lector de pantalla funcionan
 * sin reimplementarlos. El logo identifica al proveedor; el texto dice que
 * implica para el negocio.
 */
export function ChannelPicker({ value, onChange, disabled }: ChannelPickerProps) {
  return (
    <fieldset disabled={disabled}>
      <legend className="mb-2 text-sm font-medium">Como quieres atender WhatsApp?</legend>

      <div className="grid gap-3 sm:grid-cols-3" role="radiogroup">
        {CHANNEL_OPTIONS.map((option) => {
          const selected = value === option.value;

          return (
            <label
              key={option.value}
              className={cn(
                "relative flex cursor-pointer flex-col gap-1.5 rounded-xl border p-4 transition-colors duration-150",
                "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--ring)]",
                disabled && "cursor-not-allowed opacity-60",
                selected
                  ? "border-primary bg-primary/5"
                  : "border-border hover:border-foreground/20 hover:bg-accent/40",
              )}
            >
              <input
                type="radio"
                name="choice"
                value={option.value}
                checked={selected}
                onChange={() => onChange(option.value)}
                className="sr-only"
              />

              <div className="flex min-h-6 items-center gap-2">
                <ChannelLogo option={option} />
                {option.logoKind !== "wordmark" && (
                  <span className="text-sm font-medium">{option.label}</span>
                )}
              </div>

              <span
                className={cn(
                  "w-fit rounded-md px-1.5 py-0.5 text-xs font-medium",
                  selected ? "bg-primary/12 text-primary" : "bg-muted text-muted-foreground",
                )}
              >
                {option.tag}
              </span>

              <p className="text-xs leading-relaxed text-muted-foreground">{option.description}</p>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
