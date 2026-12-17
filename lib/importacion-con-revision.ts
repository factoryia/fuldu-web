import { promocionDe, type Cambios } from "@/lib/promocion-editable";
import type {
  AccionDePromocion,
  DecisionDeImportacion,
  EstadoDeFila,
  FilaDeImportacion,
} from "@/types";

/**
 * Las decisiones de la revision del CSV (F6), del lado de la pantalla.
 *
 * Aqui no se calcula ningun precio ni se valida ninguna promocion: el
 * resultado de cada decision lo simula el servidor, y al confirmar lo vuelve
 * a validar todo. Esto solo dice que falta decidir y que se manda.
 */

/** El resultado de simular la resolucion de una fila, atado a lo que se simulo. */
export type Calculo =
  | { para: string; estado: "calculando" }
  | { para: string; estado: "listo"; fila: FilaDeImportacion }
  | { para: string; estado: "error"; error: string; code?: string };

/** Lo que se va decidiendo en una fila que pide decision. */
export interface DecisionLocal {
  /** null: sin decidir. false: rechazar el precio nuevo. */
  aplicar: boolean | null;
  /** Con aplicar: que pasa con la promocion. Si el precio la invalida, SET o REMOVE. */
  promocion: AccionDePromocion | null;
  cambios: Cambios;
  calculo: Calculo | null;
}

/** Lo que se simulo: si cambia, el calculo de antes ya no vale. */
export function claveDe(d: DecisionLocal): string {
  return JSON.stringify({ promocion: d.promocion, c: d.promocion === "SET" ? d.cambios : null });
}

/** Si el precio nuevo invalida la promocion, mantenerla no es una opcion. */
export function pideResolver(fila: FilaDeImportacion): boolean {
  return fila.reason === "PROMOCION_INVALIDADA";
}

/**
 * Si la fila ya esta decidida del todo: rechazada, aplicada con su promocion
 * vigente, o aplicada con una resolucion de la promocion que el servidor ya
 * simulo sin problema tal como esta escrita.
 */
export function decidida(fila: FilaDeImportacion, d: DecisionLocal | undefined): boolean {
  if (!d || d.aplicar === null) return false;
  if (!d.aplicar) return true;
  if (!pideResolver(fila)) return true;
  if (d.promocion !== "SET" && d.promocion !== "REMOVE") return false;
  return d.calculo?.estado === "listo" && d.calculo.para === claveDe(d) && d.calculo.fila.status === "ACTUALIZADA";
}

/**
 * La decision de una fila como la espera el servidor, con el producto y la
 * huella que se revisaron. En SET, la version de las condiciones que se
 * simulo: si cambiaran entre medias, el servidor no acepta otras.
 */
export function decisionDe(
  fila: FilaDeImportacion,
  d: DecisionLocal,
  { paraSimular }: { paraSimular: boolean },
): DecisionDeImportacion | null {
  if (!fila.productId || !fila.fingerprint || d.aplicar === null) return null;
  const base = { row: fila.row, productId: fila.productId, fingerprint: fila.fingerprint, apply: d.aplicar };
  if (!d.aplicar) return { ...base, promotionAction: "KEEP" };
  const accion: AccionDePromocion = pideResolver(fila) ? (d.promocion ?? "KEEP") : "KEEP";
  if (accion !== "SET") return { ...base, promotionAction: accion };
  const promo = fila.current?.promotion;
  if (!promo) return null;
  const version =
    !paraSimular && d.calculo?.estado === "listo" ? (d.calculo.fila.proposed?.promotion?.conditionsVersion ?? null) : null;
  const leida = promocionDe(promo, d.cambios, version);
  return typeof leida === "string" ? null : { ...base, promotionAction: "SET", promotion: leida };
}

/** Las de decision de una revision, en el orden del archivo. */
export function filasParaDecidir(filas: FilaDeImportacion[]): FilaDeImportacion[] {
  return filas.filter((f) => f.kind === "DECISION" && f.status === "REQUIERE_DECISION");
}

export const ESTADO_DE_FILA: Record<EstadoDeFila, string> = {
  CREADA: "Creado",
  ACTUALIZADA: "Actualizado",
  RECHAZADA_POR_USUARIO: "Precio rechazado",
  REQUIERE_DECISION: "Falta tu decision",
  REVISAR: "Cambio desde la revision",
  CONFLICTO: "Choca con la promocion",
  ERROR: "No entro",
};

/** Una llave por confirmacion: la misma para reintentar lo mismo, otra si cambio algo. */
export function llaveNueva(): string {
  return crypto.randomUUID();
}
