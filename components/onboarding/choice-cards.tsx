"use client";

import type { LucideIcon } from "lucide-react";

import { ChannelLogo } from "@/components/integracion/channel-logo";
import { cn } from "@/lib/utils";

export interface Choice {
  value: string;
  label: string;
  /** Etiqueta corta destacada: precio, "recomendado", "te la creamos". */
  tag?: string;
  description?: string;
  icon?: LucideIcon;
  /** Logo en /public. Si llega, sustituye al icono. */
  logo?: string;
  logoKind?: "icon" | "wordmark";
}

/**
 * Rejilla de opciones excluyentes presentadas como tarjetas.
 *
 * Siguen siendo <input type="radio"> reales bajo el estilo: asi funcionan las
 * flechas del teclado, el foco y los lectores de pantalla sin reimplementar
 * nada de eso a mano. Cuatro de los cinco pasos del asistente son una eleccion
 * de este tipo, de ahi que valga la pena tenerlo una sola vez.
 */
export function ChoiceCards({
  name,
  options,
  value,
  onChange,
  columns = 2,
  disabled,
}: {
  name: string;
  options: readonly Choice[];
  value: string | null;
  onChange: (value: string) => void;
  columns?: 1 | 2 | 3;
  disabled?: boolean;
}) {
  const grid = { 1: "", 2: "sm:grid-cols-2", 3: "sm:grid-cols-3" }[columns];

  return (
    <div className={cn("grid gap-3", grid)} role="radiogroup">
      {options.map(({ value: option, label, tag, description, icon: Icon, logo, logoKind }) => {
        const selected = value === option;

        return (
          <label
            key={option}
            className={cn(
              "relative flex cursor-pointer flex-col gap-1.5 rounded-[var(--auth-r-field)] border p-4 transition-colors duration-150",
              "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--ring)]",
              disabled && "cursor-not-allowed opacity-60",
              selected
                ? "border-auth-brand bg-auth-brand/[0.06]"
                : "border-auth-line hover:border-auth-placeholder/60 hover:bg-auth-title/[0.03]",
            )}
          >
            <input
              type="radio"
              name={name}
              value={option}
              checked={selected}
              disabled={disabled}
              onChange={() => onChange(option)}
              className="sr-only"
            />

            <div className="flex min-h-6 items-center gap-2">
              {logo ? (
                <ChannelLogo option={{ label, logo, logoKind }} />
              ) : Icon ? (
                <Icon
                  className={cn("size-4 shrink-0", selected ? "text-auth-brand" : "text-auth-placeholder")}
                  aria-hidden
                />
              ) : null}
              {logoKind !== "wordmark" && (
                <span className="text-[length:var(--auth-label-size)] font-medium text-auth-title">
                  {label}
                </span>
              )}
            </div>

            {tag && (
              <span
                className={cn(
                  "w-fit rounded-md px-1.5 py-0.5 text-xs font-medium",
                  selected ? "bg-auth-brand/12 text-auth-brand" : "bg-auth-title/[0.05] text-auth-subtle",
                )}
              >
                {tag}
              </span>
            )}

            {description && (
              <p className="text-xs leading-relaxed text-auth-subtle">{description}</p>
            )}
          </label>
        );
      })}
    </div>
  );
}
