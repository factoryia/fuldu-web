import { describe, expect, it } from "vitest";

import { porcentaje, textoDePuntos, textoDeVariacion, variacion } from "./indicadores";

describe("indicadores", () => {
  it("la variacion no inventa un porcentaje sobre cero", () => {
    expect(variacion(150, 100)).toBe(50);
    expect(variacion(50, 100)).toBe(-50);
    expect(variacion(10, 0)).toBeNull();
  });

  it("pone la variacion en palabras", () => {
    expect(textoDeVariacion(12)).toBe("+12 %");
    expect(textoDeVariacion(-5)).toBe("-5 %");
    expect(textoDeVariacion(0)).toBe("igual");
    expect(textoDeVariacion(null)).toBeNull();
  });

  it("una tasa sin dato es una raya, no un cero", () => {
    expect(porcentaje(0.256)).toBe("26 %");
    expect(porcentaje(0)).toBe("0 %");
    expect(porcentaje(null)).toBe("—");
  });

  it("compara dos tasas en puntos", () => {
    expect(textoDePuntos(0.3, 0.26)).toBe("+4 pts");
    expect(textoDePuntos(0.2, 0.25)).toBe("-5 pts");
    expect(textoDePuntos(0.2, 0.2)).toBe("igual");
    expect(textoDePuntos(0.2, null)).toBeNull();
  });
});
