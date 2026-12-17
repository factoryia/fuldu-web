import { describe, expect, it } from "vitest";

import type { PedidoDeAbastecimiento } from "@/types";
import {
  hojaParaDigitar,
  lineasDelTraslado,
  textoDeLoQueFalta,
} from "./documentos-del-traslado";

const pedido = {
  id: "p",
  sede: "31",
  sedeName: "AL CARBON ASADOS FLORIDA",
  orderDate: "2026-11-22",
  status: "DESPACHADO",
  lines: [
    { productRef: "110", productName: "Solomito", unit: "UNIDADES", requested: 50, approved: 20, dispatched: 18 },
    { productRef: "21", productName: "Pollo; plancha", unit: "UNIDADES", requested: 30, approved: null, dispatched: null },
    { productRef: "305", productName: "Hipoclorito", unit: "GRAMOS", requested: 1, approved: 0, dispatched: 0 },
    { productRef: "9", productName: "Aceite", unit: "GRAMOS", requested: 20000, approved: 20000, dispatched: 10000.5 },
    { productRef: "m:abc", productName: "Bolsa de basura", unit: "Paquete", requested: 3, approved: 3, dispatched: 3 },
  ],
} as unknown as PedidoDeAbastecimiento;

describe("traslado al POS (TRA-06)", () => {
  it("lleva lo que de verdad sale, en la unidad del POS y en orden de codigo; lo que quedo en cero no va y lo que no tiene codigo va al final", () => {
    expect(lineasDelTraslado(pedido).map((l) => [l.productRef, l.cantidad])).toEqual([
      ["9", 10000.5],
      ["21", 30],
      ["110", 18],
      ["m:abc", 3],
    ]);
  });

  it("la hoja para digitar trae el nombre estandar, el destino y cada insumo", () => {
    const hoja = hojaParaDigitar(pedido, { name: "BOD-ASADOS-FLORIDA", posNumber: null });
    const filas = hoja.replace("﻿", "").split("\r\n");
    expect(filas[0]).toBe("Traslado;BOD-ASADOS-FLORIDA");
    expect(filas[3]).toBe("Destino;AL CARBON ASADOS FLORIDA");
    expect(filas[6]).toBe("Código POS;Insumo;Cantidad;Unidad");
    expect(filas[7]).toBe("9;Aceite;10000,5;GRAMOS");
    expect(filas[8]).toBe('21;"Pollo; plancha";30;UNIDADES');
    // Lo que el maestro no tiene emparejado con el POS va al final, sin codigo.
    expect(filas[10]).toBe("sin código;Bolsa de basura;3;Paquete");
  });

  it("dice lo que falta para enviar", () => {
    expect(textoDeLoQueFalta([])).toBeNull();
    expect(textoDeLoQueFalta(["la planilla de calidad"])).toBe("Falta la planilla de calidad.");
    expect(textoDeLoQueFalta(["a", "b", "c"])).toBe("Falta a, b y c.");
  });

  it("lo que la sede pide en paquetes viaja al POS en unidades: paquetes por factor", () => {
    const maestro = {
      insumos: [
        { productRef: "m:abc", modalidad: "MANUAL", compraEnBodega: true, factor: 10 },
        { productRef: "110", modalidad: "KARDEX", compraEnBodega: true, factor: 5 },
      ],
    } as unknown as Parameters<typeof lineasDelTraslado>[1];
    const lineas = lineasDelTraslado(pedido, maestro);
    expect(lineas.find((l) => l.productRef === "m:abc")).toMatchObject({ cantidad: 30, unit: null });
    // Lo de kardex ya viene en la unidad del POS.
    expect(lineas.find((l) => l.productRef === "110")).toMatchObject({ cantidad: 18, unit: "UNIDADES" });
  });
});
