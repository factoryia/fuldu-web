import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { FiltroDeCatalogo } from "@/lib/api";
import type { InventoryState, Product } from "@/types";

const cargar = vi.fn();
vi.mock("@/lib/actions/productos", () => ({
  cargarProductosAction: (...args: unknown[]) => cargar(...args),
}));
const existencias = vi.fn();
vi.mock("@/lib/actions/ubicaciones", () => ({
  existenciasDelProductoAction: (...args: unknown[]) => existencias(...args),
}));
const registrar = vi.fn();
const estadoDeInventario = vi.fn();
vi.mock("@/lib/actions/inventario", () => ({
  registrarOperacionAction: (...args: unknown[]) => registrar(...args),
  estadoDeInventarioAction: (...args: unknown[]) => estadoDeInventario(...args),
  empezarALlevarAction: vi.fn(),
  cambiarAjustesDeInventarioAction: vi.fn(),
}));

const { InventarioAdmin } = await import("./inventario-admin");

const NEGOCIO = "b0000000-0000-0000-0000-000000000001";

const p = (n: number, title: string): Product => ({
  id: `p${n}`, sku: `SKU-${n}`, title, description: null, priceCents: 100, salePriceCents: null, currency: "COP",
  available: true, published: true, category: null, imageUrl: null, stockQuantity: n, updatedAt: "2026-10-20",
  brand: null, unit: "UNIDAD", unitShort: "und", attributes: [],
});
const CATALOGO = [p(1, "Crema corporal"), p(2, "Jabon de karite"), p(3, "Crema de manos")];

const ESTADO: InventoryState = {
  source: "MEZZI", lowStockThreshold: 5, products: 4, tracked: 3, untracked: 1, outOfStock: 0, lowStock: 3,
};

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  registrar.mockReset();
  estadoDeInventario.mockReset();
  estadoDeInventario.mockResolvedValue({ ok: true, valor: { ...ESTADO, lowStock: 2 } });
  cargar.mockReset();
  cargar.mockImplementation(async (_b: string, f: FiltroDeCatalogo, { page, size }: { page: number; size: number }) => {
    const filas = CATALOGO.filter((x) => !f.q || x.title.toLowerCase().includes(f.q.toLowerCase()));
    return { ok: true, pagina: { items: filas.slice(page * size, page * size + size), total: filas.length, page, size } };
  });
});

afterEach(cleanup);

describe("Tienda > Inventario", () => {
  it("el buscador busca en el backend (antes no estaba conectado a nada)", async () => {
    render(<InventarioAdmin businessId={NEGOCIO} inicial={{ items: CATALOGO, total: 3, page: 0, size: 24 }} />);

    fireEvent.change(screen.getByPlaceholderText("Buscar producto"), { target: { value: "crema" } });

    await waitFor(() => expect(screen.queryByText("Jabon de karite")).toBeNull());
    expect(screen.getByText("Crema de manos")).toBeTruthy();
    expect(cargar).toHaveBeenCalledWith(NEGOCIO, { q: "crema" }, { page: 0, size: 24 });
  });

  it("una busqueda sin resultados no se confunde con un inventario vacio", async () => {
    render(<InventarioAdmin businessId={NEGOCIO} inicial={{ items: CATALOGO, total: 3, page: 0, size: 24 }} />);

    fireEvent.change(screen.getByPlaceholderText("Buscar producto"), { target: { value: "zzz" } });

    expect(await screen.findByText("Sin resultados")).toBeTruthy();
    expect(screen.queryByText("Sin inventario")).toBeNull();
  });

  it("importar desde Excel es de quien administra y lleva a Importaciones", () => {
    const inicial = { items: CATALOGO, total: 3, page: 0, size: 24 };
    const { unmount } = render(<InventarioAdmin businessId={NEGOCIO} inicial={inicial} />);
    expect(screen.queryByRole("link", { name: "Importar desde Excel" })).toBeNull();
    unmount();

    render(<InventarioAdmin businessId={NEGOCIO} inicial={inicial} puedeEditar />);
    expect(screen.getByRole("link", { name: "Importar desde Excel" }).getAttribute("href")).toBe(
      "/admin/inventario/importaciones",
    );
  });
});

