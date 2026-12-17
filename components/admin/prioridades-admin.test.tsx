import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { PrioridadesState } from "@/lib/actions/prioridades";
import {
  AVISO_SIEMPRE,
  EXCEPCION_SIN_EFECTO,
  MARCA_SIN_PRODUCTOS,
  MARCA_SIN_VENTA,
  NO_SE_OFRECE,
  SOLO_LECTURA,
} from "@/lib/prioridades";
import type { CatalogPriorities, Product } from "@/types";

// Las acciones son de servidor: se prueba lo que la pantalla les manda y que
// pinta con lo que devuelven, sea el estado guardado o un error.
const priorizar = vi.fn();
const deProducto = vi.fn();
vi.mock("@/lib/actions/prioridades", () => ({
  priorizarMarcaAction: (...args: unknown[]) => priorizar(...args),
  prioridadDeProductoAction: (...args: unknown[]) => deProducto(...args),
}));
const avisos = { success: vi.fn(), error: vi.fn() };
vi.mock("@/lib/toast", () => ({ toast: avisos }));

const { PrioridadesAdmin } = await import("./prioridades-admin");

const NEGOCIO = "b0000000-0000-0000-0000-000000000001";

function producto(id: string, title: string, brand: string | null, extra: Partial<Product> = {}): Product {
  return {
    id,
    sku: `SKU-${id}`,
    title,
    description: null,
    priceCents: 2_000_000,
    salePriceCents: null,
    currency: "COP",
    available: true,
    published: true,
    category: "Maquillaje",
    imageUrl: null,
    stockQuantity: null,
    updatedAt: "2026-10-20T15:00:00Z",
    brand,
    unit: "UNIDAD",
    unitShort: "und",
    attributes: [],
    ...extra,
  };
}

const PRODUCTOS = [
  producto("p1", "Labial Rojo", "Kaba"),
  producto("p2", "Labial Mate", "Kaba"),
  producto("p3", "Labial Nude", "Kaba"),
  producto("p4", "Crema Karite", "Anyeluz", { published: false }),
  producto("p5", "Gel Aloe", "Anyeluz", { stockQuantity: 0 }),
  producto("p6", "Aceite Sin Marca", null, { priceCents: 0 }),
  producto("p7", "Labial Viejo", "Beta"),
];

const ESTADO: CatalogPriorities = {
  externalStore: null,
  brands: [
    { key: "anyeluz", label: "Anyeluz", spellings: ["Anyeluz"], products: 2, sellable: 0, prioritized: false },
    { key: "beta", label: "Beta", spellings: ["BETA", "Beta"], products: 1, sellable: 1, prioritized: false },
    { key: "kaba", label: "Kaba", spellings: ["Kaba"], products: 3, sellable: 3, prioritized: true },
    { key: "l'oreal", label: "L'Oreal", spellings: [], products: 0, sellable: 0, prioritized: true },
  ],
  products: [
    { productId: "p1", rule: "PRIORITARIO", effective: "PRIORITARIO", origin: "PRODUCTO", withoutEffect: false },
    { productId: "p2", rule: null, effective: "PRIORITARIO", origin: "MARCA", withoutEffect: false },
    { productId: "p3", rule: "ESTANDAR", effective: "ESTANDAR", origin: "PRODUCTO", withoutEffect: false },
    { productId: "p6", rule: "PRIORITARIO", effective: "PRIORITARIO", origin: "PRODUCTO", withoutEffect: false },
    { productId: "p7", rule: "ESTANDAR", effective: "ESTANDAR", origin: "PRODUCTO", withoutEffect: true },
  ],
};

function pintar(cambios: Partial<{ prioridades: CatalogPriorities; productos: Product[]; puedeEditar: boolean }> = {}) {
  return render(
    <PrioridadesAdmin
      businessId={NEGOCIO}
      prioridades={cambios.prioridades ?? ESTADO}
      productos={cambios.productos ?? PRODUCTOS}
      puedeEditar={cambios.puedeEditar ?? true}
    />,
  );
}

function casilla(marca: string) {
  return screen.getByRole("checkbox", { name: `Priorizar ${marca}` }) as HTMLInputElement;
}

function marcasEnOrden() {
  return screen.getAllByRole("checkbox").map((c) => c.getAttribute("aria-label"));
}

