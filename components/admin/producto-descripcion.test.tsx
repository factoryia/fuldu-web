import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Product } from "@/types";

/**
 * La descripcion con formato en las dos pantallas del panel que la usan: el
 * formulario de editar (que el formato guardado vuelva al editor y al campo
 * que se envia) y el detalle del producto (que se lea con su formato y sin lo
 * que no se permite).
 */
vi.mock("@/lib/actions/categorias", () => ({ crearCategoriaAction: vi.fn() }));
vi.mock("@/lib/actions/productos", () => ({
  guardarProductoAction: vi.fn(),
  leerFichaTecnicaAction: vi.fn(),
  borrarProductoAction: vi.fn(),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
// Las fotos y la ficha tienen sus propias pruebas.
vi.mock("@/components/ui/galeria-de-fotos", () => ({ GaleriaDeFotos: () => null }));
vi.mock("@/components/admin/ficha-de-producto", () => ({ AtributosEditor: () => null }));
// La ficha trae la seccion de inventario (Fase 2): sus acciones son de servidor.
vi.mock("@/lib/actions/inventario", () => ({ cambiarUmbralAction: vi.fn(), dejarDeLlevarAction: vi.fn(), registrarOperacionAction: vi.fn() }));

const { ProductoFormularioPagina } = await import("./producto-formulario-pagina");
const { ProductoDetalleAdmin } = await import("./producto-detalle-admin");

beforeEach(() => {
  // jsdom no implementa los comandos de edicion del navegador.
  Object.defineProperty(document, "execCommand", { value: vi.fn(() => true), configurable: true, writable: true });
  Object.defineProperty(document, "queryCommandState", { value: vi.fn(() => false), configurable: true, writable: true });
});

afterEach(() => cleanup());

const CREMA: Product = {
  id: "p1",
  sku: "crema-1",
  title: "Crema corporal",
  description: null,
  priceCents: 5_000_000,
  salePriceCents: null,
  currency: "COP",
  available: true,
  published: true,
  category: "Cuerpo",
  imageUrl: null,
  stockQuantity: null,
  updatedAt: "2026-10-23T00:00:00Z",
  brand: null,
  unit: "UNIDAD",
  unitShort: "und",
  attributes: [],
};

const CON_FORMATO =
  '<p style="text-align: center"><strong>Hidrata</strong> <em>24 h</em></p>' +
  '<ul><li>Sin parabenos</li></ul><p><a href="https://tienda.com/" target="_blank" rel="noopener noreferrer nofollow">Ver</a></p>';

describe("editar un producto: la descripcion guardada vuelve con su formato", () => {
  it("el editor la muestra con formato y el campo que se envia la lleva igual", () => {
    const { container } = render(
      <ProductoFormularioPagina businessId="b1" producto={{ ...CREMA, description: CON_FORMATO }} modo="editar" />,
    );

    const editor = screen.getByRole("textbox", { name: "Descripcion" });
    expect(editor.id).toBe("description");
    expect(editor.querySelector("strong")?.textContent).toBe("Hidrata");
    expect(editor.querySelector("ul li")?.textContent).toBe("Sin parabenos");
    expect(container.querySelector<HTMLInputElement>('input[name="description"]')?.value).toBe(CON_FORMATO);
    expect(screen.queryByRole("button", { name: /imagen/i })).toBeNull();
  });
});

describe("el detalle del producto: la descripcion se lee con su formato", () => {
  it("negrita, listas, alineacion y enlaces, sin imagenes ni scripts", () => {
    const { container } = render(
      <ProductoDetalleAdmin
        businessId="b1"
        producto={{ ...CREMA, description: `${CON_FORMATO}<img src="x" onerror="alert(1)"><script>alert(1)</script>` }}
        puedeEditar={false}
      />,
    );

    const descripcion = container.querySelector(".descripcion-producto")!;
    expect(descripcion.innerHTML).toBe(CON_FORMATO);
    expect(descripcion.querySelector("img, script")).toBeNull();
  });

  it("la de antes del editor sale en renglones, como antes", () => {
    const { container } = render(
      <ProductoDetalleAdmin businessId="b1" producto={{ ...CREMA, description: "Hasta 25 personas\nPiscina <y> BBQ" }} puedeEditar={false} />,
    );

    const renglones = Array.from(container.querySelectorAll(".descripcion-producto p")).map((p) => p.textContent);
    expect(renglones).toEqual(["Hasta 25 personas", "Piscina <y> BBQ"]);
  });

  it("sin descripcion lo dice", () => {
    render(<ProductoDetalleAdmin businessId="b1" producto={CREMA} puedeEditar={false} />);

    expect(screen.getByText("Sin descripcion todavia.")).toBeTruthy();
  });
});
