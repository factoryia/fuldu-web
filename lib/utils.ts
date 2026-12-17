import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/**
 * Los colores de la superficie de acceso no existen en la escala por defecto
 * de Tailwind, asi que tailwind-merge no los reconocia como colores: al
 * componer `bg-auth-card` sobre una primitiva que ya trae `bg-background`,
 * las dos clases sobrevivian y ganaba la que el orden del CSS pusiera despues.
 * Funcionaba por casualidad. Declararlos aqui hace que `cn` los trate como lo
 * que son y la ultima gane, que es el contrato que promete la funcion.
 *
 * Los tamanos y radios no necesitan esta lista: se consumen como
 * `h-[var(--auth-control-h)]`, y los valores arbitrarios ya se resuelven bien.
 */
const AUTH_COLORS = [
  "auth-bg",
  "auth-card",
  "auth-line",
  "auth-title",
  "auth-subtle",
  "auth-placeholder",
  "auth-brand",
  "auth-action",
  "auth-action-fg",
];

const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "bg-color": [{ bg: AUTH_COLORS }],
      "text-color": [{ text: AUTH_COLORS }],
      "border-color": [{ border: AUTH_COLORS }],
    },
  },
});

/** Combina clases resolviendo conflictos de Tailwind (la ultima gana). */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
