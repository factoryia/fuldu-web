import { describe, expect, it } from "vitest";

import { limpiarDocumento, problemaDelDocumento } from "./documento-del-titular";

describe("ONB-01 documento del titular", () => {
  it("la cedula: solo numeros, de 5 a 10; los puntos y espacios se quitan", () => {
    expect(limpiarDocumento(" 1.020.304.050 ")).toBe("1020304050");
    expect(problemaDelDocumento("NATURAL", "1020304050")).toBeNull();
    expect(problemaDelDocumento("NATURAL", "12345")).toBeNull();
    expect(problemaDelDocumento("NATURAL", "abcde")).not.toBeNull();
    expect(problemaDelDocumento("NATURAL", "1234")).not.toBeNull();
    expect(problemaDelDocumento("NATURAL", "10203040-5")).not.toBeNull();
    expect(problemaDelDocumento("NATURAL", "")).toBe("Obligatorio");
  });

  it("el NIT: 9 numeros con o sin digito de verificacion", () => {
    expect(problemaDelDocumento("COMPANY", "900123456-7")).toBeNull();
    expect(problemaDelDocumento("COMPANY", "900123456")).toBeNull();
    expect(problemaDelDocumento("COMPANY", limpiarDocumento("900.123.456-7"))).toBeNull();
    expect(problemaDelDocumento("COMPANY", "900123456-77")).not.toBeNull();
    expect(problemaDelDocumento("COMPANY", "NIT900123")).not.toBeNull();
  });
});
