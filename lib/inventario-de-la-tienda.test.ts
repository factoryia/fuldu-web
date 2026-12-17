import { describe, expect, it } from "vitest";

import { nombreDeCausa, resultadoEsperado } from "./inventario-de-la-tienda";

describe("lo que dejaria una operacion", () => {
  it("entrada suma, salida resta, conteo deja lo contado", () => {
    expect(resultadoEsperado("ENTRADA", 10, 5)).toEqual({ despues: 15, error: null });
    expect(resultadoEsperado("SALIDA", 10, 4)).toEqual({ despues: 6, error: null });
    expect(resultadoEsperado("SALIDA", 10, 10)).toEqual({ despues: 0, error: null });
    expect(resultadoEsperado("CONTEO", 10, 3)).toEqual({ despues: 3, error: null });
    expect(resultadoEsperado("CONTEO", 10, 0)).toEqual({ despues: 0, error: null });
  });

  it("lo que no se puede: salida mayor que lo que hay, cero, negativos, decimales, sin control", () => {
    expect(resultadoEsperado("SALIDA", 2, 3).error).toContain("Solo hay 2");
    expect(resultadoEsperado("ENTRADA", 2, 0).error).toContain("mayor que cero");
    expect(resultadoEsperado("CONTEO", 2, -1).error).toContain("negativa");
    expect(resultadoEsperado("ENTRADA", 2, 1.5).error).toContain("enteras");
    expect(resultadoEsperado("ENTRADA", null, 3).error).toContain("empieza con un conteo");
    expect(resultadoEsperado("CONTEO", null, 3)).toEqual({ despues: 3, error: null });
    expect(resultadoEsperado("ENTRADA", 1, 1_000_001).error).toContain("no puede pasar");
  });

  it("sin cantidad todavia no hay resultado ni error", () => {
    expect(resultadoEsperado("ENTRADA", 10, null)).toEqual({ despues: null, error: null });
  });

  it("las causas se dicen en castellano", () => {
    expect(nombreDeCausa("DAMAGE")).toBe("Dano");
    expect(nombreDeCausa("PURCHASE")).toBe("Compra a un proveedor");
    expect(nombreDeCausa(null)).toBeNull();
  });
});

describe("importar existencias: lo que se manda y lo que se descarga", () => {
  it("las fechas van y vuelven en hora de Colombia", async () => {
    const { aFechaLocal, deFechaLocal } = await import("./inventario-de-la-tienda");
    expect(aFechaLocal("2026-10-29T19:06:28Z")).toBe("2026-10-29T14:06");
    expect(deFechaLocal("2026-10-29T14:06")).toBe("2026-10-29T14:06:00-05:00");
    expect(deFechaLocal("")).toBe("");
  });

  it("el mapeo: una columna de codigo, las cantidades a su destino y las decisiones de cada fila", async () => {
    const { mapeoDesde } = await import("./inventario-de-la-tienda");
    const m = mapeoDesde(
      {
        1: { papel: "CODE" },
        3: { papel: "NAME" },
        4: { papel: "LOCATION", ubicacionId: "u1" },
        5: { papel: "LOCATION", ubicacionId: null, nueva: " Bodega ", tipoNueva: "WAREHOUSE" },
        6: { papel: "IGNORE" },
      },
      "2026-10-29T14:06:00-05:00",
      true,
      { 7: null, 9: "p9" },
    );
    expect(m).toEqual({
      codeColumn: 1,
      barcodeColumn: null,
      nameColumn: 3,
      destinations: [
        { column: 4, locationId: "u1" },
        { column: 5, newLocation: "Bodega", newLocationKind: "WAREHOUSE" },
      ],
      snapshotAt: "2026-10-29T14:06:00-05:00",
      includeRecent: true,
      onlyPublished: false,
      assignments: [
        { row: 7, productId: null },
        { row: 9, productId: "p9" },
      ],
    });
  });

  it("el CSV de problemas no deja formulas para Excel y escapa comillas", async () => {
    const { campoCsv } = await import("./inventario-de-la-tienda");
    expect(campoCsv("=HYPERLINK(1)")).toBe(`"'=HYPERLINK(1)"`);
    expect(campoCsv("-1")).toBe(`"'-1"`);
    expect(campoCsv('dice "hola"')).toBe(`"dice ""hola"""`);
    expect(campoCsv(null)).toBe(`""`);
  });
});
