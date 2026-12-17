import type { StorefrontProduct } from "@/types";

export interface ItemCarrito {
  /**
   * El id del producto en mezzi. Hace falta para pagar en linea: el pedido
   * viaja por id y el servidor recalcula el precio. Null en carritos guardados
   * antes de que existiera: esos solo se pueden pedir por WhatsApp.
   */
  id?: string | null;
  titulo: string;
  precioCents: number;
  cantidad: number;
  imageUrl: string | null;
}

export function claveCarrito(slug: string) {
  return `omnichannel:carrito:${slug}`;
}

/**
 * El precio de una unidad de ESTA variante, como lo cobra el pedido. Lo calcula
 * el servidor (effectivePriceCents); la oferta o la lista solo cuando la
 * respuesta es anterior y no lo trae. Asi la tarjeta, el carrito y el mensaje de
 * WhatsApp dicen el mismo precio que despues se cobra.
 */
export function precioDeLaTienda(p: StorefrontProduct): number {
  return p.effectivePriceCents ?? p.salePriceCents ?? p.priceCents;
}

export function productoAItem(p: StorefrontProduct, cantidad = 1): ItemCarrito {
  return {
    id: p.id ?? null,
    titulo: p.title,
    precioCents: precioDeLaTienda(p),
    cantidad,
    imageUrl: p.imageUrl,
  };
}

export function totalCarrito(items: ItemCarrito[]) {
  return items.reduce((s, i) => s + i.precioCents * i.cantidad, 0);
}

/** Un item guardado con la version anterior: sin id. Se conserva tal cual, con id null. */
function normalizar(crudo: unknown): ItemCarrito | null {
  if (!crudo || typeof crudo !== "object") return null;
  const c = crudo as Partial<ItemCarrito>;
  if (typeof c.titulo !== "string" || typeof c.precioCents !== "number") return null;
  return {
    id: typeof c.id === "string" && c.id !== "" ? c.id : null,
    titulo: c.titulo,
    precioCents: c.precioCents,
    cantidad: typeof c.cantidad === "number" && c.cantidad > 0 ? c.cantidad : 1,
    imageUrl: typeof c.imageUrl === "string" ? c.imageUrl : null,
  };
}

export function leerCarrito(slug: string): ItemCarrito[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(claveCarrito(slug));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.map(normalizar).filter((i): i is ItemCarrito => i !== null);
  } catch {
    return [];
  }
}

export function guardarCarrito(slug: string, items: ItemCarrito[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(claveCarrito(slug), JSON.stringify(items));
}

/**
 * Si el carrito se puede pagar en linea: todos los items tienen id.
 *
 * Un carrito viejo (sin ids) no se puede mandar al servidor como pedido; se
 * sigue pudiendo pedir por WhatsApp, que es lo que siempre hizo.
 */
export function itemsPagables(items: ItemCarrito[]): boolean {
  return items.length > 0 && items.every((i) => typeof i.id === "string" && i.id !== "");
}

/** Las lineas del pedido como las pide el servidor: solo id y cantidad. El precio lo pone el. */
export function lineasDePedido(items: ItemCarrito[]): { productId: string; quantity: number }[] {
  return items
    .filter((i): i is ItemCarrito & { id: string } => typeof i.id === "string" && i.id !== "")
    .map((i) => ({ productId: i.id, quantity: i.cantidad }));
}
