import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const guardar = vi.fn();
vi.mock("@/lib/actions/tienda-conectada", () => ({
  guardarCatalogoDeMetaAction: (...a: unknown[]) => guardar(...a),
}));

const { CatalogoDeMetaForm } = await import("./catalogo-de-meta-form");

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("Catálogo de Meta para WhatsApp (The Body Shop, 23 oct 2026)", () => {
  it("muestra el ID guardado y al guardar manda el nuevo", async () => {
    guardar.mockResolvedValue({ guardadoAt: 1, catalogId: "999" });
    render(<CatalogoDeMetaForm businessId="b1" catalogId="1131043999388808" />);

    const campo = screen.getByLabelText("ID del catálogo") as HTMLInputElement;
    expect(campo.value).toBe("1131043999388808");
    fireEvent.change(campo, { target: { value: "999" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() => expect(guardar).toHaveBeenCalled());
    const fd = guardar.mock.calls[0]![2] as FormData;
    expect(fd.get("catalogId")).toBe("999");
    expect(await screen.findByText("Guardado: el agente usa el catálogo 999.")).toBeTruthy();
  });

  it("sin ID guardado lo dice, y el campo no trae el ID de otro negocio de ejemplo", () => {
    render(<CatalogoDeMetaForm businessId="b1" catalogId={null} />);
    const campo = screen.getByLabelText("ID del catálogo") as HTMLInputElement;
    expect(campo.value).toBe("");
    expect(campo.placeholder).not.toMatch(/\d/);
    expect(screen.getByText("Sin ID guardado: el agente manda fichas con foto.")).toBeTruthy();
  });
});
