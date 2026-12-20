import type { CSSProperties } from "react";

/**
 * Preferencias de apariencia.
 *
 * Color y nombre del panel son del negocio (van al servidor). Tema, fuente y
 * tamano son de este dispositivo: cada persona lee como le resulte comodo.
 */

export const ACENTOS = [
  { id: "violet", hex: "#765cf6", label: "Violeta" },
  { id: "blue", hex: "#2563eb", label: "Azul" },
  { id: "orange", hex: "#ea580c", label: "Naranja" },
  { id: "red", hex: "#dc2626", label: "Rojo" },
  { id: "pink", hex: "#db2777", label: "Rosa" },
  { id: "green", hex: "#15803d", label: "Verde" },
  { id: "yellow", hex: "#ca8a04", label: "Amarillo" },
] as const;

export const DEFAULT_ACCENT = ACENTOS[0].hex;

export type ThemeChoice = "light" | "dark" | "system";
export type UiFont =
  | "geist"
  | "inter"
  | "poppins"
  | "outfit"
  | "jakarta"
  | "dm-sans"
  | "system"
  | "mono";
export type UiFontSize = "sm" | "base" | "lg";

export const FUENTES: ReadonlyArray<{ value: UiFont; label: string }> = [
  { value: "geist", label: "Geist" },
  { value: "inter", label: "Inter" },
  { value: "poppins", label: "Poppins" },
  { value: "outfit", label: "Outfit" },
  { value: "jakarta", label: "Jakarta" },
  { value: "dm-sans", label: "DM Sans" },
  { value: "system", label: "Sistema" },
  { value: "mono", label: "Mono" },
];

export const TAMANOS: ReadonlyArray<{
  value: UiFontSize;
  label: string;
  description: string;
  sample: string;
}> = [
  { value: "sm", label: "Pequeno", description: "Mas contenido en pantalla.", sample: "text-[13px]" },
  { value: "base", label: "Normal", description: "El tamano de siempre.", sample: "text-base" },
  { value: "lg", label: "Grande", description: "Mas facil de leer.", sample: "text-lg" },
];

const FONT_CLASSES = FUENTES.map((f) => `font-${f.value}`);
const SIZE_CLASSES = TAMANOS.map((s) => `text-size-${s.value}`);

export function contrastForeground(hex: string): string {
  const n = hex.replace("#", "");
  const r = parseInt(n.slice(0, 2), 16);
  const g = parseInt(n.slice(2, 4), 16);
  const b = parseInt(n.slice(4, 6), 16);
  const y = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return y > 0.62 ? "#171717" : "#ffffff";
}

/** Variables CSS del acento, para el shell del panel. */
export function brandCssVars(accent: string | null | undefined): CSSProperties | undefined {
  if (!accent) return undefined;
  const hex = accent.toLowerCase();
  const fg = contrastForeground(hex);
  return {
    "--primary": hex,
    "--ring": hex,
    "--primary-foreground": fg,
    // Tailwind v4 resuelve --color-* en :root; forzarlos en el shell evita
    // que bg-primary / ring-primary se queden con el violeta por defecto.
    "--color-primary": hex,
    "--color-ring": hex,
    "--color-primary-foreground": fg,
  } as CSSProperties;
}

/** Aplica el acento al instante en el shell y en :root. */
export function applyAccent(hex: string | null) {
  const targets = [document.documentElement, document.getElementById("app-shell")].filter(
    (el): el is HTMLElement => el != null,
  );

  for (const el of targets) {
    if (!hex) {
      el.style.removeProperty("--primary");
      el.style.removeProperty("--ring");
      el.style.removeProperty("--primary-foreground");
      el.style.removeProperty("--color-primary");
      el.style.removeProperty("--color-ring");
      el.style.removeProperty("--color-primary-foreground");
      continue;
    }
    const color = hex.toLowerCase();
    const fg = contrastForeground(color);
    el.style.setProperty("--primary", color);
    el.style.setProperty("--ring", color);
    el.style.setProperty("--primary-foreground", fg);
    el.style.setProperty("--color-primary", color);
    el.style.setProperty("--color-ring", color);
    el.style.setProperty("--color-primary-foreground", fg);
  }
}

export function applyTheme(choice: ThemeChoice) {
  const root = document.documentElement;
  const systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const dark = choice === "dark" || (choice === "system" && systemDark);
  root.classList.toggle("dark", dark);
  try {
    localStorage.setItem("theme", choice);
  } catch {
    /* modo privado o almacenamiento lleno */
  }
}

export function applyFont(font: UiFont) {
  const root = document.documentElement;
  root.classList.remove(...FONT_CLASSES);
  root.classList.add(`font-${font}`);
  try {
    localStorage.setItem("fuldu-font", font);
  } catch {
    /* sin almacenamiento */
  }
}

export function applyFontSize(size: UiFontSize) {
  const root = document.documentElement;
  root.classList.remove(...SIZE_CLASSES);
  root.classList.add(`text-size-${size}`);
  try {
    localStorage.setItem("ui-font-size", size);
  } catch {
    /* sin almacenamiento */
  }
}

export function readTheme(): ThemeChoice {
  try {
    const t = localStorage.getItem("theme");
    if (t === "light" || t === "dark" || t === "system") return t;
  } catch {
    /* sin almacenamiento */
  }
  return "system";
}

export function readFont(): UiFont {
  try {
    const f = localStorage.getItem("fuldu-font");
    if (FUENTES.some((x) => x.value === f)) return f as UiFont;
  } catch {
    /* sin almacenamiento */
  }
  return "jakarta";
}

export function readFontSize(): UiFontSize {
  try {
    const s = localStorage.getItem("ui-font-size");
    if (s === "sm" || s === "base" || s === "lg") return s;
  } catch {
    /* sin almacenamiento */
  }
  return "base";
}

/** Vuelve tema, fuente y tamano a los valores de fabrica de este dispositivo. */
export function resetChrome() {
  applyTheme("system");
  applyFont("jakarta");
  applyFontSize("base");
}

/** Nombre que se lee junto al logo: el de apariencia, o el legal. */
export function panelName(
  displayName: string | null | undefined,
  legalName: string | null | undefined,
  fallback = "fuldu",
) {
  const chosen = displayName?.trim();
  if (chosen) return chosen;
  const legal = legalName?.trim();
  if (legal) return legal;
  return fallback;
}
