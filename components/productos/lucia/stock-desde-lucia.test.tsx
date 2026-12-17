import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

const crear = vi.fn();
const elegir = vi.fn();
vi.mock("@/lib/actions/lucia", () => ({
  crearClaveDeStockLuciaAction: (...a: unknown[]) => crear(...a),
  elegirSedeWebLuciaAction: (...a: unknown[]) => elegir(...a),
}));
vi.mock("@/lib/toast", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import { StockDesdeLucia } from "./stock-desde-lucia";
import type { StockDesdeLucia as Estado } from "@/types";

const SIN_CLAVE: Estado = { tieneClave: false, pista: null, claveCreada: null, sedeWeb: null, ultimaVez: null, sedes: [] };

describe("StockDesdeLucia", () => {
  afterEach(cleanup);
  beforeEach(() => {
    crear.mockReset();
    elegir.mockReset();
  });

  it("muestra la direccion y la clave nueva una sola vez", async () => {
    crear.mockResolvedValue({ ok: true, valor: { clave: "mzl_secreta1234", pista: "1234", creada: "2026-11-10T15:00:00Z" } });
    render(<StockDesdeLucia businessId="b1" inicial={SIN_CLAVE} />);
    expect(screen.getByText(/api\/webhooks\/lucia\/stock/)).toBeTruthy();
    expect(screen.getByText("sin crear")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Crear la clave/ }));
    await waitFor(() => expect(screen.getByText("mzl_secreta1234")).toBeTruthy());
    expect(crear).toHaveBeenCalledWith("b1");
    expect(screen.getByRole("button", { name: /Cambiar la clave/ })).toBeTruthy();
  });

  it("elige la sede que ve la tienda entre las que ya mandaron stock", async () => {
    const conSedes: Estado = {
      ...SIN_CLAVE,
      tieneClave: true,
      pista: "abcd",
      sedes: [{ codigo: "BODEGA", productos: 12, actualizada: "2026-11-10T15:00:00Z" }],
    };
    elegir.mockResolvedValue({ ok: true, valor: { ...conSedes, sedeWeb: "BODEGA" } });
    render(<StockDesdeLucia businessId="b1" inicial={conSedes} />);
    const sel = screen.getByLabelText("Stock que ve la tienda") as HTMLSelectElement;
    fireEvent.change(sel, { target: { value: "BODEGA" } });
    await waitFor(() => expect(elegir).toHaveBeenCalledWith("b1", "BODEGA"));
    await waitFor(() =>
      expect((screen.getByLabelText("Stock que ve la tienda") as HTMLSelectElement).value).toBe("BODEGA"));
  });
});
