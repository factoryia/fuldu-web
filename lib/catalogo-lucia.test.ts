import { describe, expect, it } from "vitest";

import {
  CREAR,
  decisionesDe,
  elegidosRepetidos,
  interrumpida,
  pestanas,
  seleccionInicial,
  terminada,
  type ImportacionLucia,
} from "@/lib/catalogo-lucia";

const base: ImportacionLucia = {
  id: "i1",
  businessId: "b1",
  empresa: "4",
  modo: "SINCRONIZACION",
  estado: "APLICANDO",
  archivo: "productos.xlsx",
  huella: "a".repeat(64),
  creadaPor: null,
  creadaEn: "2026-11-05T15:00:00Z",
  confirmadaPor: null,
  confirmadaEn: null,
  reclamadaHasta: "2026-11-05T15:02:00Z",
  terminadaEn: null,
  filasLeidas: 3,
  resumen: {},
  decisiones: null,
  resultado: null,
  error: null,
};

describe("catalogo desde Lucia: decisiones", () => {
  it("por defecto aprueba las seguras, crea los nuevos solo en sincronizacion y no acepta advertencias", () => {
    expect(seleccionInicial("SINCRONIZACION").crearNuevos).toBe(true);
    expect(seleccionInicial("CONCILIACION").crearNuevos).toBe(false);
    const s = seleccionInicial("CONCILIACION");
    expect(s.aprobarSeguras).toBe(true);
    expect(s.aceptarTodas).toBe(false);
  });

  it("todas menos: manda solo las excepciones, ordenadas", () => {
    const s = seleccionInicial("SINCRONIZACION");
    s.noAprobar.add(9);
    s.noAprobar.add(3);
    s.noCrear.add(7);
    s.aceptar.add(12);
    s.revision.set(5, "producto-x");
    s.revision.set(6, CREAR);
    const d = decisionesDe(s, "SINCRONIZACION");
    expect(d).toEqual({
      aprobarSeguras: true,
      noAprobar: [3, 9],
      vincular: { 5: "producto-x" },
      crearNuevos: true,
      noCrear: [7],
      crear: [6],
      aceptarAdvertencias: false,
      aceptar: [12],
    });
  });

  it("la conciliacion nunca pide crear, ni por las nuevas ni por las de revision", () => {
    const s = seleccionInicial("SINCRONIZACION");
    s.revision.set(6, CREAR);
    const d = decisionesDe(s, "CONCILIACION");
    expect(d.crearNuevos).toBe(false);
    expect(d.crear).toEqual([]);
  });

  it("detecta el mismo producto elegido para dos filas", () => {
    const s = seleccionInicial("SINCRONIZACION");
    s.revision.set(1, "p1");
    s.revision.set(2, "p1");
    s.revision.set(3, CREAR);
    s.revision.set(4, CREAR);
    expect(elegidosRepetidos(s)).toEqual(["p1"]);
  });
});

describe("catalogo desde Lucia: estado de la importacion", () => {
  it("aplicando con el reclamo vigente sigue; vencido es interrumpida", () => {
    const antes = Date.parse("2026-11-05T15:01:00Z");
    const despues = Date.parse("2026-11-05T15:05:00Z");
    expect(terminada(base, antes)).toBe(false);
    expect(interrumpida(base, despues)).toBe(true);
    expect(terminada(base, despues)).toBe(true);
    expect(terminada({ ...base, estado: "APLICADA" }, antes)).toBe(true);
  });

  it("las pestanas van en orden de decision y sin las vacias", () => {
    expect(pestanas({ ERROR: 2, YA_VINCULADA: 10, REVISION: 0, SEGURA_CODIGO: 4, leidas: 16 })).toEqual([
      { clase: "SEGURA_CODIGO", cuantas: 4 },
      { clase: "YA_VINCULADA", cuantas: 10 },
      { clase: "ERROR", cuantas: 2 },
    ]);
  });
});
