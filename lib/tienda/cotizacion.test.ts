import { describe, expect, it, vi } from "vitest";

import { cotizarCarrito, pedirCotizado, type Cotizacion } from "./cotizacion";
import type { ItemCarrito } from "./carrito";

/**
 * Pagar con cotizacion desde la tienda publica (27-oct-2026): el navegador
 * pide el precio al servidor y crea el pedido con su token; nunca manda
 * precios ni calcula descuentos.
 */
const carrito: ItemCarrito[] = [
  { id: "v-250", titulo: "Aceite x 250 ml", precioCents: 1_200_000, cantidad: 2, imageUrl: null },
  { id: "v-500", titulo: "Aceite x 500 ml", precioCents: 1_600_000, cantidad: 1, imageUrl: null },
];

function cotizacion(extra: Partial<Cotizacion> = {}): Cotizacion {
  return {
    lines: [
      {
        productId: "v-250", title: "Aceite x 250 ml", quantity: 2, listUnitPriceCents: 1_200_000,
        unitPriceCents: 960_000, lineDiscountCents: 480_000, lineCents: 1_920_000, priceSource: "PROMOCION",
        promotion: { name: "Semana", conditionsSummary: "20 %", minQuantity: null, unitPriceCents: 960_000, applied: true },
        issue: null,
      },
      {
        productId: "v-500", title: "Aceite x 500 ml", quantity: 1, listUnitPriceCents: 1_600_000,
        unitPriceCents: 1_600_000, lineDiscountCents: 0, lineCents: 1_600_000, priceSource: "LISTA",
        promotion: null, issue: null,
      },
    ],
    subtotalCents: 4_000_000,
    discountCents: 480_000,
    totalCents: 3_520_000,
    currency: "COP",
    orderable: true,
    quotedAt: "2026-10-27T15:00:00Z",
    quoteToken: "tok-1.firma",
    expiresAt: "2026-10-27T15:15:00Z",
    ...extra,
  };
}

function respuesta(status: number, cuerpo: unknown) {
  return Promise.resolve(new Response(JSON.stringify(cuerpo), { status }));
}

const pedido = {
  items: [{ productId: "v-250", quantity: 2 }, { productId: "v-500", quantity: 1 }],
  customer: { name: "Ana", phone: "300 1" },
  paymentMethod: "WOMPI" as const,
};

describe("cotizarCarrito", () => {
  it("manda solo ids y cantidades de cada variante y devuelve lo que cotiza el servidor", async () => {
    const pedir = vi.fn(() => respuesta(200, cotizacion()));

    const r = await cotizarCarrito("mi-tienda", carrito, pedir as unknown as typeof fetch);

    expect(r).toEqual({ ok: true, cotizacion: cotizacion() });
    const [url, init] = pedir.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("/api/tienda/mi-tienda/pedidos/cotizacion");
    expect(JSON.parse(String(init.body))).toEqual({
      items: [{ productId: "v-250", quantity: 2 }, { productId: "v-500", quantity: 1 }],
    });
  });

  it("si el servidor no cotiza, el mensaje del servidor", async () => {
    const pedir = vi.fn(() => respuesta(429, { message: "Demasiadas cotizaciones" }));
    expect(await cotizarCarrito("t", carrito, pedir as unknown as typeof fetch)).toEqual({
      ok: false,
      mensaje: "Demasiadas cotizaciones",
    });
  });
});

describe("pedirCotizado", () => {
  it("crea el pedido con el token y la llave; sin precios en la peticion", async () => {
    const pedir = vi.fn(() => respuesta(201, { id: "o1", totalCents: 3_520_000, checkoutUrl: "https://pago/1" }));

    const r = await pedirCotizado("mi-tienda", pedido, cotizacion(), "llave-1234567890abcd", pedir as unknown as typeof fetch);

    expect(r).toMatchObject({ tipo: "creado", pedido: { totalCents: 3_520_000 } });
    const cuerpo = JSON.parse(String((pedir.mock.calls[0] as unknown as [string, RequestInit])[1].body));
    expect(cuerpo).toMatchObject({ quoteToken: "tok-1.firma", idempotencyKey: "llave-1234567890abcd" });
    expect(JSON.stringify(cuerpo)).not.toMatch(/PriceCents|totalCents/);
  });

  it("409 TOTAL_CAMBIO: devuelve la cotizacion nueva para volver a confirmar", async () => {
    const nueva = cotizacion({ totalCents: 3_700_000, quoteToken: "tok-2.firma" });
    const pedir = vi.fn(() =>
      respuesta(409, { error: "TOTAL_CAMBIO", message: "cambio", reason: "PRECIO_O_PROMOCION", quote: nueva }),
    );

    const r = await pedirCotizado("t", pedido, cotizacion(), "llave-1234567890abcd", pedir as unknown as typeof fetch);

    expect(r).toMatchObject({ tipo: "cambio", cotizacion: { totalCents: 3_700_000, quoteToken: "tok-2.firma" } });
  });

  it("400 COTIZACION_INVALIDA pide recotizar; otro error no", async () => {
    const invalida = vi.fn(() => respuesta(400, { error: "COTIZACION_INVALIDA", message: "token alterado" }));
    expect(await pedirCotizado("t", pedido, cotizacion(), "llave-1234567890abcd", invalida as unknown as typeof fetch))
      .toEqual({ tipo: "error", mensaje: "token alterado", recotizar: true });

    const reusada = vi.fn(() => respuesta(422, { error: "IDEMPOTENCY_KEY_REUSED", message: "llave usada" }));
    expect(await pedirCotizado("t", pedido, cotizacion(), "llave-1234567890abcd", reusada as unknown as typeof fetch))
      .toEqual({ tipo: "error", mensaje: "llave usada", recotizar: false });
  });

  it("un carrito que no se puede pedir no sale: dice por que", async () => {
    const pedir = vi.fn();
    const agotado = cotizacion({
      orderable: false,
      quoteToken: null,
      lines: [{ ...cotizacion().lines[0]!, issue: { code: "AGOTADO", message: "\"Aceite x 250 ml\" esta agotado.", available: 0 } }],
    });

    const r = await pedirCotizado("t", pedido, agotado, "llave-1234567890abcd", pedir as unknown as typeof fetch);

    expect(r).toEqual({ tipo: "error", mensaje: "\"Aceite x 250 ml\" esta agotado.", recotizar: false });
    expect(pedir).not.toHaveBeenCalled();
  });
});
