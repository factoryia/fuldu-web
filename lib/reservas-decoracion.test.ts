import { describe, expect, it } from "vitest";

import { aCentavos, elementos, fechaYHoraLocales, pesos } from "./reservas-decoracion";

describe("reservas-decoracion", () => {
  it("escribe pesos con punto de miles", () => {
    expect(pesos(40_000_000)).toBe("$400.000");
    expect(pesos(19_775_000)).toBe("$197.750");
    expect(pesos(null)).toBe("");
  });

  it("lee el precio como lo escribe la gente", () => {
    expect(aCentavos("400.000")).toBe(40_000_000);
    expect(aCentavos("$ 400000")).toBe(40_000_000);
    expect(aCentavos("")).toBeNull();
    expect(aCentavos("gratis")).toBeNull();
  });

  it("un elemento por linea, sin viñetas ni lineas vacias", () => {
    expect(elementos("• Velas\n\n- Pétalos\n✔️ Letrero Te amo\n  ")).toEqual(["Velas", "Pétalos", "Letrero Te amo"]);
  });

  it("separa el dia y la hora locales", () => {
    const iso = new Date(2026, 9, 31, 20, 5).toISOString();
    expect(fechaYHoraLocales(iso)).toEqual({ fecha: "2026-10-31", hora: "20:05" });
  });
});
