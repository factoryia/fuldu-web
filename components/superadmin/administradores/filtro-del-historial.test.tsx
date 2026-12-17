import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

/**
 * El filtro escribe en la URL y deja que el servidor vuelva a pedir la pagina:
 * lo que se comprueba es a donde manda, no lo que pinta despues.
 */
const push = vi.fn();
let actuales = new URLSearchParams();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
  useSearchParams: () => actuales,
}));

const { FiltroDelHistorial } = await import("./filtro-del-historial");

const RUTA = "/superadmin/administradores";

afterEach(() => {
  cleanup();
  push.mockReset();
  actuales = new URLSearchParams();
});

describe("el filtro del historial", () => {
  it("elegir una clase de movimiento la pone en la URL y vuelve a la primera pagina", () => {
    actuales = new URLSearchParams("page=4");
    render(<FiltroDelHistorial accion={null} basePath={RUTA} />);

    fireEvent.change(screen.getByRole("combobox", { name: "Mostrar en el historial" }), {
      target: { value: "SUPER_ADMIN_CREATED" },
    });

    expect(push).toHaveBeenCalledWith(`${RUTA}?action=SUPER_ADMIN_CREATED`, { scroll: false });
  });

  it("volver a Todo deja la URL limpia", () => {
    actuales = new URLSearchParams("action=SUPER_ADMIN_ACCESS_DENIED&page=2");
    render(<FiltroDelHistorial accion="SUPER_ADMIN_ACCESS_DENIED" basePath={RUTA} />);

    fireEvent.change(screen.getByRole("combobox", { name: "Mostrar en el historial" }), {
      target: { value: "" },
    });

    expect(push).toHaveBeenCalledWith(RUTA, { scroll: false });
  });

  it("ensena la eleccion que viene en la URL", () => {
    render(<FiltroDelHistorial accion="SUPER_ADMIN_DEACTIVATED" basePath={RUTA} />);

    const select = screen.getByRole("combobox", {
      name: "Mostrar en el historial",
    }) as HTMLSelectElement;
    expect(select.value).toBe("SUPER_ADMIN_DEACTIVATED");
    expect(screen.getByRole("option", { name: "Accesos negados" })).toBeTruthy();
  });
});
