import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

// Cierre de la Fase 3 (CE-01): vender solo con existencias, desde los ajustes del inventario (V301).
const cambiar = vi.fn();
vi.mock("@/lib/actions/inventario", () => ({
  cambiarAjustesDeInventarioAction: (...args: unknown[]) => cambiar(...args),
}));

const { AjustesDeInventarioDialog } = await import("./ajustes-dialog");

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
});

afterEach(() => {
  cleanup();
  cambiar.mockReset();
});

const estado = {
  source: "MEZZI",
  lowStockThreshold: 5,
  products: 1,
  tracked: 1,
  untracked: 0,
  outOfStock: 0,
  lowStock: 0,
  stockControl: true,
};

describe("AjustesDeInventarioDialog: vender solo con existencias", () => {
  it("se marca y viaja con el umbral", async () => {
    cambiar.mockResolvedValue({ ok: true, valor: estado });
    const guardado = vi.fn();
    render(<AjustesDeInventarioDialog businessId="b1" umbral={5} onClose={() => {}} onGuardado={guardado} />);
    const casilla = screen.getByRole("checkbox", { name: /Vender solo lo que tiene existencias/ });
    expect((casilla as HTMLInputElement).checked).toBe(false);
    fireEvent.click(casilla);
    fireEvent.click(screen.getByRole("button", { name: "Guardar" }));
    await waitFor(() => expect(guardado).toHaveBeenCalledWith(estado));
    expect(cambiar).toHaveBeenCalledWith("b1", 5, true);
  });

  it("con ubicaciones o Lucia ya es asi: marcada y sin poder apagarla", () => {
    render(
      <AjustesDeInventarioDialog businessId="b1" umbral={5} porSuInventario onClose={() => {}} onGuardado={() => {}} />,
    );
    const casilla = screen.getByRole("checkbox", { name: /Vender solo lo que tiene existencias/ }) as HTMLInputElement;
    expect(casilla.checked).toBe(true);
    expect(casilla.disabled).toBe(true);
  });
});

// Consulta de stock con un asesor (V310): activarla, cuantas unidades y ver lo vigente.
describe("AjustesDeInventarioDialog: consulta de stock con un asesor", () => {
  it("sin la configuracion (undefined) no se muestra ni se envia", () => {
    render(<AjustesDeInventarioDialog businessId="b1" umbral={5} onClose={() => {}} onGuardado={() => {}} />);
    expect(screen.queryByRole("checkbox", { name: /Pasar a un asesor/ })).toBeNull();
  });

  it("apagada: se activa con un maximo y viaja con los demas ajustes", async () => {
    cambiar.mockResolvedValue({ ok: true, valor: estado });
    render(
      <AjustesDeInventarioDialog
        businessId="b1"
        umbral={5}
        consultaConAsesor={null}
        onClose={() => {}}
        onGuardado={() => {}}
      />,
    );
    const casilla = screen.getByRole("checkbox", { name: /Pasar a un asesor/ }) as HTMLInputElement;
    expect(casilla.checked).toBe(false);
    expect(screen.queryByLabelText("Hasta cuantas unidades")).toBeNull();
    fireEvent.click(casilla);
    fireEvent.change(screen.getByLabelText("Hasta cuantas unidades"), { target: { value: "3" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar" }));
    await waitFor(() => expect(cambiar).toHaveBeenCalled());
    expect(cambiar).toHaveBeenCalledWith("b1", 5, false, { activa: true, maximo: 3 });
  });

  it("muestra la vigente (3) y se puede apagar", async () => {
    cambiar.mockResolvedValue({ ok: true, valor: estado });
    render(
      <AjustesDeInventarioDialog businessId="b1" umbral={5} consultaConAsesor={3} onClose={() => {}} onGuardado={() => {}} />,
    );
    const casilla = screen.getByRole("checkbox", { name: /Pasar a un asesor/ }) as HTMLInputElement;
    expect(casilla.checked).toBe(true);
    expect((screen.getByLabelText("Hasta cuantas unidades") as HTMLInputElement).value).toBe("3");
    fireEvent.click(casilla);
    fireEvent.click(screen.getByRole("button", { name: "Guardar" }));
    await waitFor(() => expect(cambiar).toHaveBeenCalled());
    expect(cambiar).toHaveBeenCalledWith("b1", 5, false, { activa: false, maximo: null });
  });

  it("un maximo fuera de 1..1000 no se puede guardar", () => {
    render(
      <AjustesDeInventarioDialog businessId="b1" umbral={5} consultaConAsesor={3} onClose={() => {}} onGuardado={() => {}} />,
    );
    fireEvent.change(screen.getByLabelText("Hasta cuantas unidades"), { target: { value: "0" } });
    expect((screen.getByRole("button", { name: "Guardar" }) as HTMLButtonElement).disabled).toBe(true);
  });
});
