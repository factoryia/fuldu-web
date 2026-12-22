import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import type { FiltroDeCatalogo } from "@/lib/api";
import type { Product } from "@/types";

const cargar = vi.fn();
vi.mock("@/lib/actions/productos", () => ({
  productosEnLoteAction: vi.fn(),
  publicarProductoAction: vi.fn(),
  borrarProductoAction: vi.fn(),
  cargarProductosAction: (...args: unknown[]) => cargar(...args),
  idsDeProductosAction: vi.fn(),
}));
// Un objeto nuevo es una navegacion nueva: es lo unico que la tabla mira de aqui.
let parametros = {};
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => parametros,
}));
vi.mock("@/components/productos/importar-catalogo", () => ({ ImportarCatalogo: () => null }));

const { ProductosAdmin } = await import("./productos-admin");
const { useRutaDeProductos } = await import("./use-ruta-de-productos");

const pagina = (page: number, size = 6) => ({
  items: [
    { id: `p${page}`, title: `De la pagina ${page + 1}`, sku: "S", priceCents: 100, published: true, attributes: [], stockQuantity: 5 },
  ] as unknown as Product[],
  total: 90,
  page,
  size,
});

const lista = (page = 0, filtroInicial: FiltroDeCatalogo = {}) => (
  <ProductosAdmin
    businessId="b1"
    inicial={pagina(page)}
    filtroInicial={filtroInicial}
    facetas={{ categories: ["Cabello"], brands: [], attributes: [] }}
    puedeEditar
  />
);

function Volver({ negocio = "b1" }: { negocio?: string }) {
  return <a href={useRutaDeProductos(negocio)}>Volver</a>;
}
const destino = () => screen.getByRole("link", { name: "Volver" }).getAttribute("href");

beforeEach(() => {
  window.sessionStorage.clear();
  window.history.replaceState(null, "", "/admin/productos");
  cargar.mockReset();
  cargar.mockImplementation(async (_b: string, _f: FiltroDeCatalogo, p: { page: number; size: number }) => ({
    ok: true,
    pagina: pagina(p.page, p.size),
  }));
});
afterEach(cleanup);

it("al salir de la pagina 15, el producto sabe volver a la 15", async () => {
  const { unmount } = render(lista());
  fireEvent.click(screen.getByRole("button", { name: "15" }));
  await screen.findByText("De la pagina 15");
  expect(window.location.search).toBe("?pagina=15");
  unmount();

  render(<Volver />);
  expect(destino()).toBe("/admin/productos?pagina=15");
});

it("conserva tambien el filtro, y otro negocio no lo hereda", async () => {
  const { unmount } = render(lista());
  fireEvent.change(screen.getByRole("combobox", { name: "Filtrar por categoria" }), { target: { value: "Cabello" } });
  await waitFor(() => expect(window.location.search).toBe("?categoria=Cabello"));
  unmount();

  const { unmount: fuera } = render(<Volver />);
  expect(destino()).toBe("/admin/productos?categoria=Cabello");
  fuera();
  render(<Volver negocio="b2" />);
  expect(destino()).toBe("/admin/productos");
});

it("abre en la pagina y el filtro que trajo el servidor, sin pedirlos otra vez", () => {
  window.history.replaceState(null, "", "/admin/productos?categoria=Cabello&pagina=10");
  render(lista(9, { categoria: "Cabello" }));
  expect(screen.getByText("Pagina 10 de 15")).toBeTruthy();
  expect(cargar).not.toHaveBeenCalled();
});

it("con 'atras' del navegador manda la direccion y no los datos viejos", async () => {
  window.history.replaceState(null, "", "/admin/productos?pagina=10");
  render(lista(0));
  await screen.findByText("De la pagina 10");
  expect(cargar).toHaveBeenCalledWith("b1", {}, { page: 9, size: 6 });
});

it("volver a entrar por el menu empieza de cero", () => {
  window.sessionStorage.setItem("productos:vista:b1", "/admin/productos?pagina=10");
  const { unmount } = render(lista());
  unmount();
  render(<Volver />);
  expect(destino()).toBe("/admin/productos");
});

it("tocar Productos en el menu estando en la lista vuelve a la primera", async () => {
  window.history.replaceState(null, "", "/admin/productos?pagina=10");
  const { rerender } = render(lista(9));
  window.history.replaceState(null, "", "/admin/productos");
  parametros = {};
  rerender(lista(9));
  await screen.findByText("De la pagina 1");
  expect(window.location.search).toBe("");
});

it("una respuesta que llega despues de salir no mueve la direccion", async () => {
  let responder: (v: unknown) => void = () => {};
  cargar.mockImplementationOnce(() => new Promise((r) => (responder = r)));
  const { unmount } = render(lista());
  fireEvent.click(screen.getByRole("button", { name: "15" }));
  unmount();
  window.history.replaceState(null, "", "/admin/productos/p1/editar");
  responder({ ok: true, pagina: { ...pagina(14), items: [], total: 6 } });
  await new Promise((r) => setTimeout(r, 0));
  expect(window.location.pathname).toBe("/admin/productos/p1/editar");
});
