import { describe, expect, it } from "vitest";

import { validarLineas, validarPedido } from "./pedido-publico";

/**
 * Lo que las rutas de la tienda publica dejan pasar al backend (27-oct-2026):
 * la forma del pedido y, si viene, la cotizacion con su llave. Nunca un precio.
 */
const base = {
  items: [{ productId: "v-250", quantity: 2 }],
  customer: { name: "Ana", phone: "300 1" },
  paymentMethod: "WOMPI",
};

describe("validarPedido", () => {
  it("sin cotizacion es el pedido de siempre", () => {
    expect(validarPedido(base)).toEqual({
      items: [{ productId: "v-250", quantity: 2 }],
      customer: { name: "Ana", phone: "300 1", email: undefined, address: undefined, notes: undefined },
      paymentMethod: "WOMPI",
    });
  });

  it("con cotizacion viajan el token y la llave, y nada de precios aunque la pagina los mande", () => {
    const r = validarPedido({
      ...base,
      items: [{ productId: "v-250", quantity: 2, unitPriceCents: 1 }],
      totalCents: 1,
      quoteToken: "tok.firma",
      idempotencyKey: "llave-1234567890abcd",
    });
    expect(r).toMatchObject({ quoteToken: "tok.firma", idempotencyKey: "llave-1234567890abcd" });
    expect(JSON.stringify(r)).not.toContain("unitPriceCents");
    expect(JSON.stringify(r)).not.toContain("totalCents");
  });

  it("token sin llave, llave mal formada o token enorme: no sale", () => {
    expect(validarPedido({ ...base, quoteToken: "tok.firma" })).toBe("Falta la llave del pedido");
    expect(validarPedido({ ...base, quoteToken: "tok", idempotencyKey: "corta" })).toBe("Llave del pedido no valida");
    expect(validarPedido({ ...base, quoteToken: "x".repeat(70_000), idempotencyKey: "llave-1234567890abcd" })).toBe(
      "Cotizacion no valida",
    );
  });
});

describe("validarLineas", () => {
  it("solo id y cantidad entera positiva; mas de 50 lineas no", () => {
    expect(validarLineas([{ productId: " v-1 ", quantity: 1 }, { productId: "", quantity: 1 }, { productId: "v-2", quantity: 0 }])).toEqual(
      [{ productId: "v-1", quantity: 1 }],
    );
    expect(validarLineas([])).toBe("El pedido no tiene productos");
    expect(validarLineas(Array.from({ length: 51 }, (_, i) => ({ productId: `v-${i}`, quantity: 1 })))).toBe(
      "Un pedido lleva hasta 50 lineas",
    );
  });
});
