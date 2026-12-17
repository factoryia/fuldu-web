import { describe, expect, it } from "vitest";

import type { ProductoDeInventario } from "@/types";
import { aCsv, evaluar, leerCsv, numero, proponer } from "./minimos-y-maximos";

const prod = (over: Partial<ProductoDeInventario> = {}): ProductoDeInventario => ({
  idproducto: 1, codigo: "0010001", producto: "SOLOMITO 250 * PORCION", unidad: "UNIDADES",
  existencia_pos: 12, kardex_saldo: 36, kardex_fecha: "2026-08-04", entradas: 0, salidas: 5,
  conteo_fisico: null, recibido_planta: 0, consumo_semanal: 40, ...over,
});

describe("evaluar", () => {
  it("en el minimo o por debajo se pide hasta el maximo, con el saldo del kardex", () => {
    expect(evaluar(prod(), { min: 40, max: 100 })).toEqual({ estado: "pedir", pedir: 64 });
    expect(evaluar(prod(), { min: 36, max: 100 }).estado).toBe("pedir");
  });

  it("si el kardex no tiene el producto, cuenta lo del POS", () => {
    expect(evaluar(prod({ kardex_saldo: null }), { min: 20, max: 50 })).toEqual({ estado: "pedir", pedir: 38 });
  });

  it("entre minimo y maximo esta bien; sobre el maximo sobra; sin limites no se juzga", () => {
    expect(evaluar(prod(), { min: 10, max: 100 }).estado).toBe("ok");
    expect(evaluar(prod(), { min: 10, max: 30 }).estado).toBe("sobra");
    expect(evaluar(prod(), undefined).estado).toBe("sin-limites");
    expect(evaluar(prod(), { min: null, max: null }).estado).toBe("sin-limites");
  });

  it("con solo maximo se pide al no llegar; con solo minimo se pide hasta el minimo", () => {
    expect(evaluar(prod(), { min: null, max: 50 })).toEqual({ estado: "pedir", pedir: 14 });
    expect(evaluar(prod(), { min: 40, max: null })).toEqual({ estado: "pedir", pedir: 4 });
  });

  it("una existencia negativa (descuadre) cuenta como cero", () => {
    expect(evaluar(prod({ kardex_saldo: -5 }), { min: 10, max: 30 })).toEqual({ estado: "pedir", pedir: 30 });
  });
});

describe("proponer", () => {
  it("minimo media semana y maximo semana y media de consumo", () => {
    expect(proponer(40)).toEqual({ min: 20, max: 60 });
    expect(proponer(null)).toBeNull();
    expect(proponer(0)).toBeNull();
  });
});

describe("numero", () => {
  it("lee comas y puntos como los escribe Excel en espanol", () => {
    expect(numero("1.500,5")).toBe(1500.5);
    expect(numero("2,5")).toBe(2.5);
    expect(numero("1500.5")).toBe(1500.5);
    expect(numero("")).toBeNull();
    expect(numero("diez")).toBeNaN();
  });
});

describe("leerCsv", () => {
  const productos = [prod(), prod({ idproducto: 21, codigo: "0010021", producto: "POLLO PLANCHA" })];

  it("encuentra por idproducto, codigo o nombre (sin tildes) y lee ; y comas decimales", () => {
    const r = leerCsv(
      "﻿IdProducto;Código;Producto;Mínimo;Máximo\n1;;;20;60\n;0010021;;7,5;\n;;pollo plancha;8;16\n",
      productos,
    );
    expect(r.problemas).toEqual([]);
    expect(r.filas).toEqual([
      { idproducto: 1, producto: "SOLOMITO 250 * PORCION", min: 20, max: 60 },
      { idproducto: 21, producto: "POLLO PLANCHA", min: 7.5, max: null },
      { idproducto: 21, producto: "POLLO PLANCHA", min: 8, max: 16 },
    ]);
  });

  it("dice que filas no sirven y por que, sin tumbar las demas", () => {
    const r = leerCsv("producto,minimo,maximo\nSOLOMITO 250 * PORCION,50,10\nLECHUGA,1,2\nPOLLO PLANCHA,x,3\n", productos);
    expect(r.filas).toEqual([]);
    expect(r.problemas).toEqual([
      "Fila 2 (SOLOMITO 250 * PORCION): el máximo es menor que el mínimo.",
      'Fila 3: no encontré "LECHUGA" en esta sede.',
      "Fila 4 (POLLO PLANCHA): el mínimo o el máximo no es un número válido.",
    ]);
  });

  it("sin columnas para el producto o para los limites lo dice", () => {
    expect(leerCsv("a;b\n1;2", productos).problemas[0]).toMatch(/minimo o maximo/);
    expect(leerCsv("minimo;maximo\n1;2", productos).problemas[0]).toMatch(/encontrar el producto/);
  });

  it("la hoja que se descarga se puede volver a subir tal cual", () => {
    const csv = aCsv(productos, new Map([[1, { min: 20, max: 60.5 }]]));
    expect(csv.split("\r\n")[1]).toBe("1;0010001;SOLOMITO 250 * PORCION;UNIDADES;12;36;40;20;60,5");
    const r = leerCsv(csv, productos);
    expect(r.filas[0]).toEqual({ idproducto: 1, producto: "SOLOMITO 250 * PORCION", min: 20, max: 60.5 });
    expect(r.filas[1]).toEqual({ idproducto: 21, producto: "POLLO PLANCHA", min: null, max: null });
  });
});
