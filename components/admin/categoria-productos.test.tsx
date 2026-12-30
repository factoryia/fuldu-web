import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { ProductCategoryNode, ProductoConCategoria } from "@/types";

const asociar = vi.fn();
const retirar = vi.fn();
vi.mock("@/lib/actions/categorias", () => ({
  asociarProductosAction: (...a: unknown[]) => asociar(...a),
  retirarProductosAction: (...a: unknown[]) => retirar(...a),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));

const { CategoriaProductos } = await import("./categoria-productos");

// jsdom no trae el <dialog> modal.
HTMLDialogElement.prototype.showModal = function () {
  this.open = true;
};

afterEach(() => {
  cleanup();
  asociar.mockReset();
  retirar.mockReset();
});

const nodo = (id: string, name: string, children: ProductCategoryNode[] = []): ProductCategoryNode => ({
  id,
  name,
  slug: id,
  parentId: null,
  position: 0,
  products: 0,
  createdAt: "2026-12-29",
  children,
});
const ARBOL = [nodo("neveras", "Neveras", [nodo("nevecones", "Nevecones")])];

const p = (id: string, title: string, categoryId: string | null, category: string | null): ProductoConCategoria => ({
  id,
  sku: id,
  title,
  brand: null,
  published: true,
  priceCents: 100,
  categoryId,
  category,
});
const PRODUCTOS = [
  p("1", "Nevecón Samsung", "nevecones", "Nevecones"),
  p("2", "Nevera Haceb", "neveras", "Neveras"),
  p("3", "Side by Side LG", null, "REFRIGERACION 2023"),
];

const pintar = (categoriaId: string, puedeEditar = true) =>
  render(
    <CategoriaProductos
      businessId="b"
      categoriaId={categoriaId}
      arbol={ARBOL}
      productos={PRODUCTOS}
      puedeEditar={puedeEditar}
    />,
  );

describe("los productos de una categoria", () => {
  it("la subcategoria muestra solo los suyos; la principal, agrupados", () => {
    pintar("nevecones");
    expect(screen.getByText("Nevecón Samsung")).toBeTruthy();
    expect(screen.queryByText("Nevera Haceb")).toBeNull();
    cleanup();
    pintar("neveras");
    expect(within(screen.getByRole("region", { name: "Nevecones" })).getByText("Nevecón Samsung")).toBeTruthy();
    expect(within(screen.getByRole("region", { name: "Neveras" })).getByText("Nevera Haceb")).toBeTruthy();
  });

  it("asocia cualquiera del catalogo, traiga la categoria que traiga", async () => {
    asociar.mockResolvedValue({});
    pintar("nevecones");
    fireEvent.click(screen.getByText("Asociar productos"));
    const dialogo = screen.getByRole("dialog");
    expect(within(dialogo).getByText(/REFRIGERACION 2023 \(de la carga original\)/)).toBeTruthy();
    expect(within(dialogo).queryByText("Nevecón Samsung")).toBeNull();
    fireEvent.click(within(dialogo).getByLabelText("Elegir Side by Side LG"));
    fireEvent.click(within(dialogo).getByText("Asociar 1 producto"));
    await waitFor(() => expect(asociar).toHaveBeenCalledWith("b", "nevecones", ["3"]));
  });

  it("retira cada producto de la categoria en la que esta", async () => {
    retirar.mockResolvedValue({});
    pintar("neveras");
    fireEvent.click(screen.getByLabelText("Elegir Nevecón Samsung"));
    fireEvent.click(screen.getByLabelText("Elegir Nevera Haceb"));
    fireEvent.click(screen.getByText("Retirar"));
    await waitFor(() => expect(retirar).toHaveBeenCalledTimes(2));
    expect(retirar).toHaveBeenCalledWith("b", "nevecones", ["1"]);
    expect(retirar).toHaveBeenCalledWith("b", "neveras", ["2"]);
  });

  it("lo elegido que la busqueda esconde no se mueve", async () => {
    asociar.mockResolvedValue({});
    pintar("neveras");
    fireEvent.click(screen.getByLabelText("Elegir Nevecón Samsung"));
    fireEvent.click(screen.getByLabelText("Elegir Nevera Haceb"));
    fireEvent.change(screen.getByLabelText("Buscar en la categoria"), { target: { value: "nevecon" } });
    fireEvent.change(screen.getByLabelText("Pasar a otra categoria"), { target: { value: "neveras" } });
    await waitFor(() => expect(asociar).toHaveBeenCalledWith("b", "neveras", ["1"]));
  });

  it("sin permiso de editar solo se ven", () => {
    pintar("neveras", false);
    expect(screen.queryByText("Asociar productos")).toBeNull();
    expect(screen.queryAllByRole("checkbox")).toHaveLength(0);
  });
});
