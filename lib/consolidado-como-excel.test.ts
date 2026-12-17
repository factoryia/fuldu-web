import { describe, expect, it } from "vitest";

import { aCsv, columnas, columnasDelTotal, porSeccion } from "./consolidado-como-excel";
import type { ConsolidadoDelPedido } from "@/types";

type Insumo = ConsolidadoDelPedido["insumos"][number];

const insumo = (p: Partial<Insumo>): Insumo => ({
  productRef: "1", productName: "X", unit: "Unidad", total: 0, porSede: [], sedesConExceso: 0, ...p,
});

describe("Consolidado como el Excel «21-09-26 Cosolidador»", () => {
  const papas = { factor: 20, compraEnBodega: true, unidadCompra: "Paquete", unit: "Porción" };
  const solomito = { factor: 5, compraEnBodega: false, unidadCompra: "Unidad", unit: "UNIDADES" };

  it("papas: se compra en paquete de 20; 40 porciones son 2 paquetes", () => {
    expect(columnas(papas, 40)).toEqual({ compras: 2, unidadCompras: "Paquete", bodega: 2, trasladable: 40 });
  });

  it("la bodega no alista cuartos de paquete: redondea arriba (Camilo, 11 nov 2026)", () => {
    expect(columnas(papas, 2)).toEqual({ compras: 1, unidadCompras: "Paquete", bodega: 1, trasladable: 2 });
    expect(columnas(solomito, 7)).toEqual({ compras: 7, unidadCompras: "Unidad", bodega: 2, trasladable: 7 });
  });

  it("lo manual que se compra por paquete ya se pide en paquetes: 3 cajas x 100 son 3 paquetes y 300 trasladables", () => {
    const cajas = { factor: 100, compraEnBodega: true, unidadCompra: "Paquete", unit: "Paquete entra 1 sale 1", modalidad: "MANUAL" as const };
    expect(columnas(cajas, 3)).toEqual({ compras: 3, unidadCompras: "Paquete", bodega: 3, trasladable: 300 });
    // El mismo insumo calculado del kardex llega en la unidad del POS.
    expect(columnas({ ...cajas, modalidad: "KARDEX" as const }, 3).bodega).toBe(1);
  });

  it("sin factor, Compras muestra las unidades y Bodega va vacía", () => {
    expect(columnas({ factor: null, compraEnBodega: null, unidadCompra: null, unit: "UNIDADES" }, 3))
      .toEqual({ compras: 3, unidadCompras: "UNIDADES", bodega: null, trasladable: 3 });
  });

  it("el total suma los paquetes enteros de cada sede", () => {
    const i = { ...papas, porSede: [
      { sede: "1", sedeName: "A", requested: 10, pasaElMaximo: false },
      { sede: "2", sedeName: "B", requested: 10, pasaElMaximo: false },
    ] };
    expect(columnasDelTotal(i)).toEqual({ compras: 2, unidadCompras: "Paquete", bodega: 2, trasladable: 20 });
    expect(columnasDelTotal(i, new Set(["1"]))).toMatchObject({ bodega: 1, trasladable: 10 });
  });

  it("agrupa por seccion en el orden que llegan", () => {
    const g = porSeccion([
      insumo({ productName: "Papas", seccion: "Acompañantes" }),
      insumo({ productName: "Yuca", seccion: "Acompañantes" }),
      insumo({ productName: "Solomito", seccion: "Carne res" }),
      insumo({ productName: "Del POS", seccion: null }),
    ]);
    expect(g.map((x) => [x.seccion, x.insumos.length])).toEqual([
      ["Acompañantes", 2], ["Carne res", 1], ["Sin sección en el maestro", 1],
    ]);
  });

  it("el CSV tiene la forma del Excel: sedes, Compras/Bodega/Trasladable y secciones", () => {
    const csv = aCsv(
      [{ sede: "1", sedeName: "VIVA" }, { sede: "2", sedeName: "SANTAFE" }],
      [insumo({
        productName: "Papas a la Francesa * 20 porciones", seccion: "Acompañantes", total: 60, factor: 20,
        compraEnBodega: true, unidadCompra: "Paquete", unidadBodega: "Paquete", unit: "Porción",
        porSede: [{ sede: "1", sedeName: "VIVA", requested: 40, pasaElMaximo: false },
          { sede: "2", sedeName: "SANTAFE", requested: 20, pasaElMaximo: false }],
      })],
    );
    const filas = csv.replace("﻿", "").split("\n");
    expect(filas[0]).toBe(";VIVA;;;;;SANTAFE;;;;;TOTAL;;;;");
    expect(filas[1]).toBe("Insumo;Compras;;Bodega;;Trasladable;Compras;;Bodega;;Trasladable;Compras;;Bodega;;Trasladable");
    expect(filas[2]).toBe("ACOMPAÑANTES");
    expect(filas[3]).toBe("Papas a la Francesa * 20 porciones;2;Paquete;2;Paquete;40;1;Paquete;1;Paquete;20;3;Paquete;3;Paquete;60");
  });
});
