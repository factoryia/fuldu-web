import { describe, expect, it } from "vitest";

import { horasDelFormulario, plazoInicial } from "./context-reset-campos";

describe("horasDelFormulario", () => {
  it("los plazos sugeridos son horas", () => {
    expect(horasDelFormulario("12", "", "hours")).toBe(12);
    expect(horasDelFormulario("72", "999", "days")).toBe(72);
  });

  it("personalizado en dias se multiplica por 24", () => {
    expect(horasDelFormulario("custom", "3", "days")).toBe(72);
    expect(horasDelFormulario("custom", " 90 ", "days")).toBe(2160);
  });

  it("personalizado en horas va tal cual", () => {
    expect(horasDelFormulario("custom", "5", "hours")).toBe(5);
  });

  it.each([["0"], [""], ["1.5"], ["-1"], ["x"]])("personalizado %s no es un plazo", (cantidad) => {
    expect(horasDelFormulario("custom", cantidad, "hours")).toBeNaN();
  });

  it("un plazo fuera de los sugeridos no vale", () => {
    expect(horasDelFormulario("13", "", "hours")).toBeNaN();
    expect(horasDelFormulario("", "", "hours")).toBeNaN();
  });
});

describe("plazoInicial", () => {
  it("un sugerido se elige en el selector", () => {
    expect(plazoInicial(48)).toEqual({ plazo: "48", cantidad: 48, unidad: "hours" });
  });

  it("dias exactos se muestran en dias", () => {
    expect(plazoInicial(168)).toEqual({ plazo: "custom", cantidad: 7, unidad: "days" });
  });

  it("horas sueltas se muestran en horas", () => {
    expect(plazoInicial(30)).toEqual({ plazo: "custom", cantidad: 30, unidad: "hours" });
    expect(plazoInicial(6)).toEqual({ plazo: "custom", cantidad: 6, unidad: "hours" });
  });
});
