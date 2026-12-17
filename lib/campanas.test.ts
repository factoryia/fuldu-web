import { describe, expect, it } from "vitest";

import {
  cuando,
  dentroDelLimite,
  duracionLegible,
  empiezaEnseguida,
  esProgramada,
  etiquetaDeSituacion,
  horarioLegible,
  inicioDelEnvio,
  instanteEn,
  problemaDeLaFranja,
  problemaDeLasVariables,
  progreso,
  situacionLegible,
  texto,
  MOTIVO,
  variablesIniciales,
  vistaPreviaLocal,
} from "./campanas";
import type { CampaignSchedule } from "@/types";

const LEY: CampaignSchedule = {
  days: [
    { day: "MONDAY", from: "07:00", to: "19:00" },
    { day: "TUESDAY", from: "07:00", to: "19:00" },
    { day: "WEDNESDAY", from: "07:00", to: "19:00" },
    { day: "THURSDAY", from: "07:00", to: "19:00" },
    { day: "FRIDAY", from: "07:00", to: "19:00" },
    { day: "SATURDAY", from: "08:00", to: "15:00" },
  ],
  skipHolidays: true,
  timeZone: "America/Bogota",
};

describe("horario", () => {
  it("agrupa los dias seguidos con la misma franja y dice los festivos", () => {
    expect(horarioLegible(LEY)).toEqual(["Lunes a viernes, 07:00 a 19:00", "Sabado, 08:00 a 15:00", "Sin festivos"]);
  });

  it("dos dias seguidos van con 'y'; los sueltos, aparte", () => {
    expect(
      horarioLegible({
        days: [
          { day: "MONDAY", from: "08:00", to: "12:00" },
          { day: "TUESDAY", from: "08:00", to: "12:00" },
          { day: "THURSDAY", from: "08:00", to: "12:00" },
        ],
        skipHolidays: false,
        timeZone: "America/Bogota",
      }),
    ).toEqual(["Lunes y martes, 08:00 a 12:00", "Jueves, 08:00 a 12:00", "Tambien en festivos"]);
  });

  it("una franja al reves o mal escrita, y el limite de la plataforma por dia", () => {
    expect(problemaDeLaFranja("19:00", "07:00")).not.toBeNull();
    expect(problemaDeLaFranja("7", "19:00")).not.toBeNull();
    expect(problemaDeLaFranja("07:00", "19:00")).toBeNull();
    expect(dentroDelLimite("MONDAY", "07:00", "19:00", LEY)).toBe(true);
    expect(dentroDelLimite("MONDAY", "06:00", "19:00", LEY)).toBe(false);
    expect(dentroDelLimite("SATURDAY", "08:00", "16:00", LEY)).toBe(false);
    expect(dentroDelLimite("SUNDAY", "09:00", "10:00", LEY)).toBe(false);
  });
});

describe("momentos en la zona de la campana", () => {
  it("una hora de Bogota es su instante, sin la zona del navegador", () => {
    expect(instanteEn("2026-10-24", "08:00", "America/Bogota")).toBe("2026-10-24T13:00:00.000Z");
    expect(instanteEn("2026-10-24", "23:30", "America/Bogota")).toBe("2026-10-25T04:30:00.000Z");
    expect(instanteEn("2026-07-01", "08:00", "Europe/Madrid")).toBe("2026-07-01T06:00:00.000Z");
  });

  it("se lee en la zona dicha: las 00:30Z del viernes son el jueves 7:30 p. m. en Bogota", () => {
    const t = cuando("2026-10-23T00:30:00Z", "America/Bogota");
    expect(t).toContain("jue");
    expect(t).toContain("22");
    expect(t).toContain("7:30");
  });

  it("la duracion en palabras", () => {
    expect(duracionLegible("2026-10-22T15:00:00Z", "2026-10-22T15:15:00Z")).toBe("unos 15 minutos");
    expect(duracionLegible("2026-10-22T15:00:00Z", "2026-10-22T17:10:00Z")).toBe("unas 2 horas");
    expect(duracionLegible(null, null)).toBe("");
  });
});

describe("variables", () => {
  it("abre con {{1}} = nombre del contacto y respaldo; las demas fijas y vacias", () => {
    expect(variablesIniciales(2)).toEqual([
      { position: 1, source: "CONTACT_NAME", value: "cliente" },
      { position: 2, source: "FIXED", value: "" },
    ]);
  });

  it("sin texto o con mas de 200 caracteres no vale", () => {
    expect(problemaDeLasVariables([{ position: 1, source: "FIXED", value: " " }])).toBe("Escribe el texto de {{1}}");
    expect(problemaDeLasVariables([{ position: 1, source: "CONTACT_NAME", value: "" }])).toContain("no tiene nombre");
    expect(problemaDeLasVariables([{ position: 1, source: "FIXED", value: "x".repeat(201) }])).toContain("200");
    expect(problemaDeLasVariables(variablesIniciales(1))).toBeNull();
  });

  it("la vista previa local pone un nombre de ejemplo y deja la variable sin texto como esta", () => {
    expect(
      vistaPreviaLocal("Hola {{1}}, tu {{ 2 }}", [
        { position: 1, source: "CONTACT_NAME", value: "cliente" },
        { position: 2, source: "FIXED", value: "" },
      ]),
    ).toBe("Hola Laura, tu {{ 2 }}");
  });
});

