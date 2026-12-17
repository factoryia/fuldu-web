import type {
  CustomerType,
  CustomerTypeAssignment,
  CustomerTypeSuggestion,
  EstadoDeSugerencia,
  ModoDeClasificacion,
} from "@/types";

/**
 * Lo que la pantalla de Tipos de clientes dice de los criterios, los modos y el
 * historial (V275). Los topes los exige el servidor; aqui solo se avisa antes.
 */

/** El modo de un tipo; ausente (servidor viejo) es OFF, como era todo antes. */
export function modoDe(t: Pick<CustomerType, "mode">): ModoDeClasificacion {
  return t.mode === "SUGGEST" ? "SUGGEST" : "OFF";
}

export const MODOS: {
  valor: ModoDeClasificacion | "AUTO";
  nombre: string;
  explicacion: string;
  disponible: boolean;
}[] = [
  {
    valor: "OFF",
    nombre: "Manual",
    explicacion: "Solo tu equipo asigna este tipo, desde la ficha del cliente o importando un Excel.",
    disponible: true,
  },
  {
    valor: "SUGGEST",
    nombre: "Sugerencia",
    explicacion:
      "La IA puede proponer este tipo cuando una conversacion de WhatsApp lo sostenga, y una persona de tu equipo aprueba o rechaza cada sugerencia. Proponer no cambia el tipo de nadie.",
    disponible: true,
  },
  {
    valor: "AUTO",
    nombre: "Automatico",
    explicacion:
      "No disponible: asignar un tipo sin que una persona lo apruebe necesita controles que todavia no existen.",
    disponible: false,
  },
];

/** Lo que se ve en la lista: el modo, y en Sugerencia que una persona aprueba. */
export function etiquetaDelModo(modo: ModoDeClasificacion): string {
  return modo === "SUGGEST" ? "Sugerencia (con aprobacion)" : "Manual";
}

export const AYUDA_DEL_CRITERIO =
  "Describe las caracteristicas o condiciones comerciales que permiten identificar este tipo de cliente. No utilices unicamente montos de compra o cantidades.";

/**
 * Si el criterio parece decidir por dinero o por volumen. Es solo un aviso: el
 * tipo de cliente no se determina por lo que gasta, por el valor del pedido ni
 * por cuantas unidades compra (una compra grande puede seguir siendo al detal).
 */
export function hablaDeMontos(criterio: string): boolean {
  return /\$\s?\d|\b\d[\d.,]*\s*(mil|millones?|pesos|cop|usd)\b|\bmont(o|os)\b|\bvalor del pedido\b|\b(m[aá]s|menos) de \d+\s*(unidades|productos|art[ií]culos)\b|\bcantidad(es)? de (unidades|productos)\b|\bgast(a|o|e|ado)\b/i.test(
    criterio,
  );
}

/** Por que via, en palabras de la pantalla. */
export function viaDe(a: Pick<CustomerTypeAssignment, "origin" | "status">): string {
  switch (a.origin) {
    case "MANUAL":
      return "Asignacion manual";
    case "IMPORT":
      return "Importacion de Excel";
    case "RULE":
      return "Regla";
    case "AI":
      switch (a.status) {
        case "PROPOSED":
          return "Sugerencia de la IA (pendiente)";
        case "APPLIED":
          return "Sugerencia de la IA aprobada";
        case "REJECTED":
          return "Sugerencia de la IA rechazada";
        case "WITHDRAWN":
          return "Sugerencia de la IA retirada";
      }
  }
}

/** "Sin tipo -> Mayorista", con los nombres de ese momento. */
export function cambioDe(a: Pick<CustomerTypeAssignment, "from" | "to">): string {
  return `${a.from?.name ?? "Sin tipo"} → ${a.to?.name ?? "Sin tipo"}`;
}

/** 18/11/2026, en la zona de Colombia. */
export function fechaDe(iso: string, zona = "America/Bogota"): string {
  return new Intl.DateTimeFormat("es-CO", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: zona,
  }).format(new Date(iso));
}

export const ESTADOS_DE_SUGERENCIA: { valor: EstadoDeSugerencia | "ALL"; nombre: string }[] = [
  { valor: "PROPOSED", nombre: "Pendientes" },
  { valor: "APPLIED", nombre: "Aprobadas" },
  { valor: "REJECTED", nombre: "Rechazadas" },
  { valor: "WITHDRAWN", nombre: "Retiradas" },
  { valor: "ALL", nombre: "Todas" },
];

/** El estado como se lee en la pantalla: una pendiente que ya no vale es "Obsoleta". */
export function estadoDeSugerencia(s: Pick<CustomerTypeSuggestion, "status" | "obsolete">): string {
  if (s.status === "PROPOSED") return s.obsolete ? "Obsoleta" : "Pendiente";
  if (s.status === "APPLIED") return "Aprobada";
  if (s.status === "REJECTED") return "Rechazada";
  return "Retirada";
}

/** A quien se refiere: el cliente registrado, o el contacto con el nombre con que escribe. */
export function contactoDeSugerencia(
  s: Pick<CustomerTypeSuggestion, "customerName" | "contactName" | "contactPhone">,
): string {
  if (s.customerName) return s.customerName;
  if (s.contactName) return s.contactName;
  return s.contactPhone ? `+${s.contactPhone}` : "Contacto de WhatsApp";
}
