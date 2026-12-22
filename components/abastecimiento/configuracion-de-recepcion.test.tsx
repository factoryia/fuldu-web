import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const toastError = vi.fn();
vi.mock("@/lib/actions/abastecimiento", () => ({
  habilitarSedeDeRecepcionAction: vi.fn(),
  guardarProveedorDeRecepcionAction: vi.fn(),
}));
vi.mock("@/lib/toast", () => ({
  toast: { error: (...a: unknown[]) => toastError(...a), success: vi.fn() },
}));

const { ConfiguracionDeRecepcion } = await import("./configuracion-de-recepcion");

const sedes = [
  { idalmacen: 12, sede: "AL CARBON PANAMA", direccion: null, telefono: null },
  { idalmacen: 31, sede: "AL CARBON ASADOS FLORIDA", direccion: null, telefono: null },
];
const fruver = { id: "p1", name: "Fruver La Cosecha", nit: "900123456", posCode: "T-77", enabled: true };

function montar(over: { reciben?: string[] } = {}) {
  const habilitarSede = vi.fn();
  const guardarProveedor = vi.fn();
  render(
    <ConfiguracionDeRecepcion
      businessId="b1"
      sedes={sedes}
      sedesQueReciben={(over.reciben ?? []).map((s) => ({ sede: s, sedeName: s }))}
      proveedores={[fruver]}
      acciones={{ habilitarSede, guardarProveedor }}
    />,
  );
  return { habilitarSede, guardarProveedor };
}

afterEach(() => {
  cleanup();
  toastError.mockReset();
});

describe("Configuración de la recepción de proveedor", () => {
  it("REC-03: habilitar Panamá manda la sede con su nombre del POS", async () => {
    const { habilitarSede } = montar({ reciben: ["31"] });
    habilitarSede.mockResolvedValue({
      ok: true,
      datos: [
        { sede: "12", sedeName: "AL CARBON PANAMA" },
        { sede: "31", sedeName: "AL CARBON ASADOS FLORIDA" },
      ],
    });
    const panama = screen.getByLabelText("AL CARBON PANAMA recibe proveedor") as HTMLInputElement;
    expect(panama.checked).toBe(false);
    expect((screen.getByLabelText("AL CARBON ASADOS FLORIDA recibe proveedor") as HTMLInputElement).checked).toBe(true);

    fireEvent.click(panama);

    await waitFor(() => expect(habilitarSede).toHaveBeenCalledWith("b1", "12", "AL CARBON PANAMA", true));
    await waitFor(() => expect(panama.checked).toBe(true));
  });

  it("REC-03: si el backend no deja, la sede sigue como estaba y se dice por qué", async () => {
    const { habilitarSede } = montar();
    habilitarSede.mockResolvedValue({ ok: false, message: "No tienes permiso." });
    const panama = screen.getByLabelText("AL CARBON PANAMA recibe proveedor") as HTMLInputElement;

    fireEvent.click(panama);

    await waitFor(() => expect(toastError).toHaveBeenCalledWith("No tienes permiso."));
    expect(panama.checked).toBe(false);
  });

  it("REC-02: agregar un proveedor con NIT y código del POS", async () => {
    const { guardarProveedor } = montar();
    guardarProveedor.mockResolvedValue({
      ok: true,
      datos: { id: "p2", name: "Gaseosas Posada", nit: "811000222", posCode: null, enabled: true },
    });
    expect(screen.getByText(/NIT 900123456 · POS T-77/)).toBeTruthy();

    fireEvent.click(screen.getByText("Agregar proveedor"));
    fireEvent.change(screen.getByLabelText("Nombre del proveedor"), { target: { value: " Gaseosas Posada " } });
    fireEvent.change(screen.getByLabelText("NIT del proveedor"), { target: { value: "811.000.222-1" } });
    fireEvent.click(screen.getByText("Guardar"));

    await waitFor(() =>
      expect(guardarProveedor).toHaveBeenCalledWith(
        "b1",
        { name: "Gaseosas Posada", nit: "811.000.222-1", posCode: null, enabled: true },
        undefined,
      ),
    );
    expect(await screen.findByText("Gaseosas Posada")).toBeTruthy();
    expect(screen.getByText(/NIT 811000222 · sin código en el POS/)).toBeTruthy();
  });

  it("REC-02: editar un proveedor lo cambia con su id; sin nombre no se guarda", async () => {
    const { guardarProveedor } = montar();
    guardarProveedor.mockResolvedValue({ ok: true, datos: { ...fruver, enabled: false } });

    fireEvent.click(screen.getByLabelText("Editar Fruver La Cosecha"));
    fireEvent.change(screen.getByLabelText("Nombre del proveedor"), { target: { value: "  " } });
    fireEvent.click(screen.getByText("Guardar"));
    expect(toastError).toHaveBeenCalledWith("Escribe el nombre del proveedor.");
    expect(guardarProveedor).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText("Nombre del proveedor"), { target: { value: "Fruver La Cosecha" } });
    fireEvent.click(screen.getByLabelText("Proveedor activo"));
    fireEvent.click(screen.getByText("Guardar"));

    await waitFor(() =>
      expect(guardarProveedor).toHaveBeenCalledWith(
        "b1",
        { name: "Fruver La Cosecha", nit: "900123456", posCode: "T-77", enabled: false },
        "p1",
      ),
    );
    expect(await screen.findByText(/inactivo/)).toBeTruthy();
  });
});
