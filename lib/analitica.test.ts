import { describe, expect, it } from "vitest";

import {
  GRUPOS,
  GRUPOS_QUE_LE_TOCABAN,
  avisoDeCaptura,
  fechaYHora,
  formatMicroUsd,
  milisegundos,
  nombreDeCanalDeVenta,
  nombreDeGrupo,
  nombreDeMotivo,
  nombreDeOrigen,
  nombresDeCanales,
  porcentaje,
} from "./analitica";

describe("formatos de la analitica", () => {
  it("la fecha y hora no lleva espacios finos: sale igual en el servidor y en el navegador", () => {
    const texto = fechaYHora("2026-11-18T19:25:00Z");
    expect(texto).not.toMatch(/[\u202f\u00a0]/);
    expect(texto).toContain("2:25");
  });

  it("un porcentaje sin dato es una raya, no un cero", () => {
    expect(porcentaje(null)).toBe("—");
    expect(porcentaje(undefined)).toBe("—");
    expect(porcentaje(Number.NaN)).toBe("—");
    expect(porcentaje(0)).toBe("0 %");
    expect(porcentaje(0.5)).toBe("50 %");
    expect(porcentaje(0.0567)).toBe("5,7 %");
    expect(porcentaje(1)).toBe("100 %");
  });

  it("los costos de IA en dolares, con decimales que se vean", () => {
    expect(formatMicroUsd(null)).toBe("—");
    expect(formatMicroUsd(0)).toBe("US$0,00");
    expect(formatMicroUsd(1_234)).toBe("US$0,0012");
    expect(formatMicroUsd(2_500_000)).toBe("US$2,50");
  });

  it("los milisegundos de las herramientas", () => {
    expect(milisegundos(null)).toBe("—");
    expect(milisegundos(850)).toBe("850 ms");
    expect(milisegundos(2300)).toBe("2,3 s");
  });

  it("dice desde cuando hay datos solo si empiezan dentro del periodo, en dia de Colombia", () => {
    expect(avisoDeCaptura(null, "2026-10-08", "atenciones")).toBe("Todavia no hay datos de atenciones.");
    expect(avisoDeCaptura("2026-10-01T00:00:00Z", "2026-10-08", "atenciones")).toBeNull();
    // 00:30 UTC del 8 son las 19:30 del 7 en Colombia: el periodo esta medido entero.
    expect(avisoDeCaptura("2026-10-08T00:30:00Z", "2026-10-08", "atenciones")).toBeNull();
    expect(avisoDeCaptura("2026-10-30T15:00:00Z", "2026-10-08", "atenciones")).toContain("30 oct");
  });
});

describe("nombres", () => {
  it("cada grupo tiene nombre y los que le tocaban son los del backend", () => {
    expect(GRUPOS).toHaveLength(12);
    expect(nombreDeGrupo("CONTESTADA")).toBe("Contestadas");
    expect(nombreDeGrupo("DESCONOCIDO")).toBe("DESCONOCIDO");
    expect(GRUPOS_QUE_LE_TOCABAN).toEqual(["CONTESTADA", "SIN_CUPO", "FALLO", "INTERRUMPIDA", "VENCIDA", "SIN_MOTIVO"]);
  });

  it("un motivo o un origen que falta se dice, y uno desconocido sale tal cual", () => {
    expect(nombreDeMotivo(null)).toBe("Sin motivo anotado");
    expect(nombreDeMotivo("NEWER_MESSAGE")).toBe("Llego otro mensaje despues");
    expect(nombreDeMotivo("NUEVO")).toBe("NUEVO");
    expect(nombreDeOrigen(null)).toBe("Sin dato de quien lo escribio");
    expect(nombreDeOrigen("BUSINESS_APP_ECHO")).toBe("Equipo desde el celular");
  });

  it("los canales repetidos se numeran", () => {
    expect(
      nombresDeCanales([
        { id: "a", provider: "META" },
        { id: "b", provider: "INSTAGRAM" },
        { id: "c", provider: "META" },
      ]),
    ).toEqual([
      { id: "a", nombre: "WhatsApp 1" },
      { id: "b", nombre: "Instagram" },
      { id: "c", nombre: "WhatsApp 2" },
    ]);
  });

  it("el canal de una venta del chat lleva su proveedor", () => {
    expect(nombreDeCanalDeVenta("CHAT", "INSTAGRAM")).toBe("Chat · Instagram");
    expect(nombreDeCanalDeVenta("STORE", null)).toBe("Tienda");
    expect(nombreDeCanalDeVenta(null, null)).toBe("Sin dato de origen");
  });
});
