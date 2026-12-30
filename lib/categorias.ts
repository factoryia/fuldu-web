import type { ProductCategoryNode, ProductoConCategoria } from "@/types";

/** La categoria con ese id y su principal (null si es una principal). */
export function buscarCategoria(
  arbol: ProductCategoryNode[],
  id: string,
): { categoria: ProductCategoryNode; principal: ProductCategoryNode | null } | null {
  for (const raiz of arbol) {
    if (raiz.id === id) return { categoria: raiz, principal: null };
    const hija = raiz.children.find((h) => h.id === id);
    if (hija) return { categoria: hija, principal: raiz };
  }
  return null;
}

/** "Neveras > Nevecones": como se nombra en las instrucciones del agente. */
export function rutaDeCategoria(arbol: ProductCategoryNode[], id: string): string | null {
  const r = buscarCategoria(arbol, id);
  if (!r) return null;
  return r.principal ? `${r.principal.name} > ${r.categoria.name}` : r.categoria.name;
}

/** Los ids de las categorias que se llaman asi, primero las subcategorias (como las enlaza el backend). */
export function idsConEseNombre(arbol: ProductCategoryNode[], nombre: string): string[] {
  return [...arbol.flatMap((r) => r.children), ...arbol].filter((c) => c.name === nombre).map((c) => c.id);
}

const sinTildes = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase();

/** Los productos cuyo nombre, codigo, marca o categoria tiene todas las palabras escritas. */
export function filtrarProductos(productos: ProductoConCategoria[], texto: string): ProductoConCategoria[] {
  const palabras = sinTildes(texto).split(/\s+/).filter(Boolean);
  if (palabras.length === 0) return productos;
  return productos.filter((p) => {
    const todo = sinTildes([p.title, p.sku, p.brand, p.category].filter(Boolean).join(" "));
    return palabras.every((w) => todo.includes(w));
  });
}
