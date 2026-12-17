import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const conectar = vi.fn();
vi.mock("@/lib/actions/templates", () => ({
  connectMetaAction: (...a: unknown[]) => conectar(...a),
}));

const { CambiarCuenta } = await import("./cambiar-cuenta");

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("Cambiar la cuenta de WhatsApp Business de las plantillas (Pachamama, 1-nov-2026)", () => {
  it("abre el formulario con la cuenta actual, conecta la nueva y se cierra", async () => {
    conectar.mockResolvedValue({ ok: true });
    render(<CambiarCuenta businessId="b" wabaId="1981239952579787" />);
    expect(screen.queryByRole("dialog")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Cambiar cuenta" }));
    const dialogo = screen.getByRole("dialog", { name: "Cambiar la cuenta de WhatsApp Business" });
    expect(dialogo.textContent).toContain("1981239952579787");

    fireEvent.change(screen.getByLabelText("Identificador de la cuenta de WhatsApp Business"), {
      target: { value: "949163001489022" },
    });
    fireEvent.change(screen.getByLabelText("Token de acceso"), { target: { value: "EAAG-prueba" } });
    fireEvent.click(screen.getByRole("button", { name: "Conectar" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    const datos = conectar.mock.calls[0]![2] as FormData;
    expect(datos.get("wabaId")).toBe("949163001489022");
  });

  it("si Meta rechaza las credenciales, el dialogo sigue abierto con el motivo", async () => {
    conectar.mockResolvedValue({
      fieldErrors: { accessToken: "Meta rechazo estas credenciales. Revisa el token y la WABA." },
      values: { wabaId: "949163001489022", phoneNumberId: "" },
    });
    render(<CambiarCuenta businessId="b" wabaId="1981239952579787" />);
    fireEvent.click(screen.getByRole("button", { name: "Cambiar cuenta" }));
    fireEvent.change(screen.getByLabelText("Identificador de la cuenta de WhatsApp Business"), {
      target: { value: "949163001489022" },
    });
    fireEvent.change(screen.getByLabelText("Token de acceso"), { target: { value: "malo" } });
    fireEvent.click(screen.getByRole("button", { name: "Conectar" }));

    await waitFor(() => expect(screen.getByText(/Meta rechazo estas credenciales/)).toBeTruthy());
    expect(screen.getByRole("dialog")).toBeTruthy();
  });
});
