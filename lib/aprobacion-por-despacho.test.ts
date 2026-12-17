import { describe, expect, it } from "vitest";

import type {
  ConsolidadoDelPedido,
  LineaDelPedido,
  PedidoDeAbastecimiento,
} from "@/types";
import {
  ajustesDe,
  alertasDe,
  claveDe,
  consolidadoDelDespacho,
  detalleDeLaAlerta,
  repartoDe,
  textoDelReparto,
  tituloDeLaAlerta,
} from "./aprobacion-por-despacho";

const linea = (over: Partial<LineaDelPedido> = {}): LineaDelPedido => ({
  productRef: "10",
  productName: "Solomito",
  unit: "Porción",
  onHand: 5,
  suggested: 20,
  requested: 20,
  maxAllowed: null,
  exceedsMax: false,
  normalUntil: null,
  exceedsSuggested: false,
  minimum: null,
  belowMinimum: false,
  justification: null,
  approved: null,
  approvalNote: null,
  dispatched: null,
  usual: null,
  usualAlert: null,
  ...over,
});

const pedido = (
  id: string,
  sedeName: string,
  lines: LineaDelPedido[],
): PedidoDeAbastecimiento =>
  ({
    id,
    sede: id,
    sedeName,
    orderDate: "2026-11-15",
    status: "ENVIADO",
    lines,
  }) as PedidoDeAbastecimiento;

describe("alertas por decidir (UXA-11)", () => {
  it("solo son alerta las lineas que el servidor ya marca", () => {
    const p = pedido("u", "Unicentro", [
      linea(),
      linea({
        productRef: "11",
        requested: 50,
        exceedsSuggested: true,
        usual: 22.4,
        justification: "evento en el centro comercial el sábado.",
      }),
    ]);
    const [a, ...resto] = alertasDe(p);
    expect(resto).toEqual([]);
    expect(a!.clave).toBe("u:11");
    expect(tituloDeLaAlerta(a!)).toBe(
      "Unicentro · Solomito: pide 50, sugerido 20",
    );
    expect(detalleDeLaAlerta(a!)).toBe(
      "Suele pedir 22. Razón de la sede: evento en el centro comercial el sábado.",
    );
    expect(a!.alternativa).toBe(20);
  });

  it("si pasa del maximo, lo que se puede dejar es el maximo", () => {
    const [a] = alertasDe(
      pedido("f", "Florida", [
        linea({ requested: 90, suggested: 90, maxAllowed: 60, exceedsMax: true }),
      ]),
    );
    expect(tituloDeLaAlerta(a!)).toBe("Florida · Solomito: pide 90, máximo 60");
    expect(a!.alternativa).toBe(60);
    expect(detalleDeLaAlerta(a!)).toBe("La sede no escribió una razón.");
  });

  it("lejos de lo que suele pedir: se compara con lo habitual", () => {
    const [a] = alertasDe(
      pedido("f", "Florida", [
        linea({ requested: 20, usual: 60, usualAlert: "MUY_POR_DEBAJO" }),
      ]),
    );
    expect(tituloDeLaAlerta(a!)).toBe(
      "Florida · Solomito: pide 20, suele pedir 60",
    );
    expect(a!.alternativa).toBe(60);
  });
});

describe("ABA-18: antes de su fecha", () => {
  it("es una alerta con el dia en que le tocaba, y lo que se puede dejar es no enviarlo", () => {
    const [a] = alertasDe(
      pedido("f", "Florida", [
        linea({
          productName: "Hipoclorito",
          suggested: 0,
          requested: 1,
          offSchedule: true,
          nextDelivery: "2026-11-30",
          justification: "se regó una garrafa.",
        }),
      ]),
    );
    expect(tituloDeLaAlerta(a!)).toBe("Florida · Hipoclorito fuera de su fecha");
    expect(detalleDeLaAlerta(a!)).toBe(
      "Le toca el lunes, 30 de nov. Razón de la sede: se regó una garrafa.",
    );
    expect(a!.alternativa).toBe(0);
  });
});

describe("lo que se aprueba de cada sede (UXA-13)", () => {
  it("solo viajan las lineas que cambian, con su nota", () => {
    const p = pedido("u", "Unicentro", [
      linea(),
      linea({ productRef: "11", requested: 50 }),
    ]);
    expect(
      ajustesDe(p, {
        [claveDe("u", "10")]: { cantidad: 20 },
        [claveDe("u", "11")]: { cantidad: 40, nota: " Reparto " },
        [claveDe("otro", "11")]: { cantidad: 1 },
      }),
    ).toEqual([{ productRef: "11", approved: 40, note: "Reparto" }]);
  });
});

const consolidado: ConsolidadoDelPedido = {
  orderDate: "2026-11-15",
  sedes: [
    { sede: "f", sedeName: "Florida", pedidoId: "pf", status: "ENVIADO" },
    { sede: "u", sedeName: "Unicentro", pedidoId: "pu", status: "ENVIADO" },
    { sede: "c", sedeName: "Chipichape", pedidoId: "pc", status: "APROBADO" },
  ],
  insumos: [
    {
      productRef: "10",
      productName: "Solomito",
      unit: "Porción",
      total: 90,
      porSede: [
        { sede: "f", sedeName: "Florida", requested: 30, pasaElMaximo: false },
        { sede: "u", sedeName: "Unicentro", requested: 50, pasaElMaximo: true },
        { sede: "c", sedeName: "Chipichape", requested: 10, pasaElMaximo: false },
      ],
      sedesConExceso: 1,
    },
    {
      productRef: "12",
      productName: "Papa",
      unit: "Porción",
      total: 9,
      porSede: [
        { sede: "c", sedeName: "Chipichape", requested: 9, pasaElMaximo: false },
      ],
      sedesConExceso: 0,
    },
  ],
};

describe("consolidado de las sedes elegidas (UXA-12)", () => {
  it("suma solo las sedes elegidas y usa lo que compras decidio", () => {
    const filas = consolidadoDelDespacho(consolidado, new Set(["f", "u"]), {
      [claveDe("pu", "10")]: { cantidad: 20 },
    });
    expect(filas.map((i) => [i.productName, i.total])).toEqual([
      ["Solomito", 50],
    ]);
  });

  it("reparte lo que queda en bodega entre las sedes por aprobar, sin tocar las aprobadas", () => {
    const [solomito] = consolidadoDelDespacho(
      consolidado,
      new Set(["f", "u", "c"]),
      {},
    );
    const porAprobar = new Map([
      ["f", "pf"],
      ["u", "pu"],
    ]);
    // 74 en bodega, 10 ya son de Chipichape: 64 para repartir entre 30 y 50.
    const r = repartoDe(solomito!, 74, porAprobar)!;
    expect(textoDelReparto(r)).toBe("Florida 24 y Unicentro 40");
    expect(r.partes[1]!.pedidoId).toBe("pu");
    expect(repartoDe(solomito!, 90, porAprobar)).toBeNull();
    expect(repartoDe(solomito!, undefined, porAprobar)).toBeNull();
    expect(repartoDe(solomito!, 10, new Map())).toBeNull();
  });
});
