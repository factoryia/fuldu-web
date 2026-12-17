import { describe, expect, it } from "vitest";

import type { ConsolidadoDelPedido, PedidoDeAbastecimiento } from "@/types";
import {
  claveDeSalida,
  despachoDe,
  filasDeAlistamiento,
  presentacionDe,
  salidaDe,
} from "./alistamiento-de-bodega";

const pedido = (
  id: string,
  lineas: [ref: string, nombre: string, pedido: number, aprobado: number | null][],
): PedidoDeAbastecimiento =>
  ({
    id,
    sede: id,
    sedeName: id,
    status: "APROBADO",
    lines: lineas.map(([productRef, productName, requested, approved]) => ({
      productRef,
      productName,
      unit: "Porción",
      requested,
      approved,
    })),
  }) as PedidoDeAbastecimiento;

const insumo = (
  productRef: string,
  over: Partial<ConsolidadoDelPedido["insumos"][number]> = {},
) => ({
  productRef,
  productName: productRef,
  unit: "Porción",
  total: 0,
  porSede: [],
  sedesConExceso: 0,
  ...over,
});

const maestro: ConsolidadoDelPedido = {
  orderDate: "2026-11-15",
  sedes: [],
  insumos: [
    insumo("11", { seccion: "Carnes", unidadBodega: "Bolsa", factor: 10 }),
    insumo("10", { seccion: "Carnes" }),
    // Manual, se compra y se guarda por paquete: la sede ya lo pide en paquetes.
    insumo("30", { seccion: "Empaque", modalidad: "MANUAL", compraEnBodega: true, unidadBodega: "Paquete", factor: 100 }),
  ],
};

const florida = pedido("f", [
  ["10", "Solomito", 30, null],
  ["11", "Punta de anca", 68, null],
  ["12", "Hipoclorito", 1, 0],
]);
const unicentro = pedido("u", [
  ["10", "Solomito", 50, 50],
  ["11", "Punta de anca", 60, 54],
]);

describe("alistamiento de bodega (UXA-14 a UXA-16)", () => {
  const filas = filasDeAlistamiento([florida, unicentro], maestro);

  it("una fila por insumo en el orden del maestro, con lo aprobado por sede; lo aprobado en cero no se alista", () => {
    expect(filas.map((f) => f.productName)).toEqual([
      "Punta de anca",
      "Solomito",
    ]);
    expect(filas[0]!.porSede.map((x) => x.aprobado)).toEqual([68, 54]);
    expect(filas[0]!.seccion).toBe("Carnes");
  });

  it("con presentacion de bodega se alistan bolsas enteras, hacia arriba", () => {
    const punta = filas[0]!;
    expect(presentacionDe(punta)).toBe("bolsa de 10 porción");
    expect(salidaDe(punta, 300)).toEqual({
      porSede: [7, 6],
      pedido: 13,
      hay: 30,
      falta: false,
    });
  });

  it("si la bodega no alcanza, arranca en el reparto de lo que hay", () => {
    const solomito = filas[1]!;
    expect(presentacionDe(solomito)).toBe("porción");
    expect(salidaDe(solomito, 64)).toEqual({
      porSede: [24, 40],
      pedido: 80,
      hay: 64,
      falta: true,
    });
    expect(salidaDe(solomito, undefined).falta).toBe(false);
  });

  it("el despacho viaja en la unidad del POS, con cero en lo que no se alista", () => {
    const sale = (clave: string) =>
      ({
        [claveDeSalida("f", "10")]: 24,
        [claveDeSalida("f", "11")]: 7,
      })[clave] ?? 0;
    expect(despachoDe(florida, filas, sale)).toEqual([
      { productRef: "10", dispatched: 24 },
      { productRef: "11", dispatched: 70 },
      { productRef: "12", dispatched: 0 },
    ]);
  });

  it("lo que la sede pide en paquetes se alista y se despacha en paquetes: el factor no lo multiplica", () => {
    const sede = pedido("f", [["30", "Cajas x 100", 3, 2]]);
    const [cajas] = filasDeAlistamiento([sede], maestro);
    expect(cajas!.enPresentacion).toBe(true);
    expect(presentacionDe(cajas!)).toBe("paquete de 100");
    expect(salidaDe(cajas!, undefined).porSede).toEqual([2]);
    expect(despachoDe(sede, [cajas!], () => 2)).toEqual([{ productRef: "30", dispatched: 2 }]);
  });
});
