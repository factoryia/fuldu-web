import type { FiltroDeCatalogo } from "@/lib/api";

/**
 * Donde esta uno en Tienda > Productos (pagina, tamano y filtros), escrito en
 * la direccion: /admin/productos?pagina=10&q=nevera.
 *
 * Antes vivia solo en la memoria de la tabla, y al editar un producto de la
 * pagina 10 se volvia a la primera (22 dic 2026).
 */
export const RUTA_DE_PRODUCTOS = "/admin/productos";

/** Los tamanos que ofrece la paginacion; el primero es el de siempre. */
const TAMANOS = [6, 12, 24, 48];
export const POR_PAGINA = TAMANOS[0]!;

const FILTROS = [
  "q",
  "publicacion",
  "stock",
  "marca",
  "atributo",
  "categoria",
  "coleccion",
  "orden",
  "tipo",
] as const satisfies readonly (keyof FiltroDeCatalogo)[];

export interface VistaDeProductos {
  filtro: FiltroDeCatalogo;
  /** Desde cero, como el backend. En la direccion va desde uno, como se ve. */
  page: number;
  size: number;
}

export function rutaDeProductos({ filtro, page, size }: VistaDeProductos): string {
  const params = new URLSearchParams();
  for (const clave of FILTROS) {
    const valor = filtro[clave]?.trim();
    if (valor && valor !== "all") params.set(clave, valor);
  }
  if (page > 0) params.set("pagina", String(page + 1));
  if (size !== POR_PAGINA) params.set("porPagina", String(size));
  const consulta = params.toString();
  return consulta ? `${RUTA_DE_PRODUCTOS}?${consulta}` : RUTA_DE_PRODUCTOS;
}

/** Al reves. La direccion la puede escribir cualquiera: lo que no sirve se ignora. */
export function leerVistaDeProductos(params: URLSearchParams): VistaDeProductos {
  const filtro: FiltroDeCatalogo = {};
  for (const clave of FILTROS) {
    const valor = params.get(clave)?.trim();
    if (valor && valor !== "all") filtro[clave] = valor;
  }
  const pagina = params.get("pagina") ?? "";
  const size = Number(params.get("porPagina"));
  return {
    filtro,
    page: /^[1-9]\d{0,5}$/.test(pagina) ? Number(pagina) - 1 : 0,
    size: TAMANOS.includes(size) ? size : POR_PAGINA,
  };
}
