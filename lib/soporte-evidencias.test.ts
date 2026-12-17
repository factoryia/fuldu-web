import { describe, expect, it } from "vitest";

import {
  EVIDENCIA_ACCEPT,
  EVIDENCIA_MAX_BYTES,
  EVIDENCIA_MAX_IMAGENES,
  problemaDeLaImagen,
  problemaDeLasEvidencias,
  problemaDelConjunto,
  tamanoLegible,
} from "./soporte-evidencias";

const MB = 1024 * 1024;

function archivo(name: string, type: string, size = 2048) {
  return { name, type, size };
}

describe("una imagen suelta", () => {
  it("acepta JPG, PNG, GIF y WEBP", () => {
    for (const [nombre, tipo] of [
      ["foto.jpg", "image/jpeg"],
      ["foto.JPEG", "image/jpeg"],
      ["captura.png", "image/png"],
      ["animacion.gif", "image/gif"],
      ["movil.webp", "image/webp"],
    ]) {
      expect(problemaDeLaImagen(archivo(nombre, tipo))).toBeNull();
    }
  });

  it("sin tipo del navegador, basta con la extension", () => {
    expect(problemaDeLaImagen(archivo("captura.png", ""))).toBeNull();
    expect(problemaDeLaImagen(archivo("captura.png", "application/octet-stream"))).toBeNull();
  });

  it("rechaza lo que no es una imagen admitida, con su nombre", () => {
    for (const [nombre, tipo] of [
      ["factura.pdf", "application/pdf"],
      ["logo.svg", "image/svg+xml"],
      ["iphone.heic", "image/heic"],
      ["sin-extension", "image/png"],
    ]) {
      const problema = problemaDeLaImagen(archivo(nombre, tipo));
      expect(problema).toContain(nombre);
      expect(problema).toContain("no es una imagen admitida");
    }
  });

  it("rechaza un nombre que dice PNG con un tipo que dice otra cosa", () => {
    expect(problemaDeLaImagen(archivo("foto.png", "image/jpeg"))).toContain("no es una imagen admitida");
  });

  it("una imagen vacia no vale", () => {
    expect(problemaDeLaImagen(archivo("captura.png", "image/png", 0))).toContain("vacia");
  });

  it("justo 10 MB vale; un byte mas, no", () => {
    expect(EVIDENCIA_MAX_BYTES).toBe(10 * MB);
    expect(problemaDeLaImagen(archivo("grande.png", "image/png", 10 * MB))).toBeNull();
    expect(problemaDeLaImagen(archivo("enorme.png", "image/png", 10 * MB + 1))).toContain("10 MB");
  });
});

describe("el conjunto", () => {
  it("hasta 10 imagenes; la undecima no", () => {
    expect(EVIDENCIA_MAX_IMAGENES).toBe(10);
    const diez = Array.from({ length: 10 }, (_, i) => archivo(`img-${i}.png`, "image/png"));
    expect(problemaDelConjunto(diez)).toBeNull();
    expect(problemaDelConjunto([...diez, archivo("una-mas.png", "image/png")])).toContain("hasta 10");
  });

  it("entre todas no pasan de 10 MB", () => {
    const dos = [archivo("a.png", "image/png", 6 * MB), archivo("b.png", "image/png", 6 * MB)];
    expect(problemaDelConjunto(dos)).toContain("Entre todas");
  });

  it("cuenta primero lo de cada imagen y despues lo del conjunto", () => {
    const lista = [
      archivo("a.png", "image/png", 6 * MB),
      archivo("factura.pdf", "application/pdf"),
      archivo("b.png", "image/png", 6 * MB),
    ];
    expect(problemaDeLasEvidencias(lista)).toContain("factura.pdf");
    expect(problemaDeLasEvidencias([])).toBeNull();
  });
});

describe("lo que se ensena", () => {
  it("el selector solo ofrece los cuatro formatos", () => {
    expect(EVIDENCIA_ACCEPT).toBe("image/jpeg,image/png,image/gif,image/webp");
  });

  it("el peso se lee sin cuentas", () => {
    expect(tamanoLegible(512)).toBe("512 B");
    expect(tamanoLegible(840 * 1024)).toBe("840 KB");
    expect(tamanoLegible(2.4 * MB)).toBe("2,4 MB");
    expect(tamanoLegible(10 * MB)).toBe("10 MB");
    expect(tamanoLegible(1.96 * MB)).toBe("2 MB");
  });
});
