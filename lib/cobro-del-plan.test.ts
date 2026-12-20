import { describe, expect, it } from "vitest";

import { dinero, estadoDeSuscripcion } from "./cobro-del-plan";

const base = {
  status: "ACTIVE" as const,
  nextChargeAt: "2027-01-01T15:00:00Z",
  nextRetryAt: null,
  suspendedAt: null,
  suspendsAt: null,
  lastChargeError: null,
  chargeInProgress: false,
  pendingPlanTitle: null,
  failedAttempts: 0,
};

describe("estadoDeSuscripcion con Mercado Pago", () => {
  it("pendiente: pide terminar el pago en Mercado Pago", () => {
    const e = estadoDeSuscripcion({ ...base, status: "PENDING", provider: "MERCADOPAGO" });
    expect(e.etiqueta).toBe("Esperando tu pago en Mercado Pago");
    expect(e.detalle.join(" ")).toContain("Mercado Pago");
  });

  it("pendiente con Wompi sigue esperando la tarjeta", () => {
    const e = estadoDeSuscripcion({ ...base, status: "PENDING", provider: "WOMPI" });
    expect(e.etiqueta).toBe("Esperando la tarjeta");
  });
});

describe("estadoDeSuscripcion", () => {
  it("activa: muestra el proximo cobro y el cambio de plan programado", () => {
    const e = estadoDeSuscripcion({ ...base, pendingPlanTitle: "Pro" });
    expect(e.etiqueta).toBe("Activa");
    expect(e.tono).toBe("ok");
    expect(e.detalle.join(" ")).toContain("1 de enero de 2027");
    expect(e.detalle.join(" ")).toContain("plan Pro");
  });

  it("en mora: motivo, siguiente reintento y fecha de suspension", () => {
    const e = estadoDeSuscripcion({
      ...base,
      status: "PAST_DUE",
      lastChargeError: "Fondos insuficientes",
      nextRetryAt: "2027-01-02T15:00:00Z",
      suspendsAt: "2027-01-08T15:00:00Z",
      failedAttempts: 1,
    });
    expect(e.etiqueta).toBe("Pago pendiente");
    expect(e.tono).toBe("aviso");
    expect(e.detalle).toContain("Motivo: Fondos insuficientes");
    expect(e.detalle.join(" ")).toContain("2 de enero de 2027");
    expect(e.detalle.join(" ")).toContain("8 de enero de 2027");
  });

  it("sin reintentos lo dice", () => {
    const e = estadoDeSuscripcion({
      ...base,
      status: "PAST_DUE",
      failedAttempts: 4,
    });
    expect(e.detalle.join(" ")).toContain("No haremos mas intentos");
  });

  it("suspendida es un error y explica como reactivarla", () => {
    const e = estadoDeSuscripcion({
      ...base,
      status: "PAST_DUE",
      suspendedAt: "2027-01-08T15:00:00Z",
    });
    expect(e.etiqueta).toBe("Suspendida por falta de pago");
    expect(e.tono).toBe("error");
    expect(e.detalle.join(" ")).toContain("se reactiva sola");
  });

  it("con un cobro en proceso no promete fecha de proximo cobro", () => {
    const e = estadoDeSuscripcion({ ...base, chargeInProgress: true });
    expect(e.detalle.join(" ")).toContain("cobro en proceso");
    expect(e.detalle.join(" ")).not.toContain("Proximo cobro");
  });
});

describe("dinero", () => {
  it("de centavos a pesos con puntos de miles", () => {
    expect(dinero(9_900_000)).toBe("$99.000 COP");
    expect(dinero(0)).toBe("$0 COP");
  });
});