describe("progreso y textos", () => {
  it("cuenta lo que ya no cambia y separa lo de Meta", () => {
    const p = progreso({
      recipientsTotal: 10,
      counts: {
        byStatus: { ACCEPTED: 5, REJECTED: 1, AMBIGUOUS: 1, SKIPPED: 1, PENDING: 2 },
        skippedByReason: {},
        byProviderStatus: { DELIVERED: 3, READ: 1, FAILED: 1 },
      },
    });
    expect(p).toMatchObject({ enCola: 2, enviados: 5, entregados: 4, leidos: 1, fallidos: 1, porcentaje: 80 });
  });

  it("un codigo sin texto se ensena tal cual, sin inventarle un significado", () => {
    expect(texto(MOTIVO, "EXCLUSION_VIGENTE")).toBe("Pidio no recibir estos mensajes");
    expect(texto(MOTIVO, "ALGO_NUEVO")).toBe("ALGO_NUEVO");
  });

  it("la situacion dice cuando sigue", () => {
    const settings = { schedule: LEY, messagesPerMinute: 30, contactGapDays: 3 };
    const fechas = { notBefore: "2026-10-22T15:00:00Z", createdAt: "2026-10-22T15:00:00Z" };
    expect(
      situacionLegible({ situation: "ESPERANDO_HORARIO", nextAt: "2026-10-26T12:00:00Z", settings, ...fechas }),
    ).toContain("lun");
    expect(situacionLegible({ situation: "ENVIANDO", nextAt: null, settings, ...fechas })).toBe(
      "Enviando, 30 por minuto como mucho",
    );
    expect(situacionLegible({ situation: "ENVIOS_APAGADOS", nextAt: null, settings, ...fechas })).toContain(
      "apagados",
    );
  });

  describe("envio unico", () => {
    const settings = { schedule: LEY, messagesPerMinute: 30, contactGapDays: 3 };
    const AHORA = new Date("2026-10-22T15:00:05Z");
    // Confirmada a las 10:00 de Bogota sin programar: not_before es la hora de confirmar.
    const unica = { notBefore: "2026-10-22T15:00:00.120Z", createdAt: "2026-10-22T15:00:00.123Z" };
    // De antes del envio unico: programada para el sabado.
    const programada = { notBefore: "2026-10-24T13:00:00Z", createdAt: "2026-10-22T15:00:00Z" };

    it("se reconoce una campana programada por su not_before posterior a la confirmacion", () => {
      expect(esProgramada(unica)).toBe(false);
      expect(esProgramada(programada)).toBe(true);
    });

    it("la que aun no empezo esta Por empezar; la programada de antes sigue diciendo Programada", () => {
      expect(etiquetaDeSituacion({ situation: "PROGRAMADA", ...unica })).toBe("Por empezar");
      expect(etiquetaDeSituacion({ situation: "PROGRAMADA", ...programada })).toBe("Programada");
      expect(etiquetaDeSituacion({ situation: "ENVIANDO", ...unica })).toBe("Enviando");
    });

    it("cuando empieza: en unos segundos, o cuando abra el horario permitido", () => {
      expect(situacionLegible({ situation: "PROGRAMADA", nextAt: "2026-10-22T15:00:10Z", settings, ...unica }, AHORA)).toBe(
        "Por empezar: sale en unos segundos",
      );
      expect(
        situacionLegible({ situation: "PROGRAMADA", nextAt: "2026-10-26T12:00:00Z", settings, ...unica }, AHORA),
      ).toMatch(/^Por empezar: fuera del horario permitido, empieza el lun/);
      expect(
        situacionLegible({ situation: "PROGRAMADA", nextAt: "2026-10-24T13:00:00Z", settings, ...programada }, AHORA),
      ).toMatch(/^Programada: empieza el s.b, 24/);
    });

    it("la revision no promete entrega: dice cuando empieza", () => {
      expect(inicioDelEnvio("2026-10-22T15:00:00Z", "America/Bogota", AHORA)).toBe("Empieza en cuanto confirmes");
      expect(inicioDelEnvio("2026-10-26T12:00:00Z", "America/Bogota", AHORA)).toMatch(
        /^Fuera del horario permitido: empieza el lun/,
      );
      expect(inicioDelEnvio(null, "America/Bogota", AHORA)).toContain("no abre");
      expect(empiezaEnseguida("2026-10-22T15:00:30Z", AHORA)).toBe(true);
      expect(empiezaEnseguida(null, AHORA)).toBe(false);
    });
  });
});
