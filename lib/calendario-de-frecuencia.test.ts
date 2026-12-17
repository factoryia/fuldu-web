import { describe, expect, it } from "vitest";

import { calendario, entregasEntre } from "./calendario-de-frecuencia";
import type { InsumoDelMaestro } from "@/types";

const item = (nombre: string, frecuenciaDias: number | null, fechaBase: string | null, cantidad = 1): InsumoDelMaestro => ({
  id: nombre, nombre, seccion: null, origen: "PLANTA", modalidad: "FRECUENCIA", unidad: "Unidad", unidadBodega: null,
  factor: null, maxAaa: null, minAaa: null, maxAa: null, minAa: null, maxA: null, minA: null,
  cantidadPorEntrega: cantidad, frecuenciaDias, fechaBase, posRef: null, nota: null, habilitado: true, orden: 0,
});

describe("Calendario de frecuencia (igual que el servidor)", () => {
  it("mensual: el hipoclorito desde el 2 nov toca el lunes 30 nov", () => {
    expect(entregasEntre(item("H", 30, "2026-11-02"), "2026-11-30", "2026-12-06")).toEqual(["2026-11-30"]);
    expect(entregasEntre(item("H", 30, "2026-11-02"), "2026-11-23", "2026-11-29")).toEqual([]);
  });

  it("anual: el amonio desde el 29 dic 2025 toca el lunes 28 dic 2026", () => {
    expect(entregasEntre(item("A", 365, "2025-12-29"), "2026-11-09", "2028-01-01")[0]).toBe("2026-12-28");
  });

  it("cada 4 dias: la semana del 30 nov tiene dos entregas", () => {
    expect(entregasEntre(item("T", 4, "2026-11-23"), "2026-11-30", "2026-12-06")).toEqual(["2026-11-30", "2026-11-30"]);
  });

  it("arma las semanas de pedido desde hoy con lo que entra en cada una", () => {
    const c = calendario(
      [item("Ácido peracético", 21, "2026-10-12"), item("Traperos", 30, "2026-10-26", 2), item("Sin fecha", null, null)],
      "2026-11-11",
      3,
    );
    expect(c.map((s) => s.pedido)).toEqual(["2026-11-15", "2026-11-22", "2026-11-29"]);
    expect(c[0]!.insumos).toEqual([]);
    expect(c[1]!.insumos).toEqual([
      { nombre: "Ácido peracético", entregas: 1, cantidad: 1, unidad: "Unidad" },
      { nombre: "Traperos", entregas: 1, cantidad: 2, unidad: "Unidad" },
    ]);
  });
});
