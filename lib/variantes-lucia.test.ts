import { describe, expect, it } from "vitest";

import {
  agregadoDesde,
  etiquetaDeVariante,
  existenciasEnLinea,
  repartosDesde,
  separacionDesde,
} from "@/lib/variantes-lucia";

const linea = (luciaId: number, cambios: Partial<Parameters<typeof separacionDesde>[1][number]> = {}) => ({
  empresa: "4",
  luciaId,
  incluir: true,
  accion: "CREAR" as const,
  producto: null,
  tipo: "TONO" as const,
  nombre: "",
  valor: ` 0${luciaId - 100} `,
  ...cambios,
});

describe("variantes desde Lucia", () => {
  it("solo manda las referencias incluidas, con su atributo limpio", () => {
    const s = separacionDesde("g", [linea(101), linea(102, { incluir: false }), linea(103)], "RETIRAR", null, true);
    expect(s.variantes.map((v) => v.luciaId)).toEqual([101, 103]);
    expect(s.variantes[0]).toMatchObject({ accion: "CREAR", producto: null, tipo: "TONO", nombre: null, valor: "01" });
    expect(s.varianteDelGenerico).toBeNull();
    expect(s.publicar).toBe(true);
  });

  it("si el generico es una de las variantes, esa referencia se asocia al generico", () => {
    const s = separacionDesde("g", [linea(101), linea(102)], "COMO_VARIANTE", 101, false);
    expect(s.varianteDelGenerico).toBe(101);
    expect(s.variantes[0]).toMatchObject({ accion: "ASOCIAR", producto: "g" });
    expect(s.variantes[1]).toMatchObject({ accion: "CREAR", producto: null });
  });

  it("asociar lleva el producto; otro atributo lleva su nombre", () => {
    const s = separacionDesde(
      "g",
      [linea(101, { accion: "ASOCIAR", producto: "p" }), linea(102, { tipo: "OTRO", nombre: " Aroma ", valor: "Coco" })],
      "RETIRAR",
      null,
      false,
    );
    expect(s.variantes[0].producto).toBe("p");
    expect(s.variantes[1]).toMatchObject({ tipo: "OTRO", nombre: "Aroma", valor: "Coco" });
  });

  it("el reparto solo lleva cantidades positivas de la matriz ubicacion x variante", () => {
    expect(repartosDesde({ "u1|v1": "3", "u1|v2": "0", "u2|v1": "", "u2|v2": "-1", "u3|v1": "x", "u4|v2": "2" })).toEqual(
      [
        { ubicacion: "u1", variante: "v1", unidades: 3 },
        { ubicacion: "u4", variante: "v2", unidades: 2 },
      ],
    );
  });

  it("la etiqueta de una variante dice tono o color y despues la medida; si no, su nombre", () => {
    expect(etiquetaDeVariante([{ nombre: "Tamaño", valor: "30 ml" }, { nombre: "Tono", valor: "02" }], "Base")).toBe(
      "02 · 30 ml",
    );
    expect(etiquetaDeVariante([{ nombre: "Talla", valor: "M" }], "Chaleco")).toBe("M");
    expect(etiquetaDeVariante([], "Shampoo")).toBe("Shampoo");
    expect(existenciasEnLinea([
      { ubicacion: "a", nombre: "Principal", unidades: 5 },
      { ubicacion: "b", nombre: "Bodega", unidades: 0 },
    ])).toBe("Principal 5");
  });

  it("cierre 3.1: agregar a un grupo manda la referencia y el atributo limpios; asociar no publica ni crea", () => {
    const base = { empresa: " 4 ", luciaId: 404, producto: "p-1", tipo: "TONO" as const, nombre: "x", valor: " 04 " };
    expect(agregadoDesde("lula", { ...base, accion: "CREAR" }, true)).toEqual({
      grupo: "lula",
      variante: { empresa: "4", luciaId: 404, accion: "CREAR", producto: null, tipo: "TONO", nombre: null, valor: "04" },
      publicar: true,
    });
    const asociar = agregadoDesde("lula", { ...base, accion: "ASOCIAR" }, true);
    expect(asociar.variante.producto).toBe("p-1");
    expect(asociar.publicar).toBe(false);
    expect(agregadoDesde("lula", { ...base, accion: "CREAR", tipo: "OTRO", nombre: " Aroma " }, false).variante.nombre)
      .toBe("Aroma");
  });
});
