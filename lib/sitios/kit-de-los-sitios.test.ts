import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// El kit de verdad: la plantilla que mezzi escribe en cada sitio con IA
// (backend/src/main/resources/sitios/mezzi.ts), con sus marcadores sin poner.
import {
  CotizacionCambiada,
  MEZZI_KIT_VERSION,
  cotizar,
  crearPedido,
  enlaceDePedidoWhatsApp,
  precioEfectivo,
  type Cotizacion,
  type DatosDelCliente,
  type ItemDelCarrito,
  type Producto,
} from "../../../backend/src/main/resources/sitios/mezzi";

function producto(id: string, extra: Partial<Producto> = {}): Producto {
  return {
    id,
    title: `Producto ${id}`,
    description: null,
    priceCents: 4_500_000,
    salePriceCents: null,
    currency: "COP",
    category: null,
    imageUrl: null,
    inStock: true,
    brand: null,
    unit: "UNIDAD",
    unitShort: "und",
    attributes: [],
    ...extra,
  };
}

function cotizacion(extra: Partial<Cotizacion> = {}): Cotizacion {
  return {
    lines: [
      {
        productId: "crema",
        title: "Crema",
        quantity: 2,
        listUnitPriceCents: 4_500_000,
        unitPriceCents: 3_150_000,
        lineDiscountCents: 2_700_000,
        lineCents: 6_300_000,
        priceSource: "PROMOCION",
        promotion: {
          name: "Por la compra de 2, 30%",
          description: null,
          conditionsSummary: "Desde 2 unidades",
          minQuantity: 2,
          unitPriceCents: 3_150_000,
          applied: true,
        },
        issue: null,
      },
    ],
    subtotalCents: 9_000_000,
    discountCents: 2_700_000,
    totalCents: 6_300_000,
    currency: "COP",
    orderable: true,
    quotedAt: "2026-10-28T15:00:00Z",
    quoteToken: "token-firmado",
    expiresAt: "2026-10-28T15:15:00Z",
    ...extra,
  };
}

const ana: DatosDelCliente = { name: "Ana", phone: "3001112233" };
const carrito: ItemDelCarrito[] = [{ producto: producto("crema"), cantidad: 2 }];

type Llamada = { url: string; cuerpo: Record<string, unknown> | null };

/** fetch falso: anota cada llamada y responde segun la ruta. */
function servidor(responder: (url: string, cuerpo: Record<string, unknown> | null) => Response) {
  const llamadas: Llamada[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      const cuerpo = init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : null;
      llamadas.push({ url, cuerpo });
      return responder(url, cuerpo);
    }),
  );
  return llamadas;
}

const json = (status: number, cuerpo: unknown) =>
  new Response(JSON.stringify(cuerpo), { status, headers: { "Content-Type": "application/json" } });

const pedidoCreado = {
  id: "p1",
  numeroLegible: "P-0001",
  publicToken: "pub",
  status: "PENDING",
  totalCents: 6_300_000,
  currency: "COP",
  checkoutUrl: "https://pago.example/1",
};

