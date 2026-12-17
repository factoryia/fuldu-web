import { describe, expect, it } from "vitest";

import {
  borradorDe,
  diasDelLimite,
  filasDe,
  problemasDelLimite,
  resumenDelCambio,
} from "@/lib/campanas-de-la-plataforma";
import type { CampaignSchedule, PlatformCampaignBusiness, PlatformCampaignSettings } from "@/types";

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

function negocio(id: string, name: string, running = 0, paused = 0): PlatformCampaignBusiness {
  return { id, name, status: "ACTIVE", campaigns: { scheduled: 0, running, paused } };
}

function settings(extra: Partial<PlatformCampaignSettings> = {}): PlatformCampaignSettings {
  return {
    version: 3,
    sendingEnabled: false,
    scope: "SELECTED",
    businesses: [],
    withCampaignsElsewhere: [],
    limit: LEY,
    ceiling: LEY,
    maxBusinesses: 500,
    updatedAt: null,
    updatedBy: null,
    history: [],
    ...extra,
  };
}

describe("el limite contra el techo de la Ley 2300", () => {
  it("el techo entero vale; el domingo, antes de las 7 o un sabado largo no", () => {
    const filas = filasDe(LEY, LEY);
    expect(problemasDelLimite(filas, LEY)).toEqual({ porDia: {}, ninguno: false });

    filas.SUNDAY = { activo: true, desde: "09:00", hasta: "12:00" };
    filas.MONDAY = { activo: true, desde: "06:30", hasta: "19:00" };
    filas.SATURDAY = { activo: true, desde: "08:00", hasta: "16:00" };
    const { porDia } = problemasDelLimite(filas, LEY);
    expect(porDia.SUNDAY).toContain("no permite");
    expect(porDia.MONDAY).toBe("La Ley 2300 permite de 07:00 a 19:00");
    expect(porDia.SATURDAY).toBe("La Ley 2300 permite de 08:00 a 15:00");
  });

  it("franja al reves o vacia, y ningun dia", () => {
    const filas = filasDe(LEY, LEY);
    filas.TUESDAY = { activo: true, desde: "12:00", hasta: "09:00" };
    expect(problemasDelLimite(filas, LEY).porDia.TUESDAY).toContain("anterior");
    for (const d of Object.keys(filas) as (keyof typeof filas)[]) filas[d] = { ...filas[d], activo: false };
    expect(problemasDelLimite(filas, LEY).ninguno).toBe(true);
    expect(diasDelLimite(filas)).toEqual([]);
  });
});

describe("el resumen antes de guardar", () => {
  it("sin cambios no hay nada que guardar", () => {
    const s = settings();
    expect(resumenDelCambio(s, borradorDe(s)).hayCambios).toBe(false);
  });

  it("encender: avisa de las campanas que empiezan y pide confirmacion explicita", () => {
    const mvl = negocio("a", "Crea Patrimonio", 2);
    const s = settings({ businesses: [mvl] });
    const r = resumenDelCambio(s, { ...borradorDe(s), envios: true });
    expect(r.lineas).toEqual(["Envios: apagados → encendidos"]);
    expect(r.riesgo).toBe(true);
    expect(r.avisos.join(" ")).toContain("Crea Patrimonio empiezan a enviar");
  });

  it("apagar: no pausa ni cancela, y cuenta las campanas que dejan de enviar", () => {
    const s = settings({ sendingEnabled: true, businesses: [negocio("a", "Alfa", 2, 1)] });
    const r = resumenDelCambio(s, { ...borradorDe(s), envios: false });
    expect(r.riesgo).toBe(false);
    expect(r.avisos[0]).toContain("3 campanas sin terminar dejan de enviar");
    expect(r.avisos[0]).toContain("No se pausan ni se cancelan");
  });

  it("quitar un negocio con campanas: dice cual y que no se cancelan", () => {
    const alfa = negocio("a", "Alfa", 1);
    const beta = negocio("b", "Beta");
    const s = settings({ sendingEnabled: true, businesses: [alfa, beta] });
    const r = resumenDelCambio(s, { ...borradorDe(s), negocios: [beta] });
    expect(r.lineas).toEqual(["Negocios: 2 negocios elegidos → 1 negocio elegido", "Salen: Alfa"]);
    expect(r.avisos.join(" ")).toContain("Alfa tiene 1 campana sin terminar: no se cancelan");
  });

  it("pasar a todos: advierte y pide confirmacion; volver a elegidos avisa a los que quedan fuera", () => {
    const s = settings({ sendingEnabled: true });
    const todos = resumenDelCambio(s, { ...borradorDe(s), alcance: "ALL" });
    expect(todos.riesgo).toBe(true);
    expect(todos.avisos.join(" ")).toContain("tambien los que se registren despues");

    const fuera = negocio("c", "Gamma", 0, 2);
    const conTodos = settings({ sendingEnabled: true, scope: "ALL", withCampaignsElsewhere: [fuera] });
    const r = resumenDelCambio(conTodos, { ...borradorDe(conTodos), alcance: "SELECTED", negocios: [] });
    expect(r.avisos.join(" ")).toContain("Gamma tiene 2 campanas sin terminar");
  });

  it("estrechar el limite: el antes y el despues, y que las campanas en marcha lo respetan", () => {
    const s = settings();
    const b = borradorDe(s);
    b.filas.MONDAY = { activo: true, desde: "09:00", hasta: "12:00" };
    const r = resumenDelCambio(s, b);
    expect(r.lineas[0]).toContain("Horario limite:");
    expect(r.lineas[0]).toContain("Lunes, 09:00 a 12:00");
    expect(r.avisos.join(" ")).toContain("siguiente envio");
  });
});
