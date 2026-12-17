import type { Product, ProductAttribute, ProductFacets } from "@/types";

/**
 * Los atributos llegan del editor como JSON en un campo oculto. Se descartan
 * las filas vacias; una fila a medias (nombre sin valor o al reves) es un
 * error que se le dice a quien la escribio, no algo que se pierda.
 */
export function atributosDe(json: string): ProductAttribute[] | "invalido" {
  let crudos: unknown;
  try {
    crudos = JSON.parse(json || "[]");
  } catch {
    return "invalido";
  }
  if (!Array.isArray(crudos)) return "invalido";
  const salida: ProductAttribute[] = [];
  for (const c of crudos) {
    const name = String((c as ProductAttribute)?.name ?? "").trim();
    const value = String((c as ProductAttribute)?.value ?? "").trim();
    if (!name && !value) continue;
    if (!name || !value) return "invalido";
    salida.push({ name, value });
  }
  return salida;
}

/** Nombres de atributo para sugerir: los que ya usa el catalogo primero, luego los comunes. */
export const ATRIBUTOS_COMUNES = [
  "Talla", "Color", "Peso", "Contenido", "Tamaño", "Aroma", "Sabor", "Material", "Presentación", "Modelo", "Capacidad",
];

const es = (a: string, b: string) => a.localeCompare(b, "es");

/**
 * Lo que el formulario sugiere, a partir de las facetas del backend
 * (GET /products/facets): asi Agregar y Editar no piden el catalogo entero solo
 * para saber que marcas y atributos existen.
 */
export function sugerenciasDeFacetas(f: Pick<ProductFacets, "brands" | "attributes">) {
  const usados = [...f.attributes].sort((a, b) => b.uses - a.uses).map((a) => a.name);
  const resto = ATRIBUTOS_COMUNES.filter((n) => !usados.some((u) => u.toLowerCase() === n.toLowerCase()));
  return {
    marcas: [...f.brands].sort(es),
    nombres: [...usados, ...resto],
    valores: Object.fromEntries(f.attributes.map((a) => [a.name, [...a.values].sort(es)])),
  };
}

/** Las mismas facetas, calculadas de una lista ya cargada (demos y pruebas). */
export function facetasDe(productos: Pick<Product, "brand" | "attributes" | "category">[]): ProductFacets {
  const marcas = new Set<string>();
  const atributos = new Map<string, { values: Set<string>; uses: number }>();
  for (const p of productos) {
    if (p.brand) marcas.add(p.brand);
    for (const a of p.attributes ?? []) {
      const actual = atributos.get(a.name) ?? { values: new Set<string>(), uses: 0 };
      actual.values.add(a.value);
      actual.uses += 1;
      atributos.set(a.name, actual);
    }
  }
  return {
    categories: categoriasDelCatalogo(productos),
    brands: [...marcas].sort(es),
    attributes: [...atributos.entries()]
      .sort((a, b) => es(a[0], b[0]))
      .map(([name, a]) => ({ name, values: [...a.values].sort(es), uses: a.uses })),
  };
}

export function sugerenciasDeFicha(productos: Pick<Product, "brand" | "attributes" | "category">[]) {
  return sugerenciasDeFacetas(facetasDe(productos));
}

/** "Quedan 3", "12 en stock", "Agotado", "Sin control": lo que se lee en la tabla. */
export type EstadoDeStock = "sin-control" | "agotado" | "pocas" | "con-stock";

export const POCAS_UNIDADES = 5;

/** @param umbral desde cuantas unidades hay "pocas" (el del producto o el del negocio, V281) */
export function estadoDeStock(stock: number | null, umbral: number = POCAS_UNIDADES): EstadoDeStock {
  if (stock == null) return "sin-control";
  if (stock <= 0) return "agotado";
  if (stock <= umbral) return "pocas";
  return "con-stock";
}

export function textoDeStock(
  stock: number | null,
  unidadCorta: string,
  unidad: string,
  umbral: number = POCAS_UNIDADES,
): string {
  const estado = estadoDeStock(stock, umbral);
  if (estado === "sin-control") return "Sin control de stock";
  if (estado === "agotado") return "Agotado";
  const cuanto = unidad === "UNIDAD" ? `${stock}` : `${stock} ${unidadCorta}`;
  return estado === "pocas" ? `Quedan ${cuanto}` : `${cuanto} en stock`;
}

/*
  El filtro y el orden de la tabla de Productos ya no viven aqui: se hacen en la
  consulta del backend (CatalogoDelPanel), que pagina. Sus casos de prueba se
  mudaron a CatalogoDelPanelCockroachTest con los mismos productos y resultados.
*/

/** Las categorias que ya usa el catalogo, para sugerirlas y para filtrar. */
export function categoriasDelCatalogo(productos: Pick<Product, "category">[]): string[] {
  const vistas = new Map<string, string>();
  for (const p of productos) {
    const c = p.category?.trim();
    if (c && !vistas.has(c.toLowerCase())) vistas.set(c.toLowerCase(), c);
  }
  return [...vistas.values()].sort((a, b) => a.localeCompare(b, "es"));
}

