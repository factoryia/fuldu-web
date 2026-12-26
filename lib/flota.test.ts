import { describe, expect, it } from "vitest";

import { cuando, fechaCorta, hoyEnColombia, reemplazados, vigencia } from "@/lib/flota";
import type { DocumentoDeFlota } from "@/types";

const doc = (id: string, etiqueta: string, vence: string | null): DocumentoDeFlota => ({
  id, tipo: "SOAT", etiqueta, numero: null, entidad: null, expedido: null, vence, archivoNombre: null, conArchivo: false,
  duenoId: "1", cobertura: null, notas: null, categoriasLicencia: [], categoria: null,
});

describe("flota", () => {
  it("dice cuando vence", () => {
    expect([-3, -1, 0, 1, 12, null].map((dias) => cuando({ dias }))).toEqual([
      "Venció hace 3 días", "Venció hace 1 día", "Vence hoy", "Vence en 1 día", "Vence en 12 días", "Falta",
    ]);
  });

  it("la fecha no se corre un dia por la zona horaria", () => {
    expect(fechaCorta("2027-01-01")).toMatch(/^1\D.*2027$/);
  });

  it("solo el que vence mas tarde queda como vigente, en cualquier orden", () => {
    const a = doc("a", "SOAT", "2026-01-10");
    const b = doc("b", "SOAT", "2027-01-10");
    const otros = [doc("c", "Extintor", "2026-02-01"), doc("d", "Licencia de tránsito", null)];
    expect([...reemplazados([a, b, ...otros])]).toEqual(["a"]);
    expect([...reemplazados([...otros, b, a])]).toEqual(["a"]);
  });

  it("hoy es el de Colombia aunque en UTC ya sea manana", () => {
    expect(hoyEnColombia(new Date("2026-12-27T03:00:00Z"))).toBe("2026-12-26");
  });

  it("la vigencia sale del que vence mas tarde, con los mismos 30 dias del backend", () => {
    const nivel = (vence: string | null) => vigencia([doc("a", "SOAT", "2020-01-01"), doc("b", "SOAT", vence)], "SOAT", "2026-12-26").nivel;
    expect(["2026-12-25", "2026-12-26", "2027-01-25", "2027-01-26"].map(nivel)).toEqual(["VENCIDO", "POR_VENCER", "POR_VENCER", "AL_DIA"]);
    expect(vigencia([], "SOAT", "2026-12-26").nivel).toBe("FALTA");
    expect(vigencia([], "CEDULA", "2026-12-26").nivel).toBe("SIN_CARGAR");
    expect(vigencia([doc("a", "SOAT", null)], "SOAT", "2026-12-26").nivel).toBe("SIN_FECHA");
  });

  it("a un particular no le aplican polizas ni tarjeta de operacion, pero si el SOAT", () => {
    const de = (tipo: Parameters<typeof vigencia>[1]) => vigencia([], tipo, "2026-12-26", "PARTICULAR").nivel;
    expect([de("TARJETA_OPERACION"), de("POLIZA_CONTRACTUAL"), de("SOAT")]).toEqual(["NO_APLICA", "NO_APLICA", "FALTA"]);
  });
});
