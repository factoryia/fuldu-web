import { describe, expect, it } from "vitest";
import {
  fechaParaElPos,
  hojaDeLaCompra,
  lineasDeLaCompra,
  nombreDeLaHoja,
  prefijoYNumero,
  totalDeLaCompra,
} from "@/lib/compra-para-digitar";
import type { LineaDeRecepcion, RecepcionDeProveedor } from "@/types";

const linea = (p: Partial<LineaDeRecepcion>): LineaDeRecepcion => ({
  id: "l" + (p.position ?? 1),
  position: 1,
  readDescription: null,
  readQuantity: null,
  readUnit: null,
  readUnitPrice: null,
  proposedItemId: null,
  itemId: "i1",
  itemName: "TOMATE CHONTO",
  invoiceUnit: "Kilo",
  posUnit: "KILO",
  weighed: true,
  quantity: 12.5,
  unitPrice: 3200,
  posQuantity: 12.5,
  correctedByName: null,
  correctedAt: null,
  attention: null,
  posCode: "1020",
  posUnitCost: 3200,
  ...p,
});

const recepcion = (lines: LineaDeRecepcion[]): RecepcionDeProveedor => ({
  id: "r1",
  sede: "12",
  sedeName: "AL CARBON PANAMA",
  status: "RECIBIDA",
  reading: "LEIDA",
  invoiceUrl: null,
  invoiceMime: "image/jpeg",
  supplier: { id: "p1", name: "Fruver La Cosecha", nit: "900123456", posCode: "T-77", enabled: true },
  readSupplier: "FRUVER LA COSECHA",
  readNit: "900.123.456-7",
  invoiceNumber: "FC-1020",
  invoiceDate: "2026-12-09",
  createdByName: "panama@alcarbon",
  createdAt: "2026-12-10T14:00:00Z",
  receivedByName: "panama@alcarbon",
  // 1:30 de la manana del 10 en UTC es todavia el 9 en Colombia.
  receivedAt: "2026-12-10T01:30:00Z",
  voidedByName: null,
  voidedAt: null,
  voidReason: null,
  lines,
  missing: [],
  posEntry: null,
});

describe("REC-13: la compra para digitar en el POS", () => {
  it("separa el prefijo del número de la factura, como los pide el POS", () => {
    expect(prefijoYNumero("FC-1020")).toEqual({ prefijo: "FC", numero: "1020" });
    expect(prefijoYNumero("setp990000123")).toEqual({ prefijo: "SETP", numero: "990000123" });
    expect(prefijoYNumero("FE 55")).toEqual({ prefijo: "FE", numero: "55" });
    expect(prefijoYNumero("4471")).toEqual({ prefijo: "", numero: "4471" });
    expect(prefijoYNumero(null)).toEqual({ prefijo: "", numero: "" });
  });

  it("lleva cada insumo en la unidad del POS con su costo, y deja fuera lo que no tiene cantidad", () => {
    const r = recepcion([
      linea({ position: 2, itemName: "SOLOMITO", posCode: null, quantity: 10, unitPrice: 38000, posQuantity: 40,
        posUnit: "PORCION 250 GR", posUnitCost: 9500 }),
      linea({ position: 1 }),
      linea({ position: 3, itemName: "BOLSA", posQuantity: 0 }),
    ]);
    const lineas = lineasDeLaCompra(r);
    expect(lineas.map((l) => l.insumo)).toEqual(["TOMATE CHONTO", "SOLOMITO"]);
    expect(lineas[1]).toEqual({
      codigo: null,
      insumo: "SOLOMITO",
      cantidad: 40,
      unidad: "PORCION 250 GR",
      costoUnitario: 9500,
      total: 380000,
    });
    expect(totalDeLaCompra(lineas)).toBe(420000);
  });

  it("arma la hoja con proveedor, factura, fechas, sede y cada insumo, lista para Excel en español", () => {
    const r = recepcion([
      linea({ position: 1 }),
      linea({ position: 2, itemName: "SOLOMITO", posCode: null, quantity: 10, unitPrice: 38000, posQuantity: 40,
        posUnit: "PORCION 250 GR", posUnitCost: 9500 }),
    ]);
    const hoja = hojaDeLaCompra(r);
    expect(hoja.startsWith("\uFEFF")).toBe(true);
    const filas = hoja.slice(1).split("\r\n");
    expect(filas).toContain("Proveedor;Fruver La Cosecha");
    expect(filas).toContain("Tercero en el POS;T-77");
    expect(filas).toContain("Prefijo de la factura;FC");
    expect(filas).toContain("Número de la factura;1020");
    expect(filas).toContain("Fecha de la factura;09/12/2026");
    expect(filas).toContain("Fecha de ingreso;09/12/2026");
    expect(filas).toContain("Sede (almacén);12 AL CARBON PANAMA");
    expect(filas).toContain("1020;TOMATE CHONTO;12,5;KILO;3200;40000");
    expect(filas).toContain("por nombre;SOLOMITO;40;PORCION 250 GR;9500;380000");
    expect(filas.at(-1)).toBe(";Total de la factura;;;;420000");
  });

  it("sin código de tercero lo dice, y la hoja se llama por factura y proveedor", () => {
    const r = recepcion([linea({})]);
    r.supplier = { ...r.supplier!, posCode: null };
    expect(hojaDeLaCompra(r)).toContain("Tercero en el POS;sin código: búscalo por NIT");
    expect(nombreDeLaHoja(r)).toBe("compra-fc-1020-fruver-la-cosecha.csv");
  });

  it("escribe las fechas como dd/mm/aaaa, y un instante en la fecha de Colombia", () => {
    expect(fechaParaElPos("2026-12-09")).toBe("09/12/2026");
    expect(fechaParaElPos("2026-12-10T15:00:00Z")).toBe("10/12/2026");
    expect(fechaParaElPos(null)).toBe("");
  });
});
