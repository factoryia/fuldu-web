import type { CSSProperties } from "react";

import type { Storefront, StorefrontFont } from "@/types";

export const FAMILIAS_NAV: Record<string, string | undefined> = {
  HEREDA: undefined,
  SISTEMA: "var(--font-sans, ui-sans-serif, system-ui, sans-serif)",
  GROTESCA: "Arial, Helvetica, sans-serif",
  HUMANISTA: "Gill Sans, Optima, 'Segoe UI', sans-serif",
  REDONDEADA: "'Trebuchet MS', 'Segoe UI', ui-rounded, sans-serif",
  SERIF: "Georgia, 'Times New Roman', serif",
  ELEGANTE: "Palatino, 'Palatino Linotype', 'Times New Roman', serif",
  MONO: "ui-monospace, 'SF Mono', Menlo, Consolas, monospace",
};

const TAMANOS_MENU: Record<string, string> = {
  PEQUENO: "text-xs",
  NORMAL: "text-sm",
  GRANDE: "text-base",
};

const TAMANOS_MARCA: Record<string, string> = {
  PEQUENO: "text-sm",
  NORMAL: "text-base",
  GRANDE: "text-lg",
  MUY_GRANDE: "text-xl",
};

const PESOS: Record<string, string> = {
  FINO: "font-light",
  NORMAL: "font-normal",
  MEDIO: "font-medium",
  NEGRITA: "font-semibold",
  EXTRA: "font-bold",
};

const TRACKING: Record<string, string> = {
  ESTRECHO: "tracking-tight",
  NORMAL: "tracking-normal",
  AMPLIO: "tracking-wide",
  MUY_AMPLIO: "tracking-widest",
};

export const TIPO_NAV_DEFECTO = {
  fuente: "HEREDA",
  tamanoMenu: "NORMAL",
  pesoMenu: "MEDIO",
  trackingMenu: "NORMAL",
  cursiva: false,
  mayusculas: false,
  tamanoMarca: "GRANDE",
  pesoMarca: "NEGRITA",
};

export function familiaNav(
  tipografia: Record<string, unknown> | undefined,
  tienda: Storefront,
): string | undefined {
  const clave = String(tipografia?.fuente ?? "HEREDA");
  if (clave === "HEREDA") {
    const tema = tienda.theme.font as StorefrontFont;
    return FAMILIAS_NAV[tema] ?? FAMILIAS_NAV.SISTEMA;
  }
  return FAMILIAS_NAV[clave] ?? FAMILIAS_NAV.SISTEMA;
}

function clasesLetra(
  tamano: string,
  peso: string,
  tracking: string,
  cursiva: boolean,
  mayusculas: boolean,
) {
  return [
    tamano,
    peso,
    tracking,
    cursiva ? "italic" : "",
    mayusculas ? "uppercase" : "",
  ]
    .filter(Boolean)
    .join(" ");
}

export function estilosMarca(
  tipografia: Record<string, unknown> | undefined,
  tienda: Storefront,
): { className: string; style?: CSSProperties } {
  const t = { ...TIPO_NAV_DEFECTO, ...(tipografia ?? {}) };
  return {
    className: `${clasesLetra(
      TAMANOS_MARCA[t.tamanoMarca] ?? TAMANOS_MARCA.GRANDE,
      PESOS[t.pesoMarca] ?? PESOS.NEGRITA,
      TRACKING[String(t.trackingMenu)] ?? TRACKING.NORMAL,
      Boolean(t.cursiva),
      false,
    )} truncate`,
    style: { fontFamily: familiaNav(tipografia, tienda) },
  };
}

export function estilosMenu(
  tipografia: Record<string, unknown> | undefined,
  tienda: Storefront,
): { className: string; style?: CSSProperties } {
  const t = { ...TIPO_NAV_DEFECTO, ...(tipografia ?? {}) };
  return {
    className: clasesLetra(
      TAMANOS_MENU[t.tamanoMenu] ?? TAMANOS_MENU.NORMAL,
      PESOS[t.pesoMenu] ?? PESOS.MEDIO,
      TRACKING[t.trackingMenu] ?? TRACKING.NORMAL,
      Boolean(t.cursiva),
      Boolean(t.mayusculas),
    ),
    style: { fontFamily: familiaNav(tipografia, tienda) },
  };
}

export function clasesEnlace(item: { estilo?: string; clasesExtra?: string }) {
  const base = "inline-flex items-center gap-2 hover:opacity-70";
  const estilo =
    item.estilo === "DESTACADO"
      ? "font-semibold text-[var(--acento)]"
      : item.estilo === "SUTIL"
        ? "text-[var(--suave)]"
        : "";
  const extra = String(item.clasesExtra ?? "").trim();
  return [base, estilo, extra].filter(Boolean).join(" ");
}

export const OPCIONES_FUENTE_NAV = [
  { valor: "HEREDA", texto: "Igual que la tienda" },
  { valor: "SISTEMA", texto: "Sans moderna" },
  { valor: "GROTESCA", texto: "Grotesca" },
  { valor: "HUMANISTA", texto: "Humanista" },
  { valor: "REDONDEADA", texto: "Redondeada" },
  { valor: "SERIF", texto: "Editorial" },
  { valor: "ELEGANTE", texto: "Elegante" },
  { valor: "MONO", texto: "Mono" },
];

export const OPCIONES_PESO_NAV = [
  { valor: "FINO", texto: "Fino" },
  { valor: "NORMAL", texto: "Normal" },
  { valor: "MEDIO", texto: "Medio" },
  { valor: "NEGRITA", texto: "Negrita" },
  { valor: "EXTRA", texto: "Extra" },
];

export const OPCIONES_TRACKING_NAV = [
  { valor: "ESTRECHO", texto: "Estrecho" },
  { valor: "NORMAL", texto: "Normal" },
  { valor: "AMPLIO", texto: "Amplio" },
  { valor: "MUY_AMPLIO", texto: "Muy amplio" },
];
