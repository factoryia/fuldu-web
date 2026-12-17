/**
 * La seleccion de una tabla paginada (Productos).
 *
 * Se guardan solo los ids. La tabla ya tiene en el navegador el resultado
 * filtrado completo -los filtros corren aqui-, asi que "seleccionar todo" es
 * marcar los ids de ese resultado, sin pedir nada mas al servidor ni importar
 * en que pagina se esta. Antes el checkbox del encabezado no hacia nada: con
 * 143 paginas habia que recorrerlas a mano (ClickUp de Adriana, oct 2026).
 */

export type EstadoDelEncabezado = "ninguno" | "algunos" | "todos";

/** Como se ve el checkbox del encabezado frente al resultado actual. */
export function estadoDelEncabezado(seleccion: ReadonlySet<string>, visibles: readonly string[]): EstadoDelEncabezado {
  if (visibles.length === 0) return "ninguno";
  let marcados = 0;
  for (const id of visibles) if (seleccion.has(id)) marcados++;
  if (marcados === 0) return "ninguno";
  return marcados === visibles.length ? "todos" : "algunos";
}

/**
 * El clic en el encabezado: si ya estaban todos, los quita; si no, marca todos
 * los del resultado (los de todas las paginas, no solo la que se ve).
 */
export function alternarTodos(seleccion: ReadonlySet<string>, visibles: readonly string[]): Set<string> {
  const nueva = new Set(seleccion);
  if (estadoDelEncabezado(seleccion, visibles) === "todos") {
    for (const id of visibles) nueva.delete(id);
  } else {
    for (const id of visibles) nueva.add(id);
  }
  return nueva;
}

export function alternarUno(seleccion: ReadonlySet<string>, id: string): Set<string> {
  const nueva = new Set(seleccion);
  if (nueva.has(id)) nueva.delete(id);
  else nueva.add(id);
  return nueva;
}

/**
 * Lo seleccionado que sigue en el resultado.
 *
 * Al cambiar un filtro o la busqueda, lo que quedo fuera deja de estar
 * seleccionado: una accion en lote nunca toca productos que no se ven con los
 * filtros puestos. Si no cambio nada devuelve el mismo Set (sin re-render).
 */
export function podar(seleccion: ReadonlySet<string>, visibles: readonly string[]): ReadonlySet<string> {
  if (seleccion.size === 0) return seleccion;
  const quedan = new Set(visibles);
  let cambia = false;
  for (const id of seleccion) {
    if (!quedan.has(id)) {
      cambia = true;
      break;
    }
  }
  if (!cambia) return seleccion;
  return new Set([...seleccion].filter((id) => quedan.has(id)));
}

/** En tandas del tamano que acepta el backend. */
export function enTandas<T>(items: readonly T[], tamano: number): T[][] {
  const tandas: T[][] = [];
  for (let i = 0; i < items.length; i += tamano) tandas.push(items.slice(i, i + tamano));
  return tandas;
}
