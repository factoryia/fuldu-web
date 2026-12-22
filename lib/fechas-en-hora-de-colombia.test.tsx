import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { UltimoResumenDiario } from "@/components/ajustes/ultimo-resumen-diario";
import { fechaLarga } from "@/components/negocios/ficha/dato";
import { fechaCompleta, fechaDeEvento } from "@/lib/audit";

/** Intl separa "p. m." con espacios finos: aqui solo importan las cifras. */
const normal = (t: string | null) => (t ?? "").replace(/[\u202f\u00a0]/g, " ");

describe("con el servidor en UTC, las fechas salen en hora de Colombia", () => {
  const zonaOriginal = process.env.TZ;

  beforeEach(() => {
    process.env.TZ = "UTC";
    vi.useFakeTimers({ toFake: ["Date"] });
    // Las 8:00 p. m. del 21 en Colombia: en UTC ya es 22.
    vi.setSystemTime(new Date("2026-12-22T01:00:00Z"));
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    if (zonaOriginal === undefined) delete process.env.TZ;
    else process.env.TZ = zonaOriginal;
  });

  it("hoy y ayer son los de Colombia", () => {
    expect(normal(fechaDeEvento("2026-12-21T22:16:00Z"))).toMatch(/^hoy 5:16/);
    expect(normal(fechaDeEvento("2026-12-21T04:30:00Z"))).toMatch(/^ayer 11:30/);
    expect(normal(fechaDeEvento("2026-12-20T04:30:00Z"))).toMatch(/^19 .*2026, 11:30/);
  });

  it("el detalle y la ficha del negocio no saltan al dia siguiente", () => {
    expect(normal(fechaCompleta("2026-12-22T00:30:00Z"))).toMatch(/21 de diciembre de 2026.*7:30/);
    expect(normal(fechaLarga("2026-12-22T00:30:00Z"))).toMatch(/21 de diciembre de 2026.*7:30/);
  });

  it("el ultimo resumen dice la hora a la que salio en Colombia", () => {
    render(
      <UltimoResumenDiario
        ultima={{
          executionDate: "2026-12-21",
          status: "SENT",
          attempts: 1,
          maxAttempts: 3,
          recipientsTotal: 1,
          recipientsSent: 1,
          lastError: null,
          generatedAt: "2026-12-21T23:00:30Z",
          sentAt: "2026-12-21T23:01:00Z",
          updatedAt: "2026-12-21T23:01:00Z",
        }}
      />,
    );
    expect(normal(screen.getByText(/^Salio/).textContent)).toMatch(/^Salio hoy 6:01/);
  });
});
