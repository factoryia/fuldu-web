import { describe, expect, it } from "vitest";

import {
  filtrarPedidos,
  ordenarPedidos,
  origenDelPedido,
  textoDeEstadoPublico,
  tipoAlComprar,
  transicionesDe,
} from "./pedidos";
import type { Order, OrderStatus } from "@/types";

function pedido(n: number, extra: Partial<Order> = {}): Order {
  return {
    id: `o${n}`,
    number: n,
    numeroLegible: `P-${String(n).padStart(4, "0")}`,
    publicToken: `tok${n}`,
    status: "PENDING",
    paymentMethod: "WHATSAPP",
    customer: { name: "Ana Perez", phone: "3001234567", email: null, address: null, notes: null },
    items: [],
    subtotalCents: 0,
    totalCents: 0,
    currency: "COP",
    providerReference: null,
    providerTransactionId: null,
    paidAt: null,
    createdAt: `2026-10-${String(n).padStart(2, "0")}T15:00:00Z`,
    updatedAt: `2026-10-${String(n).padStart(2, "0")}T15:00:00Z`,
    ...extra,
  };
}

/**
 * Lo que la pagina de gracias le dice al cliente segun el estado.
 *
 * Al cliente le importa una sola cosa: si su pago entro. Por eso "Entregado"
 * se lee como pagado, y lo pendiente invita a esperar, no a pagar otra vez.
 */
describe("el estado del pedido, para el cliente", () => {
  it.each<[OrderStatus, string, string]>([
    ["PAID", "Pagado", "ok"],
    ["FULFILLED", "Pagado", "ok"],
    ["PENDING", "Pendiente de pago", "espera"],
    ["CANCELLED", "Cancelado", "cancelado"],
  ])("%s se lee como %s", (status, titulo, tono) => {
    const texto = textoDeEstadoPublico(status);
    expect(texto.titulo).toBe(titulo);
    expect(texto.tono).toBe(tono);
    expect(texto.detalle.length).toBeGreaterThan(10);
  });

  it("lo pendiente pide recargar, no pagar de nuevo", () => {
    expect(textoDeEstadoPublico("PENDING").detalle).toMatch(/recarga/i);
  });
});

describe("los pasos de un pedido en el panel", () => {
  it("pendiente: solo se cancela (el pago se confirma en su seccion, con evidencia); pagado: se entrega; cerrado: nada", () => {
    expect(transicionesDe("PENDING")).toEqual(["CANCELLED"]);
    expect(transicionesDe("PAID")).toEqual(["FULFILLED"]);
    expect(transicionesDe("FULFILLED")).toEqual([]);
    expect(transicionesDe("CANCELLED")).toEqual([]);
  });
});

describe("ordenar y filtrar pedidos", () => {
  const lista = [pedido(1, { status: "PAID" }), pedido(3), pedido(2, { status: "CANCELLED", providerReference: "ref-abc" })];

  it("los mas recientes primero, sin tocar la lista original", () => {
    const ordenados = ordenarPedidos(lista);
    expect(ordenados.map((p) => p.number)).toEqual([3, 2, 1]);
    expect(lista.map((p) => p.number)).toEqual([1, 3, 2]);
  });

  it("por estado", () => {
    expect(filtrarPedidos(lista, { status: "PAID" }).map((p) => p.number)).toEqual([1]);
    expect(filtrarPedidos(lista, { status: "" }).length).toBe(3);
  });

  it("por numero, cliente, telefono o referencia, sin distinguir mayusculas", () => {
    expect(filtrarPedidos(lista, { q: "p-0003" }).map((p) => p.number)).toEqual([3]);
    expect(filtrarPedidos(lista, { q: "ANA" }).length).toBe(3);
    expect(filtrarPedidos(lista, { q: "300123" }).length).toBe(3);
    expect(filtrarPedidos(lista, { q: "ref-abc" }).map((p) => p.number)).toEqual([2]);
    expect(filtrarPedidos(lista, { q: "nadie" })).toEqual([]);
  });
});

/** De donde llego y de quien es (V295): lo guardado, sin adivinar. */
describe("origen y cliente registrado", () => {
  it("el origen sale de lo guardado; el chat dice su canal; sin origen, sin registrar", () => {
    expect(origenDelPedido(pedido(1, { origin: "STORE" }))).toBe("Tienda");
    expect(origenDelPedido(pedido(1, { origin: "SITE" }))).toBe("Sitio web");
    expect(origenDelPedido(pedido(1, { origin: null }))).toBe("Sin registrar");
    expect(origenDelPedido(pedido(1, {}))).toBe("Sin registrar");
    expect(origenDelPedido(pedido(1, { origin: "CHAT", conversationId: "c", sourceChannel: "YCLOUD" }))).toBe(
      "Chat de WhatsApp con el agente",
    );
  });

  it("el tipo con que compro: el guardado; a mano no se sabe; sin tipo, sin tipo", () => {
    const base = {
      id: "c1",
      name: "Juana",
      phone: null,
      currentTypeId: null,
      currentTypeName: null,
    };
    expect(tipoAlComprar({ ...base, link: "CHANNEL", typeIdAtPurchase: "t", typeNameAtPurchase: "Mayorista" })).toBe(
      "Mayorista",
    );
    expect(tipoAlComprar({ ...base, link: "MANUAL_LINK", typeIdAtPurchase: null, typeNameAtPurchase: null })).toBe(
      "No se sabe (se vinculo despues)",
    );
    expect(tipoAlComprar({ ...base, link: "CHANNEL", typeIdAtPurchase: null, typeNameAtPurchase: null })).toBe(
      "Sin tipo",
    );
  });
});