describe("Tienda > Inventario (Fase 2)", () => {
  const inicial = { items: CATALOGO, total: 3, page: 0, size: 24 };

  it("las cifras de arriba filtran la tabla en el backend; la misma cifra otra vez quita el filtro", async () => {
    render(<InventarioAdmin businessId={NEGOCIO} inicial={inicial} estado={ESTADO} />);
    const pocas = screen.getByRole("button", { name: /Existencias bajas/ });
    expect(pocas.textContent).toContain("3");
    expect(pocas.textContent).toContain("Hasta 5 unidades");

    fireEvent.click(pocas);
    await waitFor(() => expect(cargar).toHaveBeenLastCalledWith(NEGOCIO, { stock: "pocas" }, { page: 0, size: 24 }));
    expect(pocas.getAttribute("aria-pressed")).toBe("true");

    fireEvent.click(pocas);
    await waitFor(() => expect(cargar).toHaveBeenLastCalledWith(NEGOCIO, { stock: undefined }, { page: 0, size: 24 }));
  });

  it("registrar es de quien puede cambiar el inventario; sin control se empieza con un conteo", () => {
    const sinControl = { ...p(4, "Vela de soya"), stockQuantity: null };
    const conSinControl = { ...inicial, items: [...CATALOGO, sinControl], total: 4 };
    const { unmount } = render(<InventarioAdmin businessId={NEGOCIO} inicial={conSinControl} estado={ESTADO} />);
    expect(screen.queryByRole("button", { name: /Registrar movimiento/ })).toBeNull();
    unmount();

    render(<InventarioAdmin businessId={NEGOCIO} inicial={conSinControl} estado={ESTADO} puedeRegistrar />);
    expect(screen.getByRole("button", { name: "Registrar movimiento de Crema corporal" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Empezar a llevar el stock de Vela de soya" }));
    expect(screen.getByRole("heading", { name: "Empezar a llevar el stock" })).toBeTruthy();
    expect(screen.queryByRole("radio", { name: "Entrada" })).toBeNull();
  });

  it("un kit muestra sus unidades calculadas, sin registrar movimientos, y las cifras lo dicen", () => {
    const kit = { ...p(5, "Kit de ducha"), stockQuantity: 3, kitKind: "KIT" as const };
    const conKit = { ...inicial, items: [...CATALOGO, kit], total: 4 };
    render(
      <InventarioAdmin
        businessId={NEGOCIO}
        inicial={conKit}
        estado={{ ...ESTADO, kits: 1, units: 20 }}
        puedeRegistrar
      />,
    );
    expect(screen.getByText("Calculado (kit)")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Registrar movimiento de Kit de ducha" })).toBeNull();
    expect(screen.getByRole("button", { name: "Registrar movimiento de Crema corporal" })).toBeTruthy();
    expect(screen.getByText(/1 kit o combo con unidades calculadas/)).toBeTruthy();
    expect(screen.getByText(/sin contar los kits/)).toBeTruthy();
  });

  it("con Lucia como fuente todo es de solo lectura y se dice por que", () => {
    render(
      <InventarioAdmin
        businessId={NEGOCIO}
        inicial={inicial}
        estado={{ ...ESTADO, source: "LUCIA" }}
        puedeRegistrar
        puedeEditar
      />,
    );
    expect(screen.getByText("El stock lo actualiza Lucia")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Registrar movimiento/ })).toBeNull();
    expect(screen.queryByRole("link", { name: "Importar desde Excel" })).toBeNull();
    expect(screen.queryByRole("button", { name: /Ajustes/ })).toBeNull();
  });

  it("una entrada registrada vuelve a pedir la pagina y las cifras", async () => {
    registrar.mockResolvedValue({
      ok: true,
      valor: { productId: "p1", before: 1, after: 6, repeated: false, occurredAt: "2026-11-18T10:00:00Z" },
    });
    render(<InventarioAdmin businessId={NEGOCIO} inicial={inicial} estado={ESTADO} puedeRegistrar />);
    fireEvent.click(screen.getByRole("button", { name: "Registrar movimiento de Crema corporal" }));
    fireEvent.change(screen.getByLabelText("Cantidad"), { target: { value: "5" } });
    expect(screen.getByTestId("stock-esperado").textContent).toBe("6");
    fireEvent.click(screen.getByRole("button", { name: "Registrar entrada" }));

    await waitFor(() => expect(registrar).toHaveBeenCalledTimes(1));
    expect(registrar.mock.calls[0][1]).toMatchObject({ type: "ENTRADA", productId: "p1", quantity: 5 });
    await waitFor(() => expect(estadoDeInventario).toHaveBeenCalledWith(NEGOCIO));
    await waitFor(() => expect(screen.getByRole("button", { name: /Existencias bajas/ }).textContent).toContain("2"));
    expect(cargar).toHaveBeenCalled();
  });

  it("con ubicaciones, registrar pregunta en cual con lo que hay en cada una", async () => {
    existencias.mockResolvedValue({
      ok: true,
      valor: {
        ubicaciones: [
          { ubicacionId: "u1", ubicacion: "Principal", tipo: "STORE", activa: true, principal: true, vendeEnLinea: true, cantidad: 1 },
          { ubicacionId: "u2", ubicacion: "Bodega Master", tipo: "WAREHOUSE", activa: true, principal: false, vendeEnLinea: false, cantidad: 40 },
          { ubicacionId: "u3", ubicacion: "Cerrada", tipo: "STORE", activa: false, principal: false, vendeEnLinea: true, cantidad: 0 },
        ],
        sedesDeLucia: [],
      },
    });
    render(
      <InventarioAdmin businessId={NEGOCIO} inicial={inicial} estado={{ ...ESTADO, locationsEnabled: true }} puedeRegistrar />,
    );
    expect(screen.getByRole("columnheader", { name: "Vendible en linea" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Registrar movimiento de Crema corporal" }));
    const ubicacion = (await screen.findByLabelText("Ubicacion")) as HTMLSelectElement;
    expect(Array.from(ubicacion.options).map((o) => o.textContent)).toEqual(["Principal (1)", "Bodega Master (40)"]);
    fireEvent.change(ubicacion, { target: { value: "u2" } });
    expect(screen.getByTestId("stock-actual").textContent).toBe("40");
  });

  it("la columna de stock usa el aviso de cada producto", () => {
    const conAviso = { ...p(8, "Jabon de avena"), lowStockThreshold: 10 };
    render(
      <InventarioAdmin businessId={NEGOCIO} inicial={{ ...inicial, items: [conAviso, p(7, "Aceite")], total: 2 }} estado={ESTADO} />,
    );
    const filas = screen.getAllByRole("row");
    expect(filas[1].textContent).toContain("Pocas");
    expect(filas[1].textContent).toContain("≤ 10");
    expect(filas[2].textContent).not.toContain("Pocas");
  });
});

describe("Tienda > Inventario: indicadores con la regla comercial vigente", () => {
  const inicial = { items: CATALOGO, total: 3, page: 0, size: 24 };
  /** Como The Body Shop: ubicaciones activas, los sin control no se venden. */
  const CON_INVENTARIO: InventoryState = {
    source: "MEZZI", lowStockThreshold: 5, products: 3479, tracked: 2590, untracked: 889, outOfStock: 757,
    lowStock: 698, locationsEnabled: true, stockControl: false, published: 2529, sellable: 1752, units: 28088,
    onlineUnits: 28088, untrackedSellable: false,
  };

  it("con inventario, la cifra de sin control no dice que se venden y disponibles filtra en el backend", async () => {
    render(<InventarioAdmin businessId={NEGOCIO} inicial={inicial} estado={CON_INVENTARIO} />);
    const sinControl = screen.getByRole("button", { name: /Sin control de existencias/ });
    expect(sinControl.textContent).toContain("889");
    expect(sinControl.textContent).toContain("No se venden: se muestran agotados");
    expect(document.body.textContent).not.toContain("Se venden sin contar unidades");

    const disponibles = screen.getByRole("button", { name: /Disponibles para la venta/ });
    expect(disponibles.textContent).toContain("1.752");
    expect(disponibles.textContent).toContain("De 2.529 publicados");
    expect(disponibles.textContent).not.toContain("Lucia");
    expect(screen.getByRole("button", { name: /Agotados con control/ }).textContent).toContain("757");
    fireEvent.click(disponibles);
    await waitFor(() => expect(cargar).toHaveBeenLastCalledWith(NEGOCIO, { stock: "disponible" }, { page: 0, size: 24 }));

    // Las unidades informan, no filtran: cuentan unidades, no productos.
    expect(screen.queryByRole("button", { name: /Unidades en inventario/ })).toBeNull();
    expect(screen.getByText("Unidades en inventario").parentElement?.textContent).toContain("28.088");
  });

  it("disponibles dice cuantos tienen unidades pero no se pueden facturar en Lucia", () => {
    render(<InventarioAdmin businessId={NEGOCIO} inicial={inicial} estado={{ ...CON_INVENTARIO, sellable: 1749, notBillable: 3 }} />);
    const disponibles = screen.getByRole("button", { name: /Disponibles para la venta/ });
    expect(disponibles.textContent).toContain("1.749");
    expect(disponibles.textContent).toContain("3 sin codigo valido en Lucia");
  });

  it("sin inventario (otros negocios) se conserva: los sin control se venden sin contar unidades", () => {
    render(
      <InventarioAdmin
        businessId={NEGOCIO}
        inicial={inicial}
        estado={{ ...ESTADO, published: 4, sellable: 4, units: 6, onlineUnits: 6, untrackedSellable: true }}
      />,
    );
    expect(screen.getByRole("button", { name: /Sin control de existencias/ }).textContent).toContain(
      "Se venden sin contar unidades",
    );
  });

  it("un backend anterior (sin untrackedSellable) con ubicaciones tampoco dice que se venden", () => {
    render(<InventarioAdmin businessId={NEGOCIO} inicial={inicial} estado={{ ...ESTADO, locationsEnabled: true }} />);
    expect(screen.getByRole("button", { name: /Sin control de existencias/ }).textContent).toContain("No se venden");
    expect(screen.queryByRole("button", { name: /Disponibles para la venta/ })).toBeNull();
  });

  it("la fila de un producto sin control dice que no se vende cuando el negocio lleva inventario", () => {
    const vela = { ...p(4, "Vela de soya"), stockQuantity: null };
    render(<InventarioAdmin businessId={NEGOCIO} inicial={{ ...inicial, items: [vela], total: 1 }} estado={CON_INVENTARIO} />);
    expect(screen.getAllByRole("row")[1].textContent).toContain("No se vende");
  });

  it("al elegir un producto se ven sus existencias por ubicacion: cero, sin registro, total y vendible", async () => {
    existencias.mockResolvedValue({
      ok: true,
      valor: {
        ubicaciones: [
          { ubicacionId: "u1", ubicacion: "Principal", tipo: "STORE", activa: true, principal: true, vendeEnLinea: true, cantidad: 25, registrada: true },
          { ubicacionId: "u2", ubicacion: "Bodega", tipo: "WAREHOUSE", activa: true, principal: false, vendeEnLinea: true, cantidad: 40, registrada: true },
          { ubicacionId: "u3", ubicacion: "Viva Villavicencio", tipo: "STORE", activa: true, principal: false, vendeEnLinea: true, cantidad: 12, registrada: true },
          { ubicacionId: "u4", ubicacion: "Unico", tipo: "STORE", activa: true, principal: false, vendeEnLinea: true, cantidad: 0, registrada: true },
          { ubicacionId: "u5", ubicacion: "Llanocentro", tipo: "STORE", activa: true, principal: false, vendeEnLinea: true, cantidad: 0, registrada: false },
          { ubicacionId: "u6", ubicacion: "Cerrada", tipo: "STORE", activa: false, principal: false, vendeEnLinea: true, cantidad: 0, registrada: false },
        ],
        sedesDeLucia: [],
      },
    });
    const crema = { ...p(1, "Crema corporal"), stockQuantity: 77 };
    render(
      <InventarioAdmin businessId={NEGOCIO} inicial={{ ...inicial, items: [crema], total: 1 }} estado={CON_INVENTARIO} puedeRegistrar />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Ver existencias de Crema corporal" }));
    const panel = await screen.findByRole("dialog");
    expect(existencias).toHaveBeenCalledWith(NEGOCIO, "p1");
    const tabla = await screen.findByRole("table", { name: /Existencias de Crema corporal por ubicacion/ });
    const filas = Array.from(tabla.querySelectorAll("tbody tr")).map((r) => r.textContent);
    expect(filas).toEqual([
      "PrincipalPrincipal25",
      "BodegaBodega40",
      "Viva Villavicencio12",
      "Unico0",
      "LlanocentroSin registro",
    ]);
    expect(tabla.querySelector("tfoot")?.textContent).toBe("Total77");
    expect(panel.textContent).toContain("SKU-1");
    expect(panel.textContent).toContain("Disponible");
    expect(panel.textContent).toContain("Con control de existencias");
    expect(panel.textContent).not.toContain("Las cifras no cuadran");
    expect(screen.getByRole("link", { name: "Ver ficha" }).getAttribute("href")).toBe("/admin/productos/p1");
  });

  it("el detalle avisa si lo vendible no es la suma de las ubicaciones que venden en linea", async () => {
    existencias.mockResolvedValue({
      ok: true,
      valor: {
        ubicaciones: [
          { ubicacionId: "u1", ubicacion: "Principal", tipo: "STORE", activa: true, principal: true, vendeEnLinea: true, cantidad: 3, registrada: true },
        ],
        sedesDeLucia: [],
      },
    });
    render(<InventarioAdmin businessId={NEGOCIO} inicial={{ ...inicial, items: [p(1, "Crema corporal")], total: 1 }} estado={CON_INVENTARIO} />);
    fireEvent.click(screen.getByRole("button", { name: "Ver existencias de Crema corporal" }));
    expect(await screen.findByText("Las cifras no cuadran")).toBeTruthy();
  });

  it("un producto sin control en un negocio con inventario se ve agotado, y un error de lectura se puede reintentar", async () => {
    existencias.mockReset();
    existencias.mockResolvedValueOnce({ ok: false, message: "Se cayo la conexion." });
    existencias.mockResolvedValueOnce({ ok: true, valor: { ubicaciones: [], sedesDeLucia: [] } });
    const vela = { ...p(4, "Vela de soya"), stockQuantity: null };
    render(<InventarioAdmin businessId={NEGOCIO} inicial={{ ...inicial, items: [vela], total: 1 }} estado={CON_INVENTARIO} />);
    fireEvent.click(screen.getByRole("button", { name: "Ver existencias de Vela de soya" }));
    const panel = await screen.findByRole("dialog");
    expect(await screen.findByText("No se pudieron leer las existencias")).toBeTruthy();
    expect(panel.textContent).toContain("Agotado");
    expect(panel.textContent).toContain("no se vende hasta registrarle unidades");
    fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    await waitFor(() => expect(existencias).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(screen.queryByText("No se pudieron leer las existencias")).toBeNull());
  });

  it("sin ubicaciones el detalle dice que el stock es uno solo", async () => {
    existencias.mockResolvedValue({ ok: true, valor: { ubicaciones: [], sedesDeLucia: [] } });
    render(<InventarioAdmin businessId={NEGOCIO} inicial={{ ...inicial, items: [p(2, "Jabon de karite")], total: 1 }} estado={ESTADO} />);
    fireEvent.click(screen.getByRole("button", { name: "Ver existencias de Jabon de karite" }));
    expect(await screen.findByText(/no lleva sus existencias por sede o ubicacion/)).toBeTruthy();
  });
});
