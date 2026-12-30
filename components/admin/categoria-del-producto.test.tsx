import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { ProductCategoryNode } from "@/types";

const crear = vi.fn();
vi.mock("@/lib/actions/categorias", () => ({ crearCategoriaAction: (...a: unknown[]) => crear(...a) }));

const { CategoriaDelProducto } = await import("./categoria-del-producto");

afterEach(() => {
  cleanup();
  crear.mockReset();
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

const ARBOL = [
  nodo("neveras", "Neveras", [nodo("nevecones", "Nevecones"), nodo("kits-n", "Kits")]),
  nodo("lavadoras", "Lavadoras", [nodo("kits-l", "Kits")]),
];

const enviado = (nombre: string) => document.querySelector<HTMLInputElement>(`input[name="${nombre}"]`)?.value;
const elegir = (etiqueta: string | null, valor: string) =>
  fireEvent.change(etiqueta ? screen.getByLabelText(etiqueta) : document.getElementById("category")!, {
    target: { value: valor },
  });

describe("la categoria del producto", () => {
  it("ofrece las subcategorias aunque ningun producto las use todavia", () => {
    render(<CategoriaDelProducto businessId="b" inicial="" arbol={ARBOL} />);
    expect(screen.queryByLabelText("Subcategoria")).toBeNull();
    elegir(null, "neveras");
    expect(enviado("category")).toBe("Neveras");
    elegir("Subcategoria", "nevecones");
    expect(enviado("category")).toBe("Nevecones");
    expect(enviado("categoryId")).toBeUndefined();
  });

  it("abre en la subcategoria que ya tiene, y al cambiar de principal la suelta", () => {
    render(<CategoriaDelProducto businessId="b" inicial="Nevecones" arbol={ARBOL} />);
    expect(screen.getByLabelText<HTMLSelectElement>("Subcategoria").value).toBe("nevecones");
    elegir(null, "lavadoras");
    expect(enviado("category")).toBe("Lavadoras");
  });

  it("conserva la de la carga original hasta que se elija otra", () => {
    render(<CategoriaDelProducto businessId="b" inicial="REFRIGERACION 2023" arbol={ARBOL} />);
    expect(enviado("category")).toBe("REFRIGERACION 2023");
    elegir(null, "");
    expect(enviado("category")).toBe("");
  });

  it("si dos se llaman igual, dice cual", () => {
    render(<CategoriaDelProducto businessId="b" inicial="Kits" inicialId="kits-l" arbol={ARBOL} />);
    expect(enviado("categoryId")).toBe("kits-l");
    elegir(null, "neveras");
    elegir("Subcategoria", "kits-n");
    expect(enviado("categoryId")).toBe("kits-n");
  });

  it("crea una subcategoria y la deja elegida", async () => {
    crear.mockResolvedValue({ categoria: nodo("vitrinas", "Vitrinas exhibidoras") });
    render(<CategoriaDelProducto businessId="b" inicial="Neveras" arbol={ARBOL} />);
    elegir("Subcategoria", "__nueva__");
    fireEvent.change(screen.getByLabelText("Nombre de la subcategoria nueva"), {
      target: { value: "Vitrinas exhibidoras" },
    });
    fireEvent.click(screen.getByText("Crear"));
    await waitFor(() => expect(enviado("category")).toBe("Vitrinas exhibidoras"));
    expect(crear).toHaveBeenCalledWith("b", { name: "Vitrinas exhibidoras", parentId: "neveras" });
  });
});
