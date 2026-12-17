import { describe, expect, it } from "vitest";

import { tienePrecio } from "./eventos-condicion";

describe("EVT-08 la condicion de entrada no lleva precios", () => {
  it("detecta valores en plata", () => {
    for (const t of ["La entrada cuesta $25.000", "Entrada 25.000", "25 mil", "30k", "20000 pesos", "50.000 COP"]) {
      expect(tienePrecio(t), t).toBe(true);
    }
  });

  it("deja pasar requisitos sin plata", () => {
    for (const t of [
      "No se toman reservas y es obligatorio asistir disfrazado.",
      "Mayores de 18 años",
      "Entrada libre",
      "Desde las 7 pm, por orden de llegada",
      "",
    ]) {
      expect(tienePrecio(t), t).toBe(false);
    }
  });
});
