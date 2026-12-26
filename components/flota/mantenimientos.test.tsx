import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { AvisoDeMantenimiento, Mantenimiento, Vehiculo } from "@/types";

const guardar = vi.fn();
const quitar = vi.fn();
const preguntar = vi.fn();
vi.mock("@/lib/actions/flota", () => ({
  saveMantenimientoAction: (...a: unknown[]) => guardar(...a),
  deleteMantenimientoAction: (...a: unknown[]) => quitar(...a),
}));
vi.mock("@/lib/confirmar", () => ({ confirmar: (...a: unknown[]) => preguntar(...a) }));

const { MantenimientosDeFlota } = await import("./mantenimientos");
const { cuandoToca } = await import("@/lib/flota");

const vehiculo = (id: string, placa: string, estado: Vehiculo["estado"] = "DISPONIBLE") =>
  ({ id, placa, marca: "Renault", linea: "Master", modelo: 2022, kilometraje: 48_200, numeroInterno: null, estado }) as Vehiculo;
const HECHO: Mantenimiento = {
  id: "m1", vehiculoId: "1", tipo: "CAMBIO_ACEITE", fecha: "2026-07-02", kilometraje: 43_000, costo: 350_000, taller: null,
  observaciones: null, proximaFecha: null, proximoKilometraje: 48_000,
};
const AVISO: AvisoDeMantenimiento = {
  vehiculoId: "1", placa: "ABC123", mantenimientoId: "m1", tipo: "CAMBIO_ACEITE", mantenimiento: "Cambio de aceite",
  proximaFecha: null, proximoKilometraje: 48_000, dias: null, kilometros: -200, estado: "VENCIDO",
};

function pintar(puedeEditar = true) {
  render(
    <MantenimientosDeFlota
      businessId="b1"
      vehiculos={[vehiculo("1", "ABC123"), vehiculo("2", "DEF456"), vehiculo("3", "GHI789", "RETIRADO")]}
      mantenimientos={[HECHO]}
      avisos={[AVISO]}
      hoy="2026-12-26"
      puedeEditar={puedeEditar}
    />,
  );
}

beforeEach(() => {
  // jsdom no trae showModal.
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute("open", "");
  };
  guardar.mockResolvedValue({ ok: true });
  quitar.mockResolvedValue({ ok: true });
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("Mantenimiento de la flota", () => {
  it("empieza por a quien le toca, y de ahi abre su historial", () => {
    pintar();
    expect(screen.queryByText("GHI789")).toBeNull();
    const toca = screen.getByRole("region", { name: "Les toca mantenimiento" });
    fireEvent.click(within(toca).getByRole("button"));
    const historial = screen.getByRole("region", { name: "Mantenimiento" });
    expect(within(historial).getByText("Cambio de aceite: Pasado por 200 km")).toBeTruthy();
    expect(within(historial).getByText("$350.000 en 2026")).toBeTruthy();
  });

  it("registra con los numeros como numeros y lo vacio como nada", async () => {
    pintar();
    fireEvent.click(screen.getByRole("button", { name: /DEF456/ }));
    fireEvent.click(screen.getByRole("button", { name: "Registrar mantenimiento" }));
    fireEvent.change(screen.getByLabelText("Tipo"), { target: { value: "REVISION_PREVENTIVA" } });
    fireEvent.change(screen.getByLabelText("Costo ($)"), { target: { value: "120000" } });
    fireEvent.submit(screen.getByRole("form", { name: "Mantenimiento" }));
    await waitFor(() =>
      expect(guardar).toHaveBeenCalledWith("b1", null, {
        vehiculoId: "2", tipo: "REVISION_PREVENTIVA", fecha: "2026-12-26", kilometraje: null, costo: 120000, taller: null,
        observaciones: null, proximaFecha: null, proximoKilometraje: null,
      }),
    );
  });

  it("no quita sin preguntar", async () => {
    pintar();
    fireEvent.click(screen.getByRole("button", { name: /ABC123.*jul/ }));
    preguntar.mockResolvedValueOnce(false);
    fireEvent.click(screen.getByRole("button", { name: /^Quitar/ }));
    await waitFor(() => expect(preguntar).toHaveBeenCalled());
    expect(quitar).not.toHaveBeenCalled();
    preguntar.mockResolvedValueOnce(true);
    fireEvent.click(screen.getByRole("button", { name: /^Quitar/ }));
    await waitFor(() => expect(quitar).toHaveBeenCalledWith("b1", "m1"));
  });

  it("sin permiso solo se mira", () => {
    pintar(false);
    fireEvent.click(screen.getByRole("button", { name: /ABC123.*jul/ }));
    expect(screen.queryByRole("button", { name: /Registrar|Editar|Quitar/ })).toBeNull();
  });

  it("dice cuando toca", () => {
    expect(cuandoToca({ dias: 1, kilometros: null })).toBe("En 1 día");
    expect(cuandoToca({ dias: 0, kilometros: 200 })).toBe("Hoy · En 200 km");
    expect(cuandoToca({ dias: -3, kilometros: 0 })).toBe("Pasado por 3 días · Ya cumplió el kilometraje");
  });
});
