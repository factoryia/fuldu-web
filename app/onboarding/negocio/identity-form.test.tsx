import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { Setup } from "@/types";

// La accion es de servidor: aqui se prueba la pantalla.
const guardar = vi.fn();
vi.mock("@/lib/actions/onboarding", () => ({
  saveIdentityAction: (...args: unknown[]) => guardar(...args),
}));
vi.mock("@/lib/actions/auth", () => ({ salirDelRegistroAction: vi.fn() }));

const { IdentityForm } = await import("./identity-form");

afterEach(() => {
  cleanup();
  guardar.mockReset();
});

const SETUP = {
  name: "THE BODY SHOP",
  legalType: null,
  taxId: null,
  logoKey: "negocio/logo-viejo.png",
  logoUrl: "https://almacen.test/logo-viejo.png",
} as unknown as Setup;

describe("ONB-02 paso 'Cuentanos de tu negocio'", () => {
  it("si el servidor rechaza un dato, lo escrito se queda (antes React lo vaciaba)", async () => {
    guardar.mockResolvedValue({ fieldErrors: { taxId: "La cedula son entre 5 y 10 numeros" } });
    render(<IdentityForm setup={SETUP} />);

    fireEvent.click(screen.getByText("Persona natural"));
    fireEvent.change(screen.getByLabelText("Cedula"), { target: { value: "12" } });
    fireEvent.click(screen.getByRole("button", { name: /continuar/i }));

    expect(await screen.findByText(/entre 5 y 10 numeros/)).toBeTruthy();
    expect((screen.getByLabelText("Nombre del negocio") as HTMLInputElement).value).toBe("THE BODY SHOP");
    expect((screen.getByLabelText("Cedula") as HTMLInputElement).value).toBe("12");
  });

  it("el logo guardado viaja en logoKey (volver y continuar no lo borra); Quitar si lo borra", async () => {
    guardar.mockResolvedValue({});
    render(<IdentityForm setup={{ ...SETUP, legalType: "NATURAL", taxId: "1020304050" } as Setup} />);

    fireEvent.click(screen.getByRole("button", { name: /continuar/i }));
    await waitFor(() => expect(guardar).toHaveBeenCalledTimes(1));
    expect((guardar.mock.calls[0][1] as FormData).get("logoKey")).toBe("negocio/logo-viejo.png");

    fireEvent.click(screen.getByRole("button", { name: /quitar/i }));
    fireEvent.click(screen.getByRole("button", { name: /continuar/i }));
    await waitFor(() => expect(guardar).toHaveBeenCalledTimes(2));
    expect((guardar.mock.calls[1][1] as FormData).get("logoKey")).toBe("");
  });

  it("un logo de mas de 2 MB o en SVG se rechaza al elegirlo", () => {
    const { container } = render(<IdentityForm setup={{ ...SETUP, logoKey: null, logoUrl: null } as Setup} />);
    const archivo = container.querySelector('input[type="file"]') as HTMLInputElement;

    const pesado = new File([new Uint8Array(3 * 1024 * 1024)], "logo.png", { type: "image/png" });
    fireEvent.change(archivo, { target: { files: [pesado] } });
    expect(screen.getByText(/pesa 3.0 MB. Maximo 2 MB/)).toBeTruthy();

    const svg = new File(["<svg/>"], "logo.svg", { type: "image/svg+xml" });
    fireEvent.change(archivo, { target: { files: [svg] } });
    expect(screen.getByText(/El SVG no se admite/)).toBeTruthy();
  });

  it("Empresa cambia las etiquetas a NIT y nombre de la empresa", () => {
    render(<IdentityForm setup={SETUP} />);
    fireEvent.click(screen.getByText("Empresa"));
    expect(screen.getByLabelText("NIT")).toBeTruthy();
    expect(screen.getByLabelText("Nombre de la empresa")).toBeTruthy();
  });
});
