import { beforeAll, beforeEach, describe, expect, it } from "vitest";

import {
  claveCarrito,
  guardarCarrito,
  itemsPagables,
  leerCarrito,
  lineasDePedido,
  precioDeLaTienda,
  productoAItem,
  totalCarrito,
  type ItemCarrito,
} from "./carrito";
import type { StorefrontProduct } from "@/types";

const SLUG = "mi-tienda";

function producto(extra: Partial<StorefrontProduct> = {}): StorefrontProduct {
  return {
    id: "p-1",
    title: "Casa Space Luxury",
    description: null,
    priceCents: 5_000_000,
    salePriceCents: null,
    currency: "COP",
    category: null,
    imageUrl: null,
    inStock: true,
    ...extra,
  };
}

/** Este jsdom no trae Web Storage: un almacen en memoria con la misma cara. */
function almacenEnMemoria(): Storage {
  const datos = new Map<string, string>();
  return {
    get length() {
      return datos.size;
    },
    clear: () => datos.clear(),
    getItem: (k) => datos.get(k) ?? null,
    key: (i) => [...datos.keys()][i] ?? null,
    removeItem: (k) => void datos.delete(k),
    setItem: (k, v) => void datos.set(k, String(v)),
  };
}

beforeAll(() => {
  if (typeof globalThis.localStorage?.getItem !== "function") {
    Object.defineProperty(globalThis, "localStorage", { value: almacenEnMemoria(), configurable: true });
  }
});

beforeEach(() => localStorage.clear());

/**
 * El carrito de la tienda publica, ahora con el id del producto.
 *
 * El id es lo que permite pagar en linea: el pedido viaja por id y el
 * servidor pone el precio. Los carritos guardados antes no lo tienen, y no se
 * pueden perder ni romper: se leen igual y se piden por WhatsApp.
 */
describe("el carrito", () => {
  it("guarda el id del producto junto al titulo y el precio de oferta", () => {
    const item = productoAItem(producto({ salePriceCents: 4_500_000 }), 2);

    expect(item).toEqual({
      id: "p-1",
      titulo: "Casa Space Luxury",
      precioCents: 4_500_000,
      cantidad: 2,
      imageUrl: null,
    });
    expect(totalCarrito([item])).toBe(9_000_000);
  });

  it("un producto sin id queda con id null", () => {
    expect(productoAItem(producto({ id: undefined })).id).toBeNull();
  });

  it("lo guardado se vuelve a leer con sus ids", () => {
    const items: ItemCarrito[] = [productoAItem(producto()), productoAItem(producto({ id: "p-2", title: "Vela" }))];
    guardarCarrito(SLUG, items);

    expect(leerCarrito(SLUG)).toEqual(items);
    expect(itemsPagables(leerCarrito(SLUG))).toBe(true);
    expect(lineasDePedido(leerCarrito(SLUG))).toEqual([
      { productId: "p-1", quantity: 1 },
      { productId: "p-2", quantity: 1 },
    ]);
  });

  it("un carrito viejo (sin ids) se lee entero, pero no se puede pagar en linea", () => {
    localStorage.setItem(
      claveCarrito(SLUG),
      JSON.stringify([
        { titulo: "Casa Space Luxury", precioCents: 5_000_000, cantidad: 1, imageUrl: null },
        { titulo: "Vela", precioCents: 1_200_000, cantidad: 3, imageUrl: "https://x/vela.jpg" },
      ]),
    );

    const items = leerCarrito(SLUG);
    expect(items).toHaveLength(2);
    expect(items.map((i) => i.id)).toEqual([null, null]);
    expect(items[1]).toMatchObject({ titulo: "Vela", cantidad: 3, imageUrl: "https://x/vela.jpg" });
    expect(itemsPagables(items)).toBe(false);
    expect(lineasDePedido(items)).toEqual([]);
  });

  it("mezclar un item viejo con uno nuevo tampoco se puede pagar en linea", () => {
    const items: ItemCarrito[] = [
      { titulo: "Vela", precioCents: 1_200_000, cantidad: 1, imageUrl: null },
      productoAItem(producto()),
    ];
    expect(itemsPagables(items)).toBe(false);
    expect(itemsPagables([])).toBe(false);
  });

  it("lo que no parece un item se descarta en vez de romper la tienda", () => {
    localStorage.setItem(
      claveCarrito(SLUG),
      JSON.stringify([null, 42, { titulo: "Sin precio" }, { titulo: "Ok", precioCents: 100, cantidad: 0 }]),
    );

    const items = leerCarrito(SLUG);
    expect(items).toEqual([{ id: null, titulo: "Ok", precioCents: 100, cantidad: 1, imageUrl: null }]);

    localStorage.setItem(claveCarrito(SLUG), "{no es json");
    expect(leerCarrito(SLUG)).toEqual([]);
  });
});

describe("el precio de cada variante lo pone el servidor (27-oct-2026)", () => {
  it("dos presentaciones del mismo grupo: cada una con su precio, el que dice el servidor", () => {
    const de250 = producto({ id: "v-250", priceCents: 1_200_000, effectivePriceCents: 1_200_000, itemGroupId: "aceite" });
    const de500 = producto({
      id: "v-500",
      priceCents: 1_600_000,
      salePriceCents: 1_400_000,
      effectivePriceCents: 1_400_000,
      itemGroupId: "aceite",
    });

    const carrito = [productoAItem(de250, 2), productoAItem(de500)];

    expect(carrito.map((i) => [i.id, i.precioCents])).toEqual([
      ["v-250", 1_200_000],
      ["v-500", 1_400_000],
    ]);
    expect(totalCarrito(carrito)).toBe(2 * 1_200_000 + 1_400_000);
    expect(lineasDePedido(carrito)).toEqual([
      { productId: "v-250", quantity: 2 },
      { productId: "v-500", quantity: 1 },
    ]);
  });

  it("manda effectivePriceCents; sin el (respuesta anterior), la oferta o la lista", () => {
    expect(precioDeLaTienda(producto({ salePriceCents: 4_000_000, effectivePriceCents: 4_500_000 }))).toBe(4_500_000);
    expect(precioDeLaTienda(producto({ salePriceCents: 4_000_000 }))).toBe(4_000_000);
    expect(precioDeLaTienda(producto())).toBe(5_000_000);
  });
});
