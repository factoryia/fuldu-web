import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/actions/tienda-conectada", () => ({
  guardarCatalogoDeMetaAction: vi.fn(),
}));

const { VenderAdmin } = await import("./vender-admin");

afterEach(cleanup);

describe("Vender por enlace: el feed y el ID del catalogo de Meta juntos (Urbrands, 5 nov 2026)", () => {
  it("debajo del feed sale el campo para pegar el ID del catalogo, con el guardado", () => {
    render(
      <VenderAdmin
        enlace="https://tienda.example"
        feedMeta="https://api.example/api/tiendas/urbrands/meta-feed.csv"
        businessId="b1"
        catalogId="1106536348891236"
      />,
    );
    const campo = screen.getByLabelText("ID del catálogo") as HTMLInputElement;
    expect(campo.value).toBe("1106536348891236");
  });

  it("sin el negocio no sale el campo", () => {
    render(<VenderAdmin enlace="https://tienda.example" feedMeta={null} />);
    expect(screen.queryByLabelText("ID del catálogo")).toBeNull();
  });
});
