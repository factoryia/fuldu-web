"use client";

import { useEffect, useRef } from "react";
import { Check, Minus } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Casilla de la bandeja.
 *
 * Es un input real: foco, barra espaciadora y lector de pantalla. El dibujo
 * del navegador se apaga con `appearance-none` y la marca es un icono encima.
 * El estado mixto (algunas filas si, otras no) usa `indeterminate`, que no
 * existe como atributo HTML y hay que poner en el nodo.
 *
 * El clic no debe abrir el hilo: quien lo ponga junto a un Link tiene que
 * cortar la propagacion aqui, no en cada fila.
 */
export function InboxCheck({
  checked,
  indeterminate = false,
  onToggle,
  "aria-label": ariaLabel,
}: {
  checked: boolean;
  indeterminate?: boolean;
  onToggle: (shift: boolean) => void;
  "aria-label": string;
}) {
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate && !checked;
  }, [indeterminate, checked]);

  const mixto = indeterminate && !checked;

  return (
    <label
      className="flex size-8 shrink-0 cursor-pointer items-center justify-center"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onToggle(e.shiftKey);
      }}
      onMouseDown={(e) => e.stopPropagation()}
    >
      <span className="relative inline-flex size-4 items-center justify-center">
        <input
          ref={ref}
          type="checkbox"
          checked={checked}
          onChange={() => {}}
          aria-label={ariaLabel}
          className={cn(
            "size-4 cursor-pointer appearance-none rounded-[4px] border border-border bg-background transition-colors",
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
            checked || mixto ? "border-primary bg-primary" : "hover:border-foreground/40",
          )}
        />
        {mixto ? (
          <Minus
            className="pointer-events-none absolute size-2.5 text-primary-foreground"
            strokeWidth={3}
            aria-hidden
          />
        ) : (
          <Check
            className={cn(
              "pointer-events-none absolute size-2.5 text-primary-foreground transition-opacity",
              checked ? "opacity-100" : "opacity-0",
            )}
            strokeWidth={3.5}
            aria-hidden
          />
        )}
      </span>
    </label>
  );
}
