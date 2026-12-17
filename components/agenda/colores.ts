/**
 * Paleta fija de la agenda. Las claves coinciden con el backend
 * (`AppointmentColor.PALETA`): un hex libre haria que cada quien inventara
 * un tono y la pantalla no sabria como pintarlo.
 */
export const COLORES_CITA = [
  {
    clave: "azul",
    label: "Azul",
    clase: "bg-sky-500/20 border-sky-500/40 text-foreground",
    borde: "border-l-sky-500",
    swatch: "bg-sky-500",
  },
  {
    clave: "verde",
    label: "Verde",
    clase: "bg-emerald-500/20 border-emerald-500/40 text-foreground",
    borde: "border-l-emerald-500",
    swatch: "bg-emerald-500",
  },
  {
    clave: "ambar",
    label: "Ambar",
    clase: "bg-amber-500/20 border-amber-500/40 text-foreground",
    borde: "border-l-amber-500",
    swatch: "bg-amber-500",
  },
  {
    clave: "rojo",
    label: "Rojo",
    clase: "bg-rose-500/20 border-rose-500/40 text-foreground",
    borde: "border-l-rose-500",
    swatch: "bg-rose-500",
  },
  {
    clave: "violeta",
    label: "Violeta",
    clase: "bg-violet-500/20 border-violet-500/40 text-foreground",
    borde: "border-l-violet-500",
    swatch: "bg-violet-500",
  },
  {
    clave: "rosa",
    label: "Rosa",
    clase: "bg-pink-500/20 border-pink-500/40 text-foreground",
    borde: "border-l-pink-500",
    swatch: "bg-pink-500",
  },
  {
    clave: "cian",
    label: "Cian",
    clase: "bg-cyan-500/20 border-cyan-500/40 text-foreground",
    borde: "border-l-cyan-500",
    swatch: "bg-cyan-500",
  },
  {
    clave: "gris",
    label: "Gris",
    clase: "bg-slate-500/20 border-slate-500/40 text-foreground",
    borde: "border-l-slate-500",
    swatch: "bg-slate-500",
  },
] as const;

export type ClaveColorCita = (typeof COLORES_CITA)[number]["clave"];

function dePaleta(color: string | null | undefined) {
  if (!color) return null;
  return COLORES_CITA.find((c) => c.clave === color) ?? null;
}

export function claseColorCita(color: string | null | undefined): string | null {
  return dePaleta(color)?.clase ?? null;
}

export function claseBordeCita(color: string | null | undefined): string | null {
  return dePaleta(color)?.borde ?? null;
}

/** Punto de color para el swatch del formulario. */
export function claseSwatch(color: string): string {
  return dePaleta(color)?.swatch ?? "bg-muted";
}
