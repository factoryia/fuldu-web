import type { Tag } from "@/types";

/**
 * Las etiquetas de un chat que impiden archivarlo solo ("No archivar").
 *
 * La misma regla que el servidor: basta una, y lo que cuenta es la propiedad,
 * nunca el nombre. Ausente es que no, que es como archivaba todo un servidor
 * que no conoce el dato.
 *
 * La bandeja la usa para preguntar antes de archivar a mano, pero no es la
 * que decide: si su lista es de antes de que alguien marcara una etiqueta, el
 * servidor rechaza el archivado igual y la pregunta llega por ese lado.
 */
export function etiquetasQueNoSeArchivan(tags: Tag[] | null | undefined): Tag[] {
  return (tags ?? []).filter((t) => t.noArchive === true);
}
