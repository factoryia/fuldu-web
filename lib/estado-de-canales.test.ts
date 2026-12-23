import { describe, expect, it } from "vitest";

import { estadoDelCanal, faltaWhatsapp } from "./estado-de-canales";

describe("faltaWhatsapp", () => {
  it("falta sin canales o solo con otros", () => {
    expect(faltaWhatsapp([])).toBe(true);
    expect(faltaWhatsapp([{ provider: "INSTAGRAM" }, { provider: "EMAIL" }])).toBe(true);
  });

  it("no falta con Meta ni con YCloud", () => {
    expect(faltaWhatsapp([{ provider: "META" }])).toBe(false);
    expect(faltaWhatsapp([{ provider: "YCLOUD" }])).toBe(false);
  });

  it("si no se pudieron leer los canales, no se avisa", () => {
    expect(faltaWhatsapp(null)).toBe(false);
    expect(faltaWhatsapp(undefined)).toBe(false);
  });
});

describe("estadoDelCanal", () => {
  it("distingue sin conectar, conectado y vencido", () => {
    expect(estadoDelCanal([], ["META", "YCLOUD"])).toBe("sin-conectar");
    expect(estadoDelCanal([{ provider: "YCLOUD" }], ["META", "YCLOUD"])).toBe("conectado");
    expect(
      estadoDelCanal([{ provider: "FACEBOOK" }, { provider: "FACEBOOK", tokenVencido: true }], ["FACEBOOK"]),
    ).toBe("reconectar");
  });
});
