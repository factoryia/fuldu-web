import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { ItemCarrito } from "@/lib/tienda/carrito";
import type { Storefront } from "@/types";

/**
 * Pagar desde el carrito de la tienda publica con cotizacion (27-oct-2026): el
 * total que se ensena y el que se cobra son los de la cotizacion del servidor,
 * y el pedido viaja con su token y una llave, nunca con precios.
 */
const items: ItemCarrito[] = [
  { id: "v-250", titulo: "Aceite x 250 ml", precioCents: 960_000, cantidad: 2, imageUrl: null },
  { id: "v-500", titulo: "Aceite x 500 ml", precioCents: 1_600_000, cantidad: 1, imageUrl: null },
];
const tienda = { slug: "body-shop", name: "Body Shop", whatsapp: null, payments: ["WOMPI"] } as unknown as Storefront;

vi.mock("@/components/tienda/carrito-context", () => ({
  useCarrito: () => ({
    items,
    total: 2 * 960_000 + 1_600_000,
    cantidad: 3,
    abierto: true,
    cerrar: vi.fn(),
    cambiarCantidad: vi.fn(),
    quitar: vi.fn(),
    vaciar: vi.fn(),
    tienda,
  }),
}));

const { CarritoSheet } = await import("./carrito-sheet");

function cotizacion(total: number, token: string, descuento = 480_000) {
  return {
    lines: [
      {
        productId: "v-250", title: "Aceite x 250 ml", quantity: 2, listUnitPriceCents: 1_200_000,
        unitPriceCents: 960_000, lineDiscountCents: descuento, lineCents: 2 * 1_200_000 - descuento,
        priceSource: "PROMOCION",
        promotion: { name: "Semana del cuidado", conditionsSummary: "20 %", minQuantity: null, unitPriceCents: 960_000, applied: true },
        issue: null,
      },
      {
        productId: "v-500", title: "Aceite x 500 ml", quantity: 1, listUnitPriceCents: 1_600_000,
        unitPriceCents: 1_600_000, lineDiscountCents: 0, lineCents: 1_600_000, priceSource: "LISTA",
        promotion: null, issue: null,
      },
    ],
    subtotalCents: 4_000_000,
    discountCents: descuento,
    totalCents: total,
    currency: "COP",
    orderable: true,
    quotedAt: "2026-10-27T15:00:00Z",
    quoteToken: token,
    expiresAt: "2026-10-27T15:15:00Z",
  };
}

const json = (status: number, cuerpo: unknown) => Promise.resolve(new Response(JSON.stringify(cuerpo), { status }));
const pedir = vi.fn();
let destino = "";

beforeEach(() => {
  vi.stubGlobal("fetch", pedir);
  destino = "";
  Object.defineProperty(window, "location", {
    configurable: true,
    value: { set href(v: string) { destino = v; }, get href() { return destino; } },
  });
});

afterEach(() => {
  cleanup();
  pedir.mockReset();
  vi.unstubAllGlobals();
});

function llenarYPagar() {
  fireEvent.change(screen.getByLabelText("Nombre"), { target: { value: "Ana" } });
  fireEvent.change(screen.getByLabelText("Telefono"), { target: { value: "300 1" } });
  fireEvent.change(screen.getByLabelText("Direccion de entrega"), { target: { value: "Cra 1" } });
  fireEvent.submit(screen.getByLabelText("Nombre").closest("form")!);
}

/** El cuerpo JSON de la llamada n a fetch. */
function cuerpo(n: number) {
  return JSON.parse(String((pedir.mock.calls[n] as [string, RequestInit])[1].body));
}

