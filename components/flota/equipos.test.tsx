import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { ElementoDeCatalogo, EquipoDeFlota, Vehiculo } from "@/types";

const guardarEquipo = vi.fn();
const guardarElemento = vi.fn();
const agregar = vi.fn();
vi.mock("@/lib/actions/flota", () => ({
  saveEquipoAction: (...a: unknown[]) => guardarEquipo(...a),
  saveElementoAction: (...a: unknown[]) => guardarElemento(...a),
  addDocumentoAction: (...a: unknown[]) => agregar(...a),
}));

const { CursosDelConductor } = await import("./cursos");
const { EquiposDelVehiculo } = await import("./equipos");
const { ListasDeFlota } = await import("./listas");
const { masMeses } = await import("@/lib/flota");

const elemento = (id: string, clase: ElementoDeCatalogo["clase"], nombre: string, extra: Partial<ElementoDeCatalogo> = {}): ElementoDeCatalogo => ({
  id, clase, nombre, codigo: null, descripcion: null, meses: null, conCarne: false, activo: true, orden: 1, ...extra,
});
const CATALOGO = [
  elemento("c1", "CURSO", "Manejo defensivo", { meses: 12 }),
  elemento("c2", "CURSO", "Curso viejo", { activo: false }),
  elemento("g1", "GPS", "Fijo", { activo: false }),
  elemento("g2", "GPS", "Portátil"),
];
const GPS: EquipoDeFlota = {
  vehiculoId: "1", clase: "GPS", tiene: "SI", tipoId: "g1", estado: "ACTIVO", numero: "35", desde: null, observaciones: null, proveedor: "Rastreo",
  plataforma: null, placaAsociada: null, cuenta: null, centroCosto: null, combustible: null, limiteMensual: null, limiteTanqueo: null,
};

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute("open", "");
  };
  for (const f of [guardarEquipo, guardarElemento, agregar]) f.mockResolvedValue({ ok: true });
});
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

describe("GPS y combustible", () => {
  const pintar = () =>
    render(
      <EquiposDelVehiculo businessId="b1" vehiculo={{ id: "1", placa: "ABC123" } as Vehiculo} equipos={[GPS]} documentos={[]} catalogo={CATALOGO} hoy="2026-12-26" puedeEditar />,
    );

  it("decir que ya no tiene conserva lo que habia, tambien un tipo apagado", async () => {
    pintar();
    fireEvent.click(screen.getByRole("button", { name: "Editar GPS" }));
    fireEvent.change(screen.getByLabelText("¿Tiene GPS?"), { target: { value: "NO" } });
    fireEvent.submit(screen.getByRole("form", { name: "GPS" }));
    await waitFor(() => expect(guardarEquipo).toHaveBeenCalledWith("b1", "1", "GPS", expect.objectContaining({ tiene: "NO", tipoId: "g1", numero: "35", proveedor: "Rastreo" })));
  });

  it("el tag se guarda con sus limites como numeros y la placa del vehiculo", async () => {
    pintar();
    fireEvent.click(screen.getByRole("button", { name: "Editar Combustible" }));
    fireEvent.change(screen.getByLabelText("Límite mensual ($)"), { target: { value: "2000000" } });
    fireEvent.submit(screen.getByRole("form", { name: "Combustible" }));
    await waitFor(() =>
      expect(guardarEquipo).toHaveBeenCalledWith("b1", "1", "COMBUSTIBLE", expect.objectContaining({ tipoId: null, placaAsociada: "ABC123", limiteMensual: 2000000, limiteTanqueo: null })),
    );
  });
});

describe("Cursos", () => {
  it("calcula el vencimiento, y si falla el carne no repite el curso", async () => {
    render(<CursosDelConductor businessId="b1" id="11" documentos={[]} catalogo={CATALOGO} hoy="2026-12-26" puedeEditar />);
    fireEvent.click(screen.getByRole("button", { name: "Agregar curso" }));
    expect(screen.queryByRole("option", { name: "Curso viejo" })).toBeNull();
    fireEvent.change(screen.getByLabelText("Fecha de expedición"), { target: { value: "2026-03-01" } });
    fireEvent.change(screen.getByLabelText("N° de carné"), { target: { value: "77" } });
    agregar.mockResolvedValueOnce({ ok: true }).mockResolvedValueOnce({ ok: false, message: "se cayó" });
    fireEvent.submit(screen.getByRole("form", { name: "Curso" }));
    await screen.findByText(/el carné no: se cayó/);
    fireEvent.submit(screen.getByRole("form", { name: "Curso" }));
    await waitFor(() => expect(agregar).toHaveBeenCalledTimes(3));
    const mandados = agregar.mock.calls.map((c) => Object.fromEntries(c[3] as FormData));
    expect(mandados.map((m) => m.tipo)).toEqual(["CURSO", "CARNE_CURSO", "CARNE_CURSO"]);
    expect(mandados[0]).toMatchObject({ nombre: "Manejo defensivo", vence: "2027-03-01" });
    expect(mandados[2]).toMatchObject({ numero: "77", vence: "2027-03-01" });
  });

  it("suma meses sin pasarse de mes", () => {
    expect(masMeses("2026-01-31", 1)).toBe("2026-02-28");
    expect(masMeses("2024-02-29", 12)).toBe("2025-02-28");
    expect(masMeses("2026-12-15", 24)).toBe("2028-12-15");
  });
});

describe("Listas", () => {
  it("cada lista se cambia con el permiso de lo suyo", async () => {
    render(<ListasDeFlota businessId="b1" catalogo={CATALOGO} puede={{ vehiculos: true, conductores: false }} />);
    expect(screen.queryByRole("button", { name: "Agregar" })).toBeNull();
    fireEvent.click(screen.getByRole("tab", { name: "Tipos de GPS" }));
    fireEvent.click(screen.getByRole("button", { name: "Editar Fijo" }));
    fireEvent.click(screen.getByLabelText(/^Activo/));
    fireEvent.submit(screen.getByRole("form", { name: "Elemento" }));
    await waitFor(() => expect(guardarElemento).toHaveBeenCalledWith("b1", "g1", expect.objectContaining({ clase: "GPS", nombre: "Fijo", activo: true, meses: null })));
  });
});