function aProductos() {
  fireEvent.click(screen.getByRole("tab", { name: "Productos" }));
}

function regla(titulo: string) {
  return screen.getByLabelText(`Regla de prioridad de ${titulo}`) as HTMLSelectElement;
}

function opciones(select: HTMLSelectElement) {
  return Array.from(select.options).map((o) => o.text);
}

function fila(texto: string) {
  return screen.getByText(texto).closest("tr") as HTMLElement;
}

/** Una respuesta que se resuelve cuando la prueba quiere: para ver la fila mientras guarda. */
function diferida() {
  let resolver!: (v: PrioridadesState) => void;
  const promesa = new Promise<PrioridadesState>((r) => (resolver = r));
  return { promesa, resolver };
}

beforeEach(() => {
  priorizar.mockReset();
  deProducto.mockReset();
  avisos.success.mockReset();
  avisos.error.mockReset();
});

afterEach(() => cleanup());

describe("Tienda > Prioridades: marcas", () => {
  it("lista las marcas con sus conteos y escrituras, las prioritarias primero", () => {
    pintar();

    expect(screen.getByRole("heading", { name: "Prioridades del agente" })).toBeTruthy();
    expect(screen.getByText(AVISO_SIEMPRE)).toBeTruthy();
    expect(marcasEnOrden()).toEqual(["Priorizar Kaba", "Priorizar Anyeluz", "Priorizar Beta"]);
    expect(casilla("Kaba").checked).toBe(true);
    expect(casilla("Anyeluz").checked).toBe(false);
    expect(within(fila("Kaba")).getByText(/3 productos · 3 a la venta/)).toBeTruthy();
    expect(within(fila("Beta")).getByText("Tambien escrita: BETA")).toBeTruthy();
    expect(within(fila("Anyeluz")).getByText(MARCA_SIN_VENTA)).toBeTruthy();
  });

  it("busca por nombre y filtra las prioritarias", () => {
    pintar();

    fireEvent.change(screen.getByRole("searchbox", { name: "Buscar marca" }), { target: { value: "anye" } });
    expect(marcasEnOrden()).toEqual(["Priorizar Anyeluz"]);

    fireEvent.change(screen.getByRole("searchbox", { name: "Buscar marca" }), { target: { value: "" } });
    fireEvent.change(screen.getByDisplayValue("Todas"), { target: { value: "prioritarias" } });
    expect(marcasEnOrden()).toEqual(["Priorizar Kaba"]);
  });

  it("al activar una marca solo su fila espera, y despues pinta lo que guardo el servidor", async () => {
    const respuesta = diferida();
    priorizar.mockReturnValue(respuesta.promesa);
    pintar();
    const anyeluz = casilla("Anyeluz");
    anyeluz.focus();

    fireEvent.click(anyeluz);

    expect(priorizar).toHaveBeenCalledWith(NEGOCIO, "Anyeluz", true);
    await waitFor(() => expect(anyeluz.getAttribute("aria-busy")).toBe("true"));
    expect(casilla("Beta").getAttribute("aria-busy")).toBeNull();
    expect(casilla("Beta").disabled).toBe(false);
    fireEvent.click(anyeluz);
    expect(priorizar).toHaveBeenCalledTimes(1);

    const guardado: CatalogPriorities = {
      ...ESTADO,
      brands: ESTADO.brands.map((m) => (m.key === "anyeluz" ? { ...m, prioritized: true } : m)),
    };
    respuesta.resolver({ prioridades: guardado });

    await waitFor(() => expect(casilla("Anyeluz").checked).toBe(true));
    expect(casilla("Anyeluz").getAttribute("aria-busy")).toBeNull();
    // La fila no salta mientras se trabaja en la pestana: el foco se queda donde estaba.
    expect(marcasEnOrden()).toEqual(["Priorizar Kaba", "Priorizar Anyeluz", "Priorizar Beta"]);
    expect(avisos.success).toHaveBeenCalledWith("Anyeluz ahora es prioritaria.");
    expect(screen.getByRole("status").textContent).toBe("Anyeluz ahora es prioritaria.");
    expect(document.activeElement).toBe(casilla("Anyeluz"));

    // Al volver a la pestana, las prioritarias van primero otra vez.
    aProductos();
    fireEvent.click(screen.getByRole("tab", { name: "Marcas" }));
    expect(marcasEnOrden()).toEqual(["Priorizar Anyeluz", "Priorizar Kaba", "Priorizar Beta"]);
  });

  it("si el servidor no lo guarda, la casilla vuelve a lo guardado y se dice por que", async () => {
    priorizar.mockResolvedValue({ error: "No tienes permiso para esta accion" });
    pintar();

    fireEvent.click(casilla("Beta"));

    await waitFor(() => expect(avisos.error).toHaveBeenCalledWith("No tienes permiso para esta accion"));
    expect(casilla("Beta").checked).toBe(false);
    expect(screen.getByRole("status").textContent).toBe("No tienes permiso para esta accion");
    expect(avisos.success).not.toHaveBeenCalled();
  });

  it("las priorizadas sin productos van aparte y se pueden quitar", async () => {
    priorizar.mockResolvedValue({ prioridades: { ...ESTADO, brands: ESTADO.brands.slice(0, 3) } });
    pintar();

    expect(screen.getByText(MARCA_SIN_PRODUCTOS)).toBeTruthy();
    expect(marcasEnOrden()).not.toContain("Priorizar L'Oreal");
    fireEvent.click(screen.getByRole("button", { name: "Quitar la prioridad de L'Oreal" }));

    expect(priorizar).toHaveBeenCalledWith(NEGOCIO, "L'Oreal", false);
    await waitFor(() => expect(screen.queryByText(MARCA_SIN_PRODUCTOS)).toBeNull());
  });

  it("sin marcas en el catalogo: estado vacio con enlace a Productos", () => {
    pintar({ prioridades: { ...ESTADO, brands: [] } });

    expect(screen.getByText("Tus productos no tienen marca todavia")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Ir a Productos" }).getAttribute("href")).toBe("/admin/productos");
  });
});

describe("Tienda > Prioridades: productos", () => {
  it("cada producto dice su prioridad y su estado en texto", () => {
    pintar();
    aProductos();

    expect(within(fila("Labial Rojo")).getByText("Prioritario · por el producto")).toBeTruthy();
    expect(within(fila("Labial Mate")).getByText("Prioritario · por su marca")).toBeTruthy();
    expect(within(fila("Labial Nude")).getByText("Estandar · excepcion")).toBeTruthy();
    expect(within(fila("Crema Karite")).getByText("Estandar")).toBeTruthy();
    expect(within(fila("Crema Karite")).getByText("Oculto")).toBeTruthy();
    expect(within(fila("Gel Aloe")).getByText("Agotado")).toBeTruthy();
    expect(within(fila("Aceite Sin Marca")).getByText("Sin precio")).toBeTruthy();
    expect(within(fila("Labial Rojo")).getByText("A la venta")).toBeTruthy();
    expect(screen.getAllByText(NO_SE_OFRECE)).toHaveLength(3);
    expect(within(fila("Labial Viejo")).getByText(EXCEPCION_SIN_EFECTO)).toBeTruthy();
    expect(within(fila("Labial Rojo")).getByText("SKU-p1 · Kaba")).toBeTruthy();
  });

  it("las opciones del control dependen de la marca y de la regla que ya tiene", () => {
    pintar();
    aProductos();

    expect(opciones(regla("Labial Mate"))).toEqual(["Heredar de la marca", "Prioritario", "Estandar (excepcion)"]);
    expect(regla("Labial Mate").value).toBe("");
    expect(opciones(regla("Aceite Sin Marca"))).toEqual(["Sin prioridad", "Prioritario"]);
    expect(regla("Aceite Sin Marca").value).toBe("PRIORITARIO");
    expect(opciones(regla("Labial Viejo"))).toEqual(["Sin prioridad", "Prioritario", "Estandar (excepcion)"]);
    expect(regla("Labial Viejo").value).toBe("ESTANDAR");
    expect(opciones(regla("Crema Karite"))).toEqual(["Sin prioridad", "Prioritario"]);
  });

  it("cambiar la regla manda el nivel, o null para quitarla, y pinta lo guardado", async () => {
    const guardado: CatalogPriorities = {
      ...ESTADO,
      products: ESTADO.products.map((p) =>
        p.productId === "p2" ? { ...p, rule: "ESTANDAR", effective: "ESTANDAR", origin: "PRODUCTO" } : p,
      ),
    };
    deProducto.mockResolvedValue({ prioridades: guardado });
    pintar();
    aProductos();
    const mate = regla("Labial Mate");
    mate.focus();

    fireEvent.change(mate, { target: { value: "ESTANDAR" } });

    expect(deProducto).toHaveBeenCalledWith(NEGOCIO, "p2", "ESTANDAR");
    await waitFor(() => expect(within(fila("Labial Mate")).getByText("Estandar · excepcion")).toBeTruthy());
    expect(regla("Labial Mate").value).toBe("ESTANDAR");
    expect(document.activeElement).toBe(regla("Labial Mate"));
    expect(avisos.success).toHaveBeenCalledWith("Prioridad de Labial Mate guardada.");

    fireEvent.change(regla("Labial Viejo"), { target: { value: "" } });
    expect(deProducto).toHaveBeenLastCalledWith(NEGOCIO, "p7", null);
  });

  it("si no se guarda, el control vuelve a la regla guardada", async () => {
    deProducto.mockResolvedValue({ error: "La marca de este producto no es prioritaria: no hace falta una excepcion." });
    pintar();
    aProductos();

    fireEvent.change(regla("Aceite Sin Marca"), { target: { value: "" } });

    await waitFor(() => expect(avisos.error).toHaveBeenCalled());
    expect(regla("Aceite Sin Marca").value).toBe("PRIORITARIO");
  });

  it("busca por nombre, codigo o marca y filtra por prioridad, regla propia o excepcion sin efecto", () => {
    pintar();
    aProductos();
    const titulos = () => screen.getAllByLabelText(/Regla de prioridad de /).map((s) => s.id);

    fireEvent.change(screen.getByRole("searchbox", { name: "Buscar producto" }), { target: { value: "kaba" } });
    expect(titulos()).toEqual(["prioridad-p1", "prioridad-p2", "prioridad-p3"]);
    fireEvent.change(screen.getByRole("searchbox", { name: "Buscar producto" }), { target: { value: "sku-p6" } });
    expect(titulos()).toEqual(["prioridad-p6"]);

    fireEvent.change(screen.getByRole("searchbox", { name: "Buscar producto" }), { target: { value: "" } });
    const filtro = screen.getByDisplayValue("Todos");
    fireEvent.change(filtro, { target: { value: "con-prioridad" } });
    expect(titulos()).toEqual(["prioridad-p1", "prioridad-p2", "prioridad-p6"]);
    fireEvent.change(filtro, { target: { value: "regla-propia" } });
    expect(titulos()).toEqual(["prioridad-p1", "prioridad-p3", "prioridad-p6", "prioridad-p7"]);
    fireEvent.change(filtro, { target: { value: "sin-efecto" } });
    expect(titulos()).toEqual(["prioridad-p7"]);
  });
});

describe("Tienda > Prioridades: permisos y avisos", () => {
  it("sin MANAGE_SETTINGS se puede mirar pero no cambiar", () => {
    pintar({ puedeEditar: false });

    expect(screen.getByText(SOLO_LECTURA)).toBeTruthy();
    expect(casilla("Kaba").disabled).toBe(true);
    expect((screen.getByRole("button", { name: "Quitar la prioridad de L'Oreal" }) as HTMLButtonElement).disabled).toBe(
      true,
    );
    fireEvent.click(casilla("Anyeluz"));
    aProductos();
    expect(regla("Labial Mate").disabled).toBe(true);
    expect(priorizar).not.toHaveBeenCalled();
    expect(deProducto).not.toHaveBeenCalled();
  });

  it("con WooCommerce conectado avisa que estas reglas no le cambian nada, y deja preparar las del catalogo", () => {
    pintar({ prioridades: { ...ESTADO, externalStore: { connected: true, domain: "tienda.com" } } });

    expect(
      screen.getByText(
        "Tu agente consulta tu tienda tienda.com. Estas prioridades solo aplican al catalogo de mezzi, asi que hoy no cambian lo que recomienda.",
      ),
    ).toBeTruthy();
    expect(casilla("Anyeluz").disabled).toBe(false);
  });

  it("sin tienda externa no aparece ese aviso", () => {
    pintar();
    expect(screen.queryByText(/Tu agente consulta tu tienda/)).toBeNull();
  });
});
