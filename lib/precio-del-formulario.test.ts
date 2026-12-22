import { describe, expect, it } from "vitest";

import { centavos } from "./precio-del-formulario";

describe("centavos", () => {
  it("lee los miles con punto o coma como pesos enteros", () => {
    expect(centavos("$50.000")).toBe(5_000_000);
    expect(centavos("50.000")).toBe(5_000_000);
    expect(centavos("50000")).toBe(5_000_000);
    expect(centavos("50,000")).toBe(5_000_000);
    expect(centavos("1.250.000")).toBe(125_000_000);
  });

  it("lee los centavos tras la coma, como los muestra el formulario", () => {
    expect(centavos("23.529,41")).toBe(2_352_941);
    expect(centavos("$ 23.529,41")).toBe(2_352_941);
    expect(centavos("23529,41")).toBe(2_352_941);
    expect(centavos("23529.41")).toBe(2_352_941);
    expect(centavos("23.529,4")).toBe(2_352_940);
  });

  it("guardar sin tocar deja el mismo valor", () => {
    const enPantalla = (cents: number) => new Intl.NumberFormat("es-CO").format(cents / 100);
    for (const cents of [2_352_941, 2_352_940, 2_352_900, 5_000_000, 99, 1]) {
      expect(centavos(enPantalla(cents))).toBe(cents);
    }
  });

  it("vacio es sin valor y lo ilegible es invalido", () => {
    expect(centavos("")).toBeNull();
    expect(centavos("  ")).toBeNull();
    expect(centavos("abc")).toBe("invalido");
    expect(centavos("$")).toBe("invalido");
  });
});
