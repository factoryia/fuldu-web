import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AdminBarChart } from "@/components/admin/admin-bar-chart";
import { fechaDeDia } from "@/lib/format";
import type { DayPoint } from "@/types";

import { VolumeChart } from "./volume-chart";

/** La serie que manda el backend: del 22 al 28 de octubre de Colombia, con los ceros. */
const SEMANA: DayPoint[] = [
  { day: "2026-10-22", conversations: 3 },
  { day: "2026-10-23", conversations: 1 },
  { day: "2026-10-24", conversations: 0 },
  { day: "2026-10-25", conversations: 2 },
  { day: "2026-10-26", conversations: 0 },
  { day: "2026-10-27", conversations: 0 },
  { day: "2026-10-28", conversations: 4 },
];

describe("graficas por dia a las 9:30 de la noche en Colombia", () => {
  beforeEach(() => {
    // 2026-10-29T02:30Z = 28 de octubre, 21:30 en Bogota: en UTC ya es 29.
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-10-29T02:30:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
    cleanup();
  });

  it("Analitica pinta los dias que manda el backend, hoy incluido, sin perder el ultimo", () => {
    render(<VolumeChart points={SEMANA} days={7} />);

    // Antes las claves salian del "hoy" UTC (29): la ventana se corria un dia,
    // las 3 del 22 desaparecian y el 29 salia vacio.
    expect(screen.getByText(/10 en 7 dias/)).toBeTruthy();
    expect(screen.getByText(/22.*oct.*: 3/)).toBeTruthy();
    expect(screen.getByText(/28.*oct.*: 4/)).toBeTruthy();
  });

  it("la grafica de la Tienda tampoco pierde el dia de hoy", () => {
    const { container } = render(<AdminBarChart points={SEMANA} days={7} />);

    const barras = container.querySelectorAll<HTMLElement>("[style]");
    expect(barras.length).toBe(7);
    expect(barras[6]?.style.height).toBe("100%"); // las 4 de hoy, el maximo
    expect(screen.queryByText("Sin actividad en este periodo.")).toBeNull();
  });
});

describe("fechaDeDia", () => {
  it("lee el dia calendario tal cual, sin correrlo por la zona", () => {
    const fecha = fechaDeDia("2026-10-28");
    expect(fecha.getUTCFullYear()).toBe(2026);
    expect(fecha.getUTCMonth()).toBe(9);
    expect(fecha.getUTCDate()).toBe(28);
    expect(fecha.getUTCDay()).toBe(3); // miercoles
  });
});
