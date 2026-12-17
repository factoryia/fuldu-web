import { describe, expect, it } from "vitest";
import {
  agrupar,
  claveDia,
  diaCorto,
  horaDe,
  moverDia,
  moverLocal,
  puedeMover,
  resumenDeDias,
  siguienteReserva,
  tituloDia,
  totales,
} from "@/lib/reservas-tablero";
import type { Reservation } from "@/types";

const r = (id: string, startsAt: string, status: Reservation["status"] = "CONFIRMED", partySize = 2): Reservation => ({
  id, conversationId: null, contactRef: "+57", guestName: id, displayName: id, startsAt, partySize, decoration: false,
  notes: null, status, active: status === "CONFIRMED" || status === "ARRIVED", source: "AGENT", channelId: null,
  eventId: null, createdByUserId: null, exceptionAuthorized: false, exceptionReason: null, exceptionAuthorizedBy: null,
  createdAt: startsAt, updatedAt: startsAt,
});

describe("RES-32 tablero de reservas", () => {
  it("agrupa por estado el dia del negocio (Bogota), ordenado por hora", () => {
    const g = agrupar(
      [
        r("tarde", "2026-10-12T22:00:00Z"), // 5 pm Bogota
        r("temprano", "2026-10-12T17:00:00Z"), // 12 m
        r("llego", "2026-10-12T20:00:00Z", "ARRIVED", 4),
        r("noche-utc", "2026-10-13T03:00:00Z"), // 10 pm del 12 en Bogota
        r("otro-dia", "2026-10-13T17:00:00Z"),
        r("cancelada", "2026-10-12T21:00:00Z", "CANCELLED"),
      ],
      "2026-10-12",
    );
    expect(g.CONFIRMED.map((x) => x.id)).toEqual(["temprano", "tarde", "noche-utc"]);
    expect(g.ARRIVED.map((x) => x.id)).toEqual(["llego"]);
    expect(g.CANCELLED.map((x) => x.id)).toEqual(["cancelada"]);
    expect(totales(g.CONFIRMED)).toEqual({ reservas: 3, personas: 6 });
    expect(horaDe("2026-10-12T22:00:00Z")).toBe("17:00");
    expect(claveDia("2026-10-13T03:00:00Z")).toBe("2026-10-12");
  });

  it("las mismas reglas que el backend: una cancelada no puede no venir; mover a la misma columna no hace nada", () => {
    expect(puedeMover("CONFIRMED", "ARRIVED")).toBe(true);
    expect(puedeMover("CANCELLED", "CONFIRMED")).toBe(true);
    expect(puedeMover("CANCELLED", "NO_SHOW")).toBe(false);
    expect(puedeMover("ARRIVED", "ARRIVED")).toBe(false);
  });

  it("mueve en local (optimista) y recalcula si cuenta para aforo", () => {
    const lista = moverLocal([r("a", "2026-10-12T22:00:00Z"), r("b", "2026-10-12T22:00:00Z")], "a", "CANCELLED");
    expect(lista[0]).toMatchObject({ status: "CANCELLED", active: false });
    expect(lista[1].status).toBe("CONFIRMED");
  });

  it("navega por dias y los nombra", () => {
    expect(moverDia("2026-10-31", 1)).toBe("2026-11-01");
    expect(moverDia("2026-03-01", -1)).toBe("2026-02-28");
    expect(tituloDia("2026-10-12", "2026-10-12")).toBe("Hoy");
    expect(tituloDia("2026-10-13", "2026-10-12")).toBe("Mañana");
    expect(tituloDia("2026-10-16", "2026-10-12")).toMatch(/viernes.*16.*octubre/);
  });
});

describe("la tira de proximos dias", () => {
  const r = (id: string, startsAt: string, active = true, partySize = 2) =>
    ({ id, startsAt, active, partySize }) as Reservation;

  it("cuenta solo las que siguen en pie, por dia de Bogota", () => {
    const tira = resumenDeDias(
      [
        r("a", "2026-10-31T22:00:00Z", true, 4),
        r("b", "2026-10-31T23:00:00Z", false),
        // 1 de noviembre a las 00:30 UTC es todavia 31 de octubre en Bogota.
        r("c", "2026-11-01T00:30:00Z", true, 2),
        r("d", "2026-11-05T22:00:00Z"),
      ],
      "2026-10-29",
      3,
    );
    expect(tira).toEqual([
      { dia: "2026-10-29", reservas: 0, personas: 0 },
      { dia: "2026-10-30", reservas: 0, personas: 0 },
      { dia: "2026-10-31", reservas: 2, personas: 6 },
    ]);
  });

  it("la siguiente reserva en pie despues de un dia", () => {
    const lista = [r("x", "2026-11-02T22:00:00Z"), r("y", "2026-10-31T22:00:00Z", false), r("z", "2026-10-31T23:00:00Z")];
    expect(siguienteReserva(lista, "2026-10-29")?.id).toBe("z");
    expect(siguienteReserva(lista, "2026-11-02")).toBeNull();
  });

  it("etiqueta corta del dia", () => {
    expect(diaCorto("2026-10-31")).toEqual({ semana: "sáb", numero: 31 });
  });
});
