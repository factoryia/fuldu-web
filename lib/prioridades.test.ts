import { describe, expect, it } from "vitest";

import { describir, etiquetaDeAccion } from "@/lib/audit";
import type { AuditEvent, CatalogPriorityBrand, Product } from "@/types";

import { estadoDeVenta, etiquetaDePrioridad, marcaDelProducto, normal, ordenarMarcas } from "./prioridades";

function producto(extra: Partial<Product> = {}): Product {
  return {
    id: "p1",
    sku: "SKU-1",
    title: "Labial Rojo",
    description: null,
    priceCents: 2_000_000,
    salePriceCents: null,
    currency: "COP",
    available: true,
    published: true,
    category: "Maquillaje",
    imageUrl: null,
    stockQuantity: null,
    updatedAt: "2026-10-20T15:00:00Z",
    brand: "Kaba",
    unit: "UNIDAD",
    unitShort: "und",
    attributes: [],
    ...extra,
  };
}

function marca(key: string, label: string, prioritized: boolean, spellings = [label]): CatalogPriorityBrand {
  return { key, label, spellings, products: spellings.length, sellable: spellings.length, prioritized };
}

function evento(action: string, summary: string): AuditEvent {
  return {
    id: "e1",
    action,
    module: "CATALOGO",
    actorType: "USUARIO",
    actorUserId: "u1",
    actorName: "Adriana",
    actorEmail: "adriana@tienda.com",
    actorRef: null,
    entityType: "PRODUCT",
    entityId: "p1",
    summary,
    ip: "190.0.0.1",
    userAgent: null,
    occurredAt: "2026-10-20T15:00:00Z",
  };
}

describe("prioridades: como se dice cada cosa", () => {
  it("el estado de venta: el primero que aplique, y 'A la venta' solo si el agente lo ofrece como disponible", () => {
    expect(estadoDeVenta(producto({ published: false, priceCents: 0 }))).toBe("Oculto");
    expect(estadoDeVenta(producto({ priceCents: 0 }))).toBe("Sin precio");
    expect(estadoDeVenta(producto({ available: false }))).toBe("Agotado");
    expect(estadoDeVenta(producto({ stockQuantity: 0 }))).toBe("Agotado");
    expect(estadoDeVenta(producto({ stockQuantity: 4 }))).toBe("A la venta");
    expect(estadoDeVenta(producto({ stockQuantity: null }))).toBe("A la venta");
  });

  it("la prioridad sale tal cual del backend, con su origen", () => {
    expect(etiquetaDePrioridad(undefined)).toBe("Estandar");
    expect(
      etiquetaDePrioridad({ productId: "p1", rule: "PRIORITARIO", effective: "PRIORITARIO", origin: "PRODUCTO", withoutEffect: false }),
    ).toBe("Prioritario · por el producto");
    expect(
      etiquetaDePrioridad({ productId: "p1", rule: null, effective: "PRIORITARIO", origin: "MARCA", withoutEffect: false }),
    ).toBe("Prioritario · por su marca");
    expect(
      etiquetaDePrioridad({ productId: "p1", rule: "ESTANDAR", effective: "ESTANDAR", origin: "PRODUCTO", withoutEffect: true }),
    ).toBe("Estandar · excepcion");
  });

  it("la marca de un producto se encuentra por su escritura exacta en el catalogo", () => {
    const marcas = [marca("kaba", "Kaba", true, ["KABA", "Kaba"]), marca("beta", "Beta", false)];
    expect(marcaDelProducto(producto({ brand: "KABA" }), marcas)?.key).toBe("kaba");
    expect(marcaDelProducto(producto({ brand: " Beta " }), marcas)?.key).toBe("beta");
    expect(marcaDelProducto(producto({ brand: null }), marcas)).toBeUndefined();
    expect(marcaDelProducto(producto({ brand: "Otra" }), marcas)).toBeUndefined();
  });

  it("las prioritarias primero y despues por nombre, sin distinguir mayusculas", () => {
    const orden = ordenarMarcas([marca("z", "zeta", false), marca("a", "Alfa", false), marca("k", "Kaba", true)]);
    expect(orden.map((m) => m.label)).toEqual(["Kaba", "Alfa", "zeta"]);
  });

  it("buscar no distingue tildes ni mayusculas", () => {
    // "L'OREAL" con E con tilde, escrita por codigo: el repo no lleva tildes ni en las pruebas.
    expect(normal(` L'OR${String.fromCharCode(0xc9)}AL `)).toBe("l'oreal");
    expect(normal(null)).toBe("");
  });
});

describe("prioridades en el registro", () => {
  it("las dos acciones tienen nombre propio, no el del enum", () => {
    expect(etiquetaDeAccion("BRAND_PRIORITY_CHANGED")).toBe("Prioridad de marca");
    expect(etiquetaDeAccion("PRODUCT_PRIORITY_CHANGED")).toBe("Prioridad de producto");
  });

  it("la frase dice que marca o que producto, y de que a que", () => {
    expect(describir(evento("BRAND_PRIORITY_CHANGED", "marca Kaba Makeup: estandar -> prioritaria"))).toBe(
      "Adriana cambio la prioridad de la marca Kaba Makeup de estandar a prioritaria",
    );
    expect(describir(evento("PRODUCT_PRIORITY_CHANGED", "prioridad de SKU-1 Labial Rojo: sin configurar -> prioritario"))).toBe(
      "Adriana cambio la prioridad de SKU-1 Labial Rojo de sin configurar a prioritario",
    );
  });
});
