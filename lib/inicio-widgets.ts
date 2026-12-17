import { hasModule, type ProductModule } from "@/lib/modulos";

/**
 * Bloques del tablero de Inicio.
 *
 * Cada negocio ve los que le aplican: Agenda, PQRS y vacantes solo si el
 * modulo esta encendido. El orden se guarda en el navegador, por negocio:
 * arrastrar un bloque no le cambia el tablero al de al lado.
 */
export type WidgetId =
  | "atencion"
  | "semana"
  | "chats"
  | "conocimiento"
  | "complementos"
  | "agentes"
  | "citas"
  | "pqrs"
  | "vacantes";

export interface WidgetDef {
  id: WidgetId;
  label: string;
  /** 2 = fila entera en escritorio. */
  span: 1 | 2;
  module?: ProductModule;
}

export const CATALOGO: WidgetDef[] = [
  { id: "atencion", label: "Atencion", span: 2 },
  { id: "semana", label: "Esta semana", span: 1 },
  { id: "chats", label: "Chats", span: 1 },
  { id: "conocimiento", label: "Conocimiento", span: 1 },
  { id: "complementos", label: "Complementos", span: 1 },
  { id: "agentes", label: "Agentes", span: 1 },
  { id: "citas", label: "Agenda", span: 1, module: "AGENDA" },
  { id: "pqrs", label: "PQRS", span: 1, module: "PQRS" },
  { id: "vacantes", label: "Trabaja con nosotros", span: 1, module: "VACANCIES" },
];

export function widgetsDisponibles(modules: readonly ProductModule[] | null | undefined): WidgetDef[] {
  return CATALOGO.filter((w) => !w.module || hasModule(modules, w.module));
}

export function claveTablero(businessId: string) {
  return `inicio-tablero:${businessId}`;
}

export function ordenPorDefecto(disponibles: WidgetDef[]): WidgetId[] {
  return disponibles.map((w) => w.id);
}

export function leerOrden(businessId: string, disponibles: WidgetDef[]): WidgetId[] {
  const idsOk = new Set(disponibles.map((w) => w.id));
  const fallback = ordenPorDefecto(disponibles);
  try {
    const crudo = localStorage.getItem(claveTablero(businessId));
    if (!crudo) return fallback;
    const guardado = JSON.parse(crudo) as unknown;
    if (!Array.isArray(guardado)) return fallback;
    const limpio = guardado.filter((id): id is WidgetId => typeof id === "string" && idsOk.has(id as WidgetId));
    return limpio.length > 0 ? limpio : fallback;
  } catch {
    return fallback;
  }
}

export function guardarOrden(businessId: string, ids: WidgetId[]) {
  localStorage.setItem(claveTablero(businessId), JSON.stringify(ids));
}
