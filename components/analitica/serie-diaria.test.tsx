import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { SerieDiaria, barrasDeSerie, type PuntoDeSerie } from "./serie-diaria";

afterEach(cleanup);

function dias(desde: string, valores: (number | null)[]): PuntoDeSerie[] {
  const [a, m, d] = desde.split("-").map(Number);
  return valores.map((value, i) => ({
    day: new Date(Date.UTC(a, m - 1, d + i)).toISOString().slice(0, 10),
    value,
  }));
}

describe("SerieDiaria", () => {
  it("los dias sin dato no son ceros: se marcan y se dicen", () => {
    render(
      <SerieDiaria
        titulo="Atenciones por dia"
        puntos={dias("2026-10-31", [null, null, 0, 4, 2, 0, 1])}
        vacio="No hubo atenciones."
      />,
    );
    expect(screen.getByText("sin dato")).toBeTruthy();
    expect(screen.getAllByText(/: sin dato$/)).toHaveLength(2);
    expect(screen.getByText(/: 4$/)).toBeTruthy();
  });

  it("sin ningun dato lo dice distinto que sin actividad", () => {
    render(<SerieDiaria titulo="t" puntos={dias("2026-10-31", [null, null])} vacio="No hubo atenciones." />);
    expect(screen.getByText(/todavia no se guardaban/)).toBeTruthy();
    cleanup();
    render(<SerieDiaria titulo="t" puntos={dias("2026-10-31", [0, 0])} vacio="No hubo atenciones." />);
    expect(screen.getByText("No hubo atenciones.")).toBeTruthy();
  });

  it("en 90 dias agrupa por semana: suma los conteos, toma el ultimo nivel, y no suma dias sin dato", () => {
    const valores = Array.from({ length: 90 }, (_, i) => (i < 10 ? null : 1));
    const suma = barrasDeSerie(dias("2026-08-09", valores), "suma");
    expect(suma).toHaveLength(13);
    expect(suma[0]).toMatchObject({ valor: null, parcial: false });
    expect(suma[1]).toMatchObject({ valor: 4, parcial: true });
    expect(suma[2]).toMatchObject({ valor: 7, parcial: false });

    const niveles = Array.from({ length: 90 }, (_, i) => i);
    const ultimo = barrasDeSerie(dias("2026-08-09", niveles), "ultimo");
    expect(ultimo[0].valor).toBe(6);
    expect(ultimo[12].valor).toBe(89);
  });
});
