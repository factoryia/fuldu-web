import { describe, expect, it } from "vitest";

import { cantidad, duracion, unidadCorta } from "./inventario";

describe("unidades", () => {
  it("dice las del POS cortas", () => {
    expect(unidadCorta("UNIDADES")).toBe("und");
    expect(unidadCorta("GRAMOS")).toBe("g");
    expect(unidadCorta("KILO")).toBe("kg");
    expect(unidadCorta(null)).toBe("und");
  });

  it("pasa los gramos a kilos desde mil", () => {
    expect(cantidad(6100, "GRAMOS")).toBe("6,1 kg");
    expect(cantidad(250, "GRAMOS")).toBe("250 g");
    expect(cantidad(12, "UNIDADES")).toBe("12 und");
  });

  it("dice la duracion como se habla", () => {
    expect(duracion(0)).toBe("agotado");
    expect(duracion(0.5)).toBe("menos de 1 día");
    expect(duracion(1.4)).toBe("1 día");
    expect(duracion(12.9)).toBe("12 días");
  });
});
