// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";

/**
 * Las rutas de Next de la tienda publica contra el backend (27-oct-2026): que
 * mandan, con que cabeceras, y que devuelven cuando el backend limita o falla.
 * alBackend es el unico punto de salida: se reemplaza para ver lo que sale.
 */
const alBackend = vi.fn();
vi.mock("@/lib/al-backend", () => ({ alBackend: (...a: unknown[]) => alBackend(...a) }));

const { ipDelCliente, reenviar } = await import("./pedido-publico");
const cotizacion = await import("@/app/api/tienda/[slug]/pedidos/cotizacion/route");
const pedidos = await import("@/app/api/tienda/[slug]/pedidos/route");

afterEach(() => alBackend.mockReset());

const params = { params: Promise.resolve({ slug: "body-shop" }) };

function peticion(cuerpo: unknown, cabeceras: Record<string, string> = {}) {
  return new Request("http://frontend:3000/api/tienda/body-shop/pedidos/cotizacion", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...cabeceras },
    body: JSON.stringify(cuerpo),
  });
}

function responde(status: number, cuerpo: unknown) {
  alBackend.mockResolvedValue(new Response(JSON.stringify(cuerpo), { status }));
}

/** Las cabeceras de la llamada al backend. */
function cabecerasEnviadas(): Record<string, string> {
  return (alBackend.mock.calls[0]![1] as RequestInit).headers as Record<string, string>;
}

const carrito = { items: [{ productId: "v-250", quantity: 2 }] };

describe("ipDelCliente: la IP que puso Caddy, nada mas", () => {
  const con = (h: Record<string, string>) => ipDelCliente(new Request("http://x", { headers: h }));

  it("la entrada de mas a la derecha, la de Caddy; lo de la izquierda lo escribio el navegador", () => {
    expect(con({ "x-forwarded-for": "190.24.1.7" })).toBe("190.24.1.7");
    expect(con({ "x-forwarded-for": "1.1.1.1, 190.24.1.7" })).toBe("190.24.1.7");
    expect(con({ "x-forwarded-for": "2001:db8::1" })).toBe("2001:db8::1");
  });

  it("X-Real-IP u otra cabecera del navegador no cuentan; sin IP valida, null", () => {
    expect(con({ "x-real-ip": "1.1.1.1" })).toBeNull();
    for (const mala of ["", "unknown", "1.2.3.4:80", "999.1.1.1", "1.2.3.4, ", "localhost"]) {
      expect(con({ "x-forwarded-for": mala })).toBeNull();
    }
    expect(con({ "x-forwarded-for": "1.2.3.4, ".repeat(400) })).toBeNull();
  });
});

describe("ruta de cotizacion", () => {
  it("reenvia solo ids y cantidades, con la IP de Caddy como X-Forwarded-For", async () => {
    responde(200, { lines: [], totalCents: 0, orderable: true, quoteToken: "t" });

    const r = await cotizacion.POST(
      peticion({ ...carrito, totalCents: 1 }, { "x-forwarded-for": "8.8.8.8, 190.24.1.7", "x-real-ip": "6.6.6.6" }),
      params,
    );

    expect(r.status).toBe(200);
    const [url, init] = alBackend.mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/tiendas\/body-shop\/pedidos\/cotizacion$/);
    expect(JSON.parse(String(init.body))).toEqual(carrito);
    expect(cabecerasEnviadas()).toEqual({ "Content-Type": "application/json", "X-Forwarded-For": "190.24.1.7" });
  });

  it("sin una IP valida no inventa ninguna: el backend aplica solo su cupo general", async () => {
    responde(200, { lines: [] });
    await cotizacion.POST(peticion(carrito, { "x-forwarded-for": "basura" }), params);
    expect(cabecerasEnviadas()).toEqual({ "Content-Type": "application/json" });
  });

  it("429 del backend: el mismo estado y el mismo cuerpo, sin convertirlo en otro error", async () => {
    responde(429, { error: "too_many_quotes", message: "Demasiadas cotizaciones desde tu conexion." });

    const r = await cotizacion.POST(peticion(carrito, { "x-forwarded-for": "190.24.1.7" }), params);

    expect(r.status).toBe(429);
    expect(await r.json()).toEqual({ error: "too_many_quotes", message: "Demasiadas cotizaciones desde tu conexion." });
  });

  it("error del backend (500) o sin backend: el estado del backend, o 503 sin el", async () => {
    responde(500, { error: "internal_error", message: "Error interno. Referencia: ABC123" });
    expect((await cotizacion.POST(peticion(carrito), params)).status).toBe(500);

    alBackend.mockReset();
    alBackend.mockRejectedValue(new Error("socket hang up"));
    const caida = await cotizacion.POST(peticion(carrito), params);
    expect(caida.status).toBe(503);
    expect(await caida.json()).toMatchObject({ error: "backend_unreachable" });
  });

  it("un carrito malo no llega al backend", async () => {
    const r = await cotizacion.POST(peticion({ items: [] }), params);
    expect(r.status).toBe(400);
    expect(alBackend).not.toHaveBeenCalled();
  });
});

describe("ruta del pedido", () => {
  const pedido = {
    ...carrito,
    customer: { name: "Ana", phone: "300 1" },
    paymentMethod: "WOMPI",
    quoteToken: "tok.firma",
    idempotencyKey: "llave-1234567890abcd",
  };

  it("conserva el contrato de F4 (token y llave) y no reenvia la IP: el pedido no se limita por IP", async () => {
    responde(201, { id: "o1" });

    const r = await pedidos.POST(peticion(pedido, { "x-forwarded-for": "190.24.1.7" }), params);

    expect(r.status).toBe(201);
    expect(JSON.parse(String((alBackend.mock.calls[0] as [string, RequestInit])[1].body))).toMatchObject({
      quoteToken: "tok.firma",
      idempotencyKey: "llave-1234567890abcd",
    });
    expect(cabecerasEnviadas()).toEqual({ "Content-Type": "application/json" });
  });

  it("dice que el pedido vino de la tienda, aunque la pagina mande otra cosa (F-8)", async () => {
    responde(201, { id: "o1" });

    await pedidos.POST(peticion({ ...pedido, origen: "SITIO" }), params);

    const enviado = JSON.parse(String((alBackend.mock.calls[0] as [string, RequestInit])[1].body));
    expect(enviado.origen).toBe("TIENDA");
  });

  it("409 TOTAL_CAMBIO pasa entero, con la cotizacion nueva", async () => {
    const cambio = { error: "TOTAL_CAMBIO", reason: "PRECIO_O_PROMOCION", quote: { totalCents: 1 } };
    responde(409, cambio);
    const r = await pedidos.POST(peticion(pedido), params);
    expect(r.status).toBe(409);
    expect(await r.json()).toEqual(cambio);
  });
});

describe("reenviar", () => {
  it("una IP que no es IP no se manda aunque la pasen", async () => {
    responde(200, {});
    await reenviar("/x", {}, "1.2.3.4, 5.6.7.8");
    expect(cabecerasEnviadas()).toEqual({ "Content-Type": "application/json" });
  });
});
