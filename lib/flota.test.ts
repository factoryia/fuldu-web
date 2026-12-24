import { describe, expect, it } from "vitest";

import { cuando, fechaCorta, reemplazados } from "@/lib/flota";
import type { DocumentoDeFlota } from "@/types";

const doc = (id: string, etiqueta: string, vence: string | null): DocumentoDeFlota => ({
  id, tipo: "SOAT", etiqueta, numero: null, entidad: null, expedido: null, vence, archivoNombre: null, conArchivo: false,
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
});