beforeEach(() => {
  vi.unstubAllGlobals();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("el kit de los sitios con IA cotiza con mezzi (SIT-K2)", () => {
  it("es la version que cotiza", () => {
    expect(MEZZI_KIT_VERSION).toBeGreaterThanOrEqual(2);
  });

  it("precioEfectivo es el precio de consulta de mezzi; sin el, la oferta o la lista", () => {
    expect(precioEfectivo(producto("a", { effectivePriceCents: 3_600_000, salePriceCents: null }))).toBe(3_600_000);
    expect(precioEfectivo(producto("b", { salePriceCents: 4_000_000 }))).toBe(4_000_000);
    expect(precioEfectivo(producto("c"))).toBe(4_500_000);
  });

  it("cotizar manda ids y cantidades y devuelve la cotizacion tal cual", async () => {
    const llamadas = servidor(() => json(200, cotizacion()));

    const c = await cotizar(carrito);

    expect(llamadas).toHaveLength(1);
    expect(llamadas[0].url.endsWith("/pedidos/cotizacion")).toBe(true);
    expect(llamadas[0].cuerpo).toEqual({ items: [{ productId: "crema", quantity: 2 }] });
    expect(c.totalCents).toBe(6_300_000);
    expect(c.lines[0].promotion?.applied).toBe(true);
  });

  it("si cotizar falla, el mensaje de mezzi llega a la pagina", async () => {
    servidor(() => json(429, { error: "too_many_quotes", message: "Muchas consultas a la vez, intenta en un momento" }));

    await expect(cotizar(carrito)).rejects.toThrow("Muchas consultas a la vez");
  });

  it("crearPedido sin cotizacion cotiza primero y pide con el token y una llave", async () => {
    const llamadas = servidor((url) => (url.endsWith("/cotizacion") ? json(200, cotizacion()) : json(201, pedidoCreado)));

    const pedido = await crearPedido(carrito, ana, "WOMPI");

    expect(pedido.checkoutUrl).toBe("https://pago.example/1");
    expect(llamadas.map((l) => l.url.split("/").pop())).toEqual(["cotizacion", "pedidos"]);
    const cuerpo = llamadas[1].cuerpo!;
    expect(cuerpo.quoteToken).toBe("token-firmado");
    expect(String(cuerpo.idempotencyKey)).toMatch(/^[A-Za-z0-9_-]{16,64}$/);
    expect(cuerpo.items).toEqual([{ productId: "crema", quantity: 2 }]);
    expect(cuerpo.paymentMethod).toBe("WOMPI");
  });

  it("con la cotizacion que vio el cliente no vuelve a cotizar", async () => {
    const llamadas = servidor(() => json(201, pedidoCreado));

    await crearPedido(carrito, { name: "Luis", phone: "3002223344" }, "WHATSAPP", cotizacion({ quoteToken: "visto" }));

    expect(llamadas).toHaveLength(1);
    expect(llamadas[0].cuerpo!.quoteToken).toBe("visto");
  });

  it("el mismo pedido repetido (doble clic) usa la misma llave; otro pedido, otra", async () => {
    const llamadas = servidor(() => json(201, pedidoCreado));
    const c = cotizacion({ quoteToken: "doble" });

    await crearPedido(carrito, { name: "Eva", phone: "3003334455" }, "WOMPI", c);
    await crearPedido(carrito, { name: "Eva", phone: "3003334455" }, "WOMPI", c);
    await crearPedido(carrito, { name: "Eva", phone: "3009999999" }, "WOMPI", c);

    const llaves = llamadas.map((l) => l.cuerpo!.idempotencyKey);
    expect(llaves[0]).toBe(llaves[1]);
    expect(llaves[2]).not.toBe(llaves[0]);
  });

  it("si los precios cambiaron, lanza CotizacionCambiada con la cotizacion de ahora y no crea nada", async () => {
    const ahora = cotizacion({ totalCents: 9_000_000, quoteToken: "nuevo" });
    servidor(() =>
      json(409, { error: "TOTAL_CAMBIO", message: "Los precios cambiaron", reason: "PRECIO_O_PROMOCION", quote: ahora }),
    );

    const error = await crearPedido(carrito, ana, "WOMPI", cotizacion()).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(CotizacionCambiada);
    expect((error as CotizacionCambiada).message).toBe("Los precios cambiaron");
    expect((error as CotizacionCambiada).cotizacion?.quoteToken).toBe("nuevo");
  });

  it("otro error del pedido llega con el mensaje de mezzi, sin confundirse con un cambio de precios", async () => {
    servidor(() => json(400, { error: "bad_request", message: "Falta el nombre" }));

    const error = await crearPedido(carrito, ana, "WOMPI", cotizacion()).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(Error);
    expect(error).not.toBeInstanceOf(CotizacionCambiada);
    expect((error as Error).message).toBe("Falta el nombre");
  });

  it("si algo no se puede pedir, lo dice y no intenta crear el pedido", async () => {
    const agotada = cotizacion({
      orderable: false,
      quoteToken: null,
      lines: [{ ...cotizacion().lines[0], issue: { code: "AGOTADO", message: "\"Crema\" esta agotado.", available: 0 } }],
    });
    const llamadas = servidor(() => json(200, agotada));

    await expect(crearPedido(carrito, ana, "WOMPI")).rejects.toThrow("\"Crema\" esta agotado.");
    expect(llamadas.map((l) => l.url.split("/").pop())).toEqual(["cotizacion"]);
  });

  it("el enlace de WhatsApp lleva los precios cotizados; sin cotizacion, el de una unidad", () => {
    const conCotizacion = decodeURIComponent(enlaceDePedidoWhatsApp(carrito, "573001112233", "Body Shop", cotizacion())!);
    expect(conCotizacion).toContain("2 x Producto crema — $63.000");
    expect(conCotizacion).toContain("Total: $63.000");

    const sinCotizacion = decodeURIComponent(enlaceDePedidoWhatsApp(carrito, "573001112233")!);
    expect(sinCotizacion).toContain("Total: $90.000");
    expect(enlaceDePedidoWhatsApp(carrito, null)).toBeNull();
  });
});
