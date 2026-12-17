import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { inboxTime } from "@/lib/format";

/**
 * La hora de una fila de la bandeja.
 *
 * Antes se pintaba con el formato relativo -"hace 23 minutos"-, que ocupaba
 * media cabecera de la fila y empujaba el nombre hasta truncarlo. Aqui lo que
 * hace falta es ubicar el mensaje de un vistazo, como en WhatsApp.
 *
 * Todo se lee en la zona de Bogota, que va fija en el formateador: el servidor
 * corre en UTC y sin fijarla un mensaje de las 5 de la tarde se pintaba a las
 * 10 de la noche.
 */
describe("la hora de la bandeja", () => {
  // Un martes a las 3 de la tarde en Bogota (20:00 UTC).
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-09-15T20:00:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("hoy muestra la hora, de 12 y con am/pm", () => {
    // Las 13:25 en Bogota se dicen "1:25 pm": nadie de aqui lee "13:25" a la
    // primera. El sufijo va compacto porque esto se pinta en cada fila.
    expect(inboxTime("2026-09-15T18:25:00Z")).toBe("1:25 pm");
  });

  it("ayer lo dice con palabras", () => {
    expect(inboxTime("2026-09-14T18:25:00Z")).toBe("Ayer");
  });

  it("dentro de la semana, el dia ubica mejor que la fecha", () => {
    // Tres dias antes: sabado.
    expect(inboxTime("2026-09-12T18:25:00Z")).toBe("sáb");
  });

  it("mas atras, la fecha corta", () => {
    expect(inboxTime("2026-08-27T18:25:00Z")).toBe("27 ago");
  });

  it("un mensaje de la madrugada sigue siendo de hoy, no de ayer", () => {
    // 12:30 am en Bogota es 05:30 UTC del mismo dia: con la zona mal puesta,
    // esto se leia como el dia anterior.
    expect(inboxTime("2026-09-15T05:30:00Z")).toBe("12:30 am");
  });

  it("la manana es am y la tarde pm, nunca 24 horas", () => {
    expect(inboxTime("2026-09-15T14:05:00Z")).toBe("9:05 am");
    expect(inboxTime("2026-09-15T17:00:00Z")).toBe("12:00 pm");
  });
});
