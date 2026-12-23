import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const agregar = vi.fn();
const quitar = vi.fn();
vi.mock("@/lib/actions/profesiogramas", () => ({
  agregarCelularAction: (...a: unknown[]) => agregar(...a),
  quitarCelularAction: (...a: unknown[]) => quitar(...a),
}));

const { CelularesDeProfesiogramas } = await import("./celulares-de-profesiogramas");

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const uno = { id: "c1", telefono: "+573000000001", nombre: "Auxiliar" };

describe("Celulares que consultan por WhatsApp", () => {
  it("manda el número con el indicativo del país y muestra la lista que devuelve el servidor", async () => {
    agregar.mockResolvedValue({ ok: true, valor: [uno] });
    render(<CelularesDeProfesiogramas businessId="b1" iniciales={[]} />);
    expect(screen.getByText(/no le da exámenes a nadie/)).toBeTruthy();
    expect((screen.getByRole("button", { name: "Agregar" }) as HTMLButtonElement).disabled).toBe(true);

    fireEvent.change(screen.getByLabelText("Celular"), { target: { value: "300 000 0001" } });
    fireEvent.change(screen.getByLabelText("De quién es"), { target: { value: "Auxiliar" } });
    fireEvent.click(screen.getByRole("button", { name: "Agregar" }));

    await waitFor(() => expect(agregar).toHaveBeenCalledWith("b1", "+573000000001", "Auxiliar"));
    expect(await screen.findByText("+573000000001")).toBeTruthy();
    expect((screen.getByLabelText("Celular") as HTMLInputElement).value).toBe("");
  });

  it("si el servidor no lo quita, sigue en la lista y se dice por qué", async () => {
    quitar.mockResolvedValue({ ok: false, message: "No se pudo quitar." });
    render(<CelularesDeProfesiogramas businessId="b1" iniciales={[uno]} />);
    fireEvent.click(screen.getByRole("button", { name: "Quitar Auxiliar" }));
    expect(await screen.findByText("No se pudo quitar.")).toBeTruthy();
    expect(screen.getByText("Auxiliar")).toBeTruthy();
  });
});
