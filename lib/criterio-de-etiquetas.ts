import type { Tag } from "@/types";

/**
 * El criterio con el que la IA pone una etiqueta (V271): sus topes, contados
 * como los cuenta el servidor.
 *
 * Es una COPIA de las reglas del backend (`Tag.LARGO_MAXIMO_DEL_CRITERIO` y
 * `EtiquetasParaLaIa.PRESUPUESTO_DE_CRITERIOS`): sirve para avisar mientras se
 * escribe. Quien decide es el servidor; si estas cifras se desfasan, lo peor
 * que pasa es que el aviso llega al guardar.
 */

/** Caracteres de un criterio. */
export const LARGO_MAXIMO_DEL_CRITERIO = 500;

/**
 * Caracteres de criterio que entran en cada llamada al modelo, sumando todas
 * las etiquetas que pone el agente. Las que no caben (en orden alfabetico) van
 * solo con su nombre.
 */
export const PRESUPUESTO_DE_CRITERIOS = 4000;

/** La del traspaso a una persona: el agente nunca la elige, asi que su criterio no se usa. */
const ETIQUETA_DEL_TRASPASO = "necesita persona";

/**
 * Largo como lo cuenta el servidor: por caracteres (puntos de codigo), asi un
 * emoji es uno y no dos.
 */
export function largoDelCriterio(texto: string): number {
  return Array.from(texto.trim()).length;
}

/** El criterio como se manda: sin espacios de sobra, o null si no dice nada. */
export function criterioParaGuardar(texto: string | null | undefined): string | null {
  const limpio = (texto ?? "").trim();
  return limpio === "" ? null : limpio;
}

/** Si el agente puede leer el criterio de esta etiqueta (se la prestaron y no es la del traspaso). */
export function laIaLeeElCriterio(t: Tag): boolean {
  return t.aiEnabled !== false && t.name.trim().toLowerCase() !== ETIQUETA_DEL_TRASPASO;
}

/**
 * Cuanto suman los criterios que lee el agente. Aproximado: el servidor ademas
 * aparta la etiqueta reservada de una automatizacion y junta los saltos de
 * linea en un espacio.
 */
export function caracteresQueLeeElAgente(tags: Tag[]): number {
  return tags
    .filter(laIaLeeElCriterio)
    .reduce((suma, t) => suma + (t.aiCriteria ? largoDelCriterio(t.aiCriteria) : 0), 0);
}