describe("CarritoSheet: pagar con cotizacion", () => {
  it("ensena el total cotizado con su descuento y crea el pedido con el token y la llave, sin precios", async () => {
    pedir.mockImplementationOnce(() => json(200, cotizacion(3_520_000, "tok-1.firma")));
    pedir.mockImplementationOnce(() => json(201, { id: "o1", totalCents: 3_520_000, checkoutUrl: "https://pago/1" }));
    render(<CarritoSheet />);

    fireEvent.click(screen.getByText("Pagar en linea"));

    // formatCop recibe centavos: 3.520.000 centavos son $ 35.200.
    await waitFor(() => expect(screen.getByText(/35\.200/)).toBeTruthy(), { timeout: 5000 });
    expect(pedir.mock.calls[0]![0]).toBe("/api/tienda/body-shop/pedidos/cotizacion");
    expect(cuerpo(0)).toEqual({ items: [{ productId: "v-250", quantity: 2 }, { productId: "v-500", quantity: 1 }] });
    expect(screen.getByText("Semana del cuidado")).toBeTruthy();
    expect(screen.getByText(/-\$\s?4\.800/)).toBeTruthy();

    llenarYPagar();

    await waitFor(() => expect(destino).toBe("https://pago/1"), { timeout: 5000 });
    expect(pedir.mock.calls[1]![0]).toBe("/api/tienda/body-shop/pedidos");
    expect(cuerpo(1)).toMatchObject({ quoteToken: "tok-1.firma", paymentMethod: "WOMPI" });
    expect(cuerpo(1).idempotencyKey).toMatch(/^[A-Za-z0-9_-]{16,64}$/);
    expect(JSON.stringify(cuerpo(1))).not.toMatch(/PriceCents|totalCents/);
  }, 20_000);

  it("si los precios cambiaron (409): ensena la cotizacion nueva y el siguiente intento va con su token y otra llave", async () => {
    pedir.mockImplementationOnce(() => json(200, cotizacion(3_520_000, "tok-1.firma")));
    pedir.mockImplementationOnce(() =>
      json(409, {
        error: "TOTAL_CAMBIO",
        message: "cambio",
        reason: "PRECIO_O_PROMOCION",
        quote: cotizacion(4_000_000, "tok-2.firma", 0),
      }),
    );
    pedir.mockImplementationOnce(() => json(201, { id: "o1", totalCents: 4_000_000, checkoutUrl: "https://pago/2" }));
    render(<CarritoSheet />);

    fireEvent.click(screen.getByText("Pagar en linea"));
    await waitFor(() => expect(screen.getByText(/35\.200/)).toBeTruthy(), { timeout: 5000 });
    llenarYPagar();

    await waitFor(() => expect(screen.getByText(/cambiaron/)).toBeTruthy(), { timeout: 5000 });
    expect(screen.getByText(/40\.000/)).toBeTruthy();
    expect(destino).toBe("");

    fireEvent.submit(screen.getByLabelText("Nombre").closest("form")!);
    await waitFor(() => expect(destino).toBe("https://pago/2"), { timeout: 5000 });
    expect(cuerpo(2).quoteToken).toBe("tok-2.firma");
    expect(cuerpo(2).idempotencyKey).not.toBe(cuerpo(1).idempotencyKey);
  }, 20_000);

  it("429 al cotizar: dice que espere y no vuelve a pedir solo (no gasta el limite en un ciclo)", async () => {
    pedir.mockImplementation(() =>
      json(429, { error: "too_many_quotes", message: "Demasiadas cotizaciones desde tu conexion. Espera un momento." }),
    );
    render(<CarritoSheet />);

    fireEvent.click(screen.getByText("Pagar en linea"));

    // El componente no tiene temporizadores: con el mensaje en pantalla ya no queda nada que vuelva a pedir.
    await waitFor(() => expect(screen.getByText(/Demasiadas cotizaciones/)).toBeTruthy(), { timeout: 5000 });
    expect(pedir).toHaveBeenCalledTimes(1);
    expect((screen.getByText("Ir a pagar").closest("button") as HTMLButtonElement).disabled).toBe(true);
  }, 20_000);

  it("cotizacion invalida al pagar: una sola cotizacion nueva y se detiene", async () => {
    pedir.mockImplementationOnce(() => json(200, cotizacion(3_520_000, "tok-1.firma")));
    pedir.mockImplementationOnce(() => json(400, { error: "COTIZACION_INVALIDA", message: "La cotizacion no es valida." }));
    pedir.mockImplementationOnce(() => json(200, cotizacion(3_520_000, "tok-2.firma")));
    render(<CarritoSheet />);

    fireEvent.click(screen.getByText("Pagar en linea"));
    await waitFor(() => expect(screen.getByText(/35\.200/)).toBeTruthy(), { timeout: 5000 });
    llenarYPagar();

    // El estado final: la cotizacion nueva lista para pagar, con el aviso del error.
    await waitFor(() => expect((screen.getByText("Ir a pagar").closest("button") as HTMLButtonElement).disabled)
      .toBe(false), { timeout: 5000 });
    expect(screen.getByText("La cotizacion no es valida.")).toBeTruthy();
    expect(pedir).toHaveBeenCalledTimes(3);
    expect(pedir.mock.calls[2]![0]).toBe("/api/tienda/body-shop/pedidos/cotizacion");
    expect(destino).toBe("");
  }, 20_000);

  it("si algo no se puede pedir, no deja pagar y dice por que", async () => {
    const agotado = cotizacion(3_520_000, "x");
    pedir.mockImplementationOnce(() =>
      json(200, {
        ...agotado,
        orderable: false,
        quoteToken: null,
        lines: [{ ...agotado.lines[0], issue: { code: "AGOTADO", message: "\"Aceite x 250 ml\" esta agotado.", available: 0 } }],
      }),
    );
    render(<CarritoSheet />);

    fireEvent.click(screen.getByText("Pagar en linea"));

    await waitFor(() => expect(screen.getByText("\"Aceite x 250 ml\" esta agotado.")).toBeTruthy(), { timeout: 5000 });
    expect((screen.getByText("Ir a pagar").closest("button") as HTMLButtonElement).disabled).toBe(true);
  }, 20_000);
});
