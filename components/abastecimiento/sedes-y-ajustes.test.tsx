import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { TeamMember } from "@/types";

const asignar = vi.fn();
const umbral = vi.fn();
const toastError = vi.fn();
vi.mock("@/lib/actions/abastecimiento", () => ({
  asignarSedeAction: (...a: unknown[]) => asignar(...a),
  guardarUmbralAction: (...a: unknown[]) => umbral(...a),
}));
vi.mock("@/lib/toast", () => ({
  toast: { error: (...a: unknown[]) => toastError(...a), success: vi.fn() },
}));

const { SedesYAjustes } = await import("./sedes-y-ajustes");

const persona = (over: Partial<TeamMember>): TeamMember => ({
  id: "u1",
  name: "Camila",
  email: "camila@alcarbon.co",
  role: "AGENT",
  jobTitle: "",
  enabled: true,
  createdAt: "2026-10-01T00:00:00Z",
  packId: null,
  packName: null,
  ...over,
});

const sedes = [
  {
    idalmacen: 31,
    sede: "AL CARBON ASADOS FLORIDA",
    direccion: null,
    telefono: null,
  },
  {
    idalmacen: 5,
    sede: "AL CARBON ASADOS UNICENTRO",
    direccion: null,
    telefono: null,
  },
];

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("SedesYAjustes (spec del 24-oct-2026)", () => {
  it("ABA-05: asignar la sede de una persona la guarda con el id y el nombre de la sede", async () => {
    asignar.mockResolvedValue({ ok: true, datos: null });
    render(
      <SedesYAjustes
        businessId="b"
        sedes={sedes}
        equipo={[
          persona({}),
          persona({ id: "u2", name: "Inactiva", enabled: false }),
        ]}
        asignaciones={[]}
        umbralInicial={30}
      />,
    );

    expect(screen.queryByText("Inactiva")).toBeNull();
    fireEvent.change(screen.getByLabelText("Sede de Camila"), {
      target: { value: "31" },
    });

    await waitFor(() =>
      expect(asignar).toHaveBeenCalledWith(
        "b",
        "u1",
        "31",
        "AL CARBON ASADOS FLORIDA",
      ),
    );
  });

  it("si no se puede guardar la sede, vuelve a la que tenia y lo dice", async () => {
    asignar.mockResolvedValue({
      ok: false,
      message: "Esa persona no es del equipo de este negocio.",
    });
    render(
      <SedesYAjustes
        businessId="b"
        sedes={sedes}
        equipo={[persona({})]}
        asignaciones={[
          { userId: "u1", sede: "5", sedeName: "AL CARBON ASADOS UNICENTRO" },
        ]}
        umbralInicial={30}
      />,
    );
    const select = screen.getByLabelText("Sede de Camila") as HTMLSelectElement;
    expect(select.value).toBe("5");

    fireEvent.change(select, { target: { value: "" } });

    await waitFor(() => expect(toastError).toHaveBeenCalled());
    expect(select.value).toBe("5");
  });

  it("ABA-04: el porcentaje se guarda solo si es un entero entre 0 y 500", async () => {
    umbral.mockResolvedValue({
      ok: true,
      datos: { umbralJustificacionPct: 40, conectado: true },
    });
    render(
      <SedesYAjustes
        businessId="b"
        sedes={sedes}
        equipo={[]}
        asignaciones={[]}
        umbralInicial={30}
      />,
    );
    const campo = screen.getByLabelText("Porcentaje para pedir justificación");

    fireEvent.change(campo, { target: { value: "abc" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar" }));
    expect(umbral).not.toHaveBeenCalled();
    expect(toastError).toHaveBeenCalled();

    fireEvent.change(campo, { target: { value: "40" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar" }));
    await waitFor(() => expect(umbral).toHaveBeenCalledWith("b", 40));
  });
});
