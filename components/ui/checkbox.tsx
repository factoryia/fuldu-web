"use client";

import * as React from "react";
import { Check, Minus } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Casilla del panel con la apariencia del tema.
 *
 * Por dentro sigue siendo un checkbox nativo: teclado, foco, lector de
 * pantalla, `label` que la envuelve y el estado a medias (`indeterminate`)
 * son del navegador. Solo cambia como se pinta: la caja nativa se apaga con
 * `appearance-none` y encima se dibuja el visto o la raya.
 */
export function Checkbox({
  checked = false,
  indeterminate = false,
  size = "md",
  className,
  ...props
}: Omit<React.InputHTMLAttributes<HTMLInputElement>, "type" | "size" | "checked"> & {
  checked?: boolean;
  /** "Algunos": pinta una raya en vez del visto. */
  indeterminate?: boolean;
  size?: "sm" | "md";
}) {
  const ref = React.useRef<HTMLInputElement>(null);
  React.useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate;
  }, [indeterminate]);

  const lleno = checked || indeterminate;

  return (
    <span
      className={cn(
        "relative inline-flex shrink-0",
        size === "sm" ? "size-3.5" : "size-4",
        className,
      )}
    >
      <input
        ref={ref}
        type="checkbox"
        checked={checked}
        className={cn(
          "peer size-full cursor-pointer appearance-none rounded-[5px] border bg-background shadow-xs",
          "transition-[background-color,border-color] duration-150 ease-out",
          lleno ? "border-primary bg-primary" : "border-foreground/25 hover:border-primary/70",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]",
          "disabled:cursor-not-allowed disabled:opacity-50",
          !lleno && "disabled:hover:border-foreground/25",
        )}
        {...props}
      />
      <Check
        aria-hidden
        strokeWidth={3.25}
        className={cn(
          "pointer-events-none absolute inset-0 m-auto text-primary-foreground transition-[opacity,scale] duration-150 ease-out",
          size === "sm" ? "size-2.5" : "size-3",
          // Apagada se ve a la mitad, como la caja (la opacidad del input no le llega).
          checked && !indeterminate ? "scale-100 opacity-100 peer-disabled:opacity-50" : "scale-50 opacity-0",
        )}
      />
      <Minus
        aria-hidden
        strokeWidth={3.25}
        className={cn(
          "pointer-events-none absolute inset-0 m-auto text-primary-foreground transition-[opacity,scale] duration-150 ease-out",
          size === "sm" ? "size-2.5" : "size-3",
          indeterminate ? "scale-100 opacity-100 peer-disabled:opacity-50" : "scale-50 opacity-0",
        )}
      />
    </span>
  );
}
