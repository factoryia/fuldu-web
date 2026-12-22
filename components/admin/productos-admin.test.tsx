import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { FiltroDeCatalogo } from "@/lib/api";
import type { Product, ProductFacets, ProductPage } from "@/types";

// Las acciones son de servidor: se prueba lo que la tabla les pide y les manda.
const enLote = vi.fn();
const cargar = vi.fn();
const ids = vi.fn();
vi.mock("@/lib/actions/productos", () => ({
  productosEnLoteAction: (...args: unknown[]) => enLote(...args),
  publicarProductoAction: vi.fn(),
  borrarProductoAction: vi.fn(),
  cargarProductosAction: (...args: unknown[]) => cargar(...args),
  idsDeProductosAction: (...args: unknown[]) => ids(...args),
}));
const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh }), useSearchParams: () => null }));
vi.mock("@/components/productos/importar-catalogo", () => ({ ImportarCatalogo: () => null }));

const { ProductosAdmin } = await import("./productos-admin");

const NEGOCIO = "b0000000-0000-0000-0000-000000000001";

function producto(n: number, extra: Partial<Product> = {}): Product {
  return {
    id: `p${n}`,
    sku: `SKU-${n}`,
    title: `Aceite ${String(n).padStart(2, "0")}`,
    description: null,
    priceCents: 4_500_000,
    salePriceCents: null,
    currency: "COP",
    available: true,
    published: true,
    category: n % 2 === 0 ? "Cabello" : "Cuerpo",
    imageUrl: null,
    stockQuantity: 5,
    updatedAt: "2026-10-19T15:00:00Z",
    brand: null,
    unit: "UNIDAD",
    unitShort: "und",
    attributes: [],
    ...extra,
  };
}

/** 14 productos: con 6 por pagina son 3 paginas. 7 son de Cabello. */
const CATALOGO = Array.from({ length: 14 }, (_, i) => producto(i + 1));
const FACETAS: ProductFacets = { categories: ["Cabello", "Cuerpo"], brands: [], attributes: [] };

/** Lo que haria el backend: filtra por categoria y busqueda, y recorta la pagina. */
function filtrados(filtro: FiltroDeCatalogo) {
  return CATALOGO.filter((p) => !filtro.categoria || p.category === filtro.categoria).filter(
    (p) => !filtro.q || p.title.toLowerCase().includes(filtro.q.toLowerCase()),
  );
}
function respuesta(filtro: FiltroDeCatalogo, { page, size }: { page: number; size: number }) {
  const f = filtrados(filtro);
  return { ok: true as const, pagina: { items: f.slice(page * size, page * size + size), total: f.length, page, size } };
}
const primera = (): ProductPage => respuesta({}, { page: 0, size: 6 }).pagina;

function montar(extra: Partial<Parameters<typeof ProductosAdmin>[0]> = {}) {
  return render(
    <ProductosAdmin businessId={NEGOCIO} inicial={primera()} facetas={FACETAS} puedeEditar {...extra} />,
  );
}

function todos() {
  return screen.getByRole("checkbox", { name: /Seleccionar los \d+ productos|Quitar la seleccion/ }) as HTMLInputElement;
}

function categoria(valor: string) {
  fireEvent.change(screen.getByRole("combobox", { name: "Filtrar por categoria" }), { target: { value: valor } });
}

beforeEach(() => {
  // La tabla anota la pagina y los filtros en la direccion: cada prueba empieza limpia.
  window.history.replaceState(null, "", "/admin/productos");
  enLote.mockReset();
  enLote.mockImplementation(async (_b: string, _a: string, lote: string[]) => ({
    resultado: { hechos: lote.length, fallidos: [] },
  }));
  cargar.mockReset();
  cargar.mockImplementation(async (_b: string, filtro: FiltroDeCatalogo, pagina: { page: number; size: number }) =>
    respuesta(filtro, pagina),
  );
  ids.mockReset();
  ids.mockImplementation(async (_b: string, filtro: FiltroDeCatalogo) => ({
    ok: true,
    ids: filtrados(filtro).map((p) => p.id),
  }));
  refresh.mockReset();
  vi.spyOn(window, "confirm").mockReturnValue(true);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("la tabla pagina en el backend", () => {
  it("al entrar pinta la pagina que trajo el servidor, sin pedir nada mas", () => {
    montar();

    expect(screen.getByText("Aceite 01")).toBeTruthy();
    expect(screen.queryByText("Aceite 07")).toBeNull();
    expect(cargar).not.toHaveBeenCalled();
    expect(ids).not.toHaveBeenCalled();
  });

  it("cambiar de pagina pide SOLO esa pagina y deja ver la anterior mientras llega", async () => {
    let soltar!: () => void;
    cargar.mockImplementationOnce(
      (_b: string, filtro: FiltroDeCatalogo, pagina: { page: number; size: number }) =>
        new Promise((ok) => (soltar = () => ok(respuesta(filtro, pagina)))),
    );
    montar();

    fireEvent.click(screen.getByRole("button", { name: "Pagina siguiente" }));

    expect(cargar).toHaveBeenCalledWith(NEGOCIO, {}, { page: 1, size: 6 });
    // Lo que ya se veia sigue ahi, marcado como ocupado: no vuelve el esqueleto.
    expect(screen.getByText("Aceite 01")).toBeTruthy();
    expect(screen.getByRole("table").closest("[aria-busy]")?.getAttribute("aria-busy")).toBe("true");
    expect(screen.getByRole("status", { hidden: true }).textContent).toContain("Cargando productos");

    await act(async () => soltar());

    expect(await screen.findByText("Aceite 07")).toBeTruthy();
    expect(screen.queryByText("Aceite 01")).toBeNull();
    expect(screen.getByRole("table").closest("[aria-busy]")?.getAttribute("aria-busy")).toBe("false");
  });

  it("filtrar vuelve a la primera pagina y conserva el filtro al paginar", async () => {
    montar();

    categoria("Cabello");
    await screen.findByText("Aceite 02");
    expect(cargar).toHaveBeenLastCalledWith(NEGOCIO, { categoria: "Cabello" }, { page: 0, size: 6 });

    fireEvent.click(screen.getByRole("button", { name: "Pagina siguiente" }));
    await screen.findByText("Aceite 14");
    expect(cargar).toHaveBeenLastCalledWith(NEGOCIO, { categoria: "Cabello" }, { page: 1, size: 6 });
  });

  it("la busqueda espera a que se deje de escribir: un pedido, no uno por letra", async () => {
    montar();
    const buscador = screen.getByPlaceholderText("Buscar productos");

    fireEvent.change(buscador, { target: { value: "a" } });
    fireEvent.change(buscador, { target: { value: "ac" } });
    fireEvent.change(buscador, { target: { value: "aceite 1" } });
    expect(cargar).not.toHaveBeenCalled();

    await waitFor(() => expect(cargar).toHaveBeenCalledTimes(1));
    expect(cargar).toHaveBeenCalledWith(NEGOCIO, { q: "aceite 1" }, { page: 0, size: 6 });
  });

  it("si una respuesta vieja llega tarde, no pisa la ultima", async () => {
    const pendientes: Array<() => void> = [];
    cargar.mockImplementation(
      (_b: string, filtro: FiltroDeCatalogo, pagina: { page: number; size: number }) =>
        new Promise((ok) => pendientes.push(() => ok(respuesta(filtro, pagina)))),
    );
    montar();

    fireEvent.click(screen.getByRole("button", { name: "Pagina siguiente" }));
    fireEvent.click(screen.getByRole("button", { name: "Pagina siguiente" }));
    expect(cargar).toHaveBeenLastCalledWith(NEGOCIO, {}, { page: 2, size: 6 });

    await act(async () => pendientes[1]());
    await screen.findByText("Aceite 13");
    await act(async () => pendientes[0]());

    expect(screen.getByText("Aceite 13")).toBeTruthy();
    expect(screen.queryByText("Aceite 07")).toBeNull();
  });

  it("un error se dice sin borrar la tabla, y Reintentar pide lo mismo otra vez", async () => {
    cargar.mockResolvedValueOnce({ ok: false, message: "El servidor no respondio." });
    montar();

    fireEvent.click(screen.getByRole("button", { name: "Pagina siguiente" }));

    expect(await screen.findByText(/El servidor no respondio/)).toBeTruthy();
    expect(screen.getByText("Aceite 01")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Reintentar/ }));
    expect(await screen.findByText("Aceite 07")).toBeTruthy();
    expect(cargar).toHaveBeenLastCalledWith(NEGOCIO, {}, { page: 1, size: 6 });
    expect(screen.queryByText(/El servidor no respondio/)).toBeNull();
  });

  it("una pagina que dejo de existir salta a la ultima", async () => {
    // Se borraron productos: de 14 quedan 8 (2 paginas) y se pide la 3.
    const ocho = CATALOGO.slice(0, 8);
    cargar.mockImplementation(async (_b: string, _f: FiltroDeCatalogo, { page, size }: { page: number; size: number }) => ({
      ok: true,
      pagina: { items: ocho.slice(page * size, page * size + size), total: 8, page, size },
    }));
    montar();

    fireEvent.click(screen.getByRole("button", { name: "3" }));

    expect(await screen.findByText("Aceite 07")).toBeTruthy();
    expect(cargar).toHaveBeenLastCalledWith(NEGOCIO, {}, { page: 1, size: 6 });
  });

  it("catalogo vacio y filtro sin resultados son estados distintos", async () => {
    montar({ inicial: { items: [], total: 0, page: 0, size: 6 } });
    expect(screen.getByText("Agrega tu primer producto")).toBeTruthy();
    cleanup();

    montar();
    fireEvent.change(screen.getByPlaceholderText("Buscar productos"), { target: { value: "no existe" } });
    expect(await screen.findByText("Sin resultados")).toBeTruthy();
  });
});

describe("seleccion masiva en Productos", () => {
  it("el checkbox del encabezado selecciona los 14, no solo los 6 de la pagina", async () => {
    montar();

    fireEvent.click(todos());

    expect(await screen.findByText("14 productos seleccionados")).toBeTruthy();
    expect(todos().checked).toBe(true);
    expect(ids).toHaveBeenCalledWith(NEGOCIO, {});
  });

  it("la seleccion se mantiene al pasar de pagina", async () => {
    montar();

    fireEvent.click(screen.getByRole("checkbox", { name: "Seleccionar Aceite 01" }));
    fireEvent.click(screen.getByRole("button", { name: "Pagina siguiente" }));
    fireEvent.click(await screen.findByRole("checkbox", { name: "Seleccionar Aceite 07" }));

    expect(screen.getByText("2 productos seleccionados")).toBeTruthy();
  });

  it("con algunos marcados, el encabezado queda intermedio", () => {
    montar();

    fireEvent.click(screen.getByRole("checkbox", { name: "Seleccionar Aceite 01" }));

    expect(todos().indeterminate).toBe(true);
    expect(todos().checked).toBe(false);
  });

  it("con un filtro, el encabezado selecciona solo lo filtrado", async () => {
    montar();

    categoria("Cabello");
    fireEvent.click(await screen.findByRole("checkbox", { name: /Seleccionar los 7 productos/ }));

    expect(await screen.findByText("7 productos seleccionados")).toBeTruthy();
    expect(ids).toHaveBeenLastCalledWith(NEGOCIO, { categoria: "Cabello" });
  });

  it("al cambiar el filtro, lo que queda fuera deja de estar seleccionado", async () => {
    montar();

    fireEvent.click(todos());
    await screen.findByText("14 productos seleccionados");
    categoria("Cabello");

    expect(await screen.findByText("7 productos seleccionados")).toBeTruthy();
  });

  it("sin nada seleccionado, filtrar no pide ids", async () => {
    montar();

    categoria("Cabello");
    await screen.findByText("Aceite 02");

    expect(ids).not.toHaveBeenCalled();
  });

  it("ocultar manda todos los seleccionados, avisa cuantos y recarga la pagina", async () => {
    montar();

    fireEvent.click(todos());
    await screen.findByText("14 productos seleccionados");
    fireEvent.click(screen.getByRole("button", { name: "Ocultar" }));

    await waitFor(() => expect(screen.getByText("14 productos ocultados.")).toBeTruthy());
    expect(enLote).toHaveBeenCalledTimes(1);
    const [negocio, accion, lote] = enLote.mock.calls[0];
    expect(negocio).toBe(NEGOCIO);
    expect(accion).toBe("OCULTAR");
    expect(lote).toHaveLength(14);
    expect(cargar).toHaveBeenCalledWith(NEGOCIO, {}, { page: 0, size: 6 });
  });

  it("eliminar pide confirmacion; si se cancela no se manda nada", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(false);
    montar();

    fireEvent.click(todos());
    await screen.findByText("14 productos seleccionados");
    fireEvent.click(within(screen.getByRole("region", { name: "Acciones con los seleccionados" })).getByRole("button", { name: "Eliminar" }));

    expect(enLote).not.toHaveBeenCalled();
  });

  it("si algunos fallan, lo dice", async () => {
    enLote.mockResolvedValue({ resultado: { hechos: 13, fallidos: [{ productId: "p3", motivo: "Ese producto no existe." }] } });
    montar();

    fireEvent.click(todos());
    await screen.findByText("14 productos seleccionados");
    fireEvent.click(within(screen.getByRole("region", { name: "Acciones con los seleccionados" })).getByRole("button", { name: "Eliminar" }));

    await waitFor(() => expect(screen.getByText(/13 eliminados; 1 no se pudieron/)).toBeTruthy());
  });

  it("sin permiso de edicion no hay checkboxes", () => {
    montar({ puedeEditar: false });

    expect(screen.queryAllByRole("checkbox")).toHaveLength(0);
  });
});

/**
 * Una accion en lote nunca alcanza productos que el filtro ya no muestra
 * (27 oct 2026): cambiar el filtro con "todos" o la poda en vuelo dejaba
 * marcados los del filtro anterior, y Ocultar o Eliminar los tocaba aunque no
 * se vieran. Las respuestas se sueltan a mano: el orden lo pone la prueba.
 */
describe("seleccion masiva: lo que queda fuera del filtro no se toca", () => {
  function diferida<T>() {
    let soltar!: (v: T) => void;
    const promesa = new Promise<T>((ok) => (soltar = ok));
    return { promesa, soltar };
  }
  type Ids = { ok: true; ids: string[] } | { ok: false; message: string };
  const idsDe = (filtro: FiltroDeCatalogo): Ids => ({ ok: true, ids: filtrados(filtro).map((p) => p.id) });
  const PARES = CATALOGO.filter((p) => p.category === "Cabello").map((p) => p.id);
  const IMPARES = CATALOGO.filter((p) => p.category === "Cuerpo").map((p) => p.id);

  /** Los ids que llegaron a la accion en lote, en todas sus tandas. */
  const enviados = () => enLote.mock.calls.flatMap((c) => c[2] as string[]).sort();
  const barra = () => screen.queryByRole("region", { name: "Acciones con los seleccionados" });
  const ocultar = () => within(barra()!).getByRole("button", { name: "Ocultar" });

  it("si se cambia el filtro antes de que respondan los ids de 'todos', los del filtro anterior no se marcan", async () => {
    const deTodos = diferida<Ids>();
    ids.mockImplementationOnce(() => deTodos.promesa);
    montar();

    fireEvent.click(todos());
    categoria("Cabello");
    await screen.findByText("Aceite 02");
    await act(async () => deTodos.soltar(idsDe({})));

    expect(ids).toHaveBeenCalledTimes(1);
    expect(ids).toHaveBeenCalledWith(NEGOCIO, {});
    expect(barra()).toBeNull();
    expect(screen.getByRole("checkbox", { name: /Seleccionar los 7 productos/ })).toBeTruthy();
  });

  it("una respuesta vieja de 'todos' no revierte lo que se marco despues", async () => {
    const deTodos = diferida<Ids>();
    ids.mockImplementationOnce(() => deTodos.promesa);
    montar();

    fireEvent.click(todos());
    categoria("Cabello");
    fireEvent.click(await screen.findByRole("checkbox", { name: "Seleccionar Aceite 02" }));
    await act(async () => deTodos.soltar(idsDe({})));

    expect(screen.getByText("1 producto seleccionado")).toBeTruthy();
    fireEvent.click(ocultar());
    await waitFor(() => expect(enLote).toHaveBeenCalledTimes(1));
    expect(enviados()).toEqual(["p2"]);
  });

  it("cambiando rapido entre dos filtros, solo cuenta la poda del ultimo aunque la otra llegue despues", async () => {
    montar();
    fireEvent.click(todos());
    await screen.findByText("14 productos seleccionados");

    const deCabello = diferida<Ids>();
    const deCuerpo = diferida<Ids>();
    ids.mockImplementationOnce(() => deCabello.promesa).mockImplementationOnce(() => deCuerpo.promesa);
    categoria("Cabello");
    categoria("Cuerpo");
    await act(async () => deCuerpo.soltar(idsDe({ categoria: "Cuerpo" })));
    await act(async () => deCabello.soltar(idsDe({ categoria: "Cabello" })));

    expect(await screen.findByText("7 productos seleccionados")).toBeTruthy();
    fireEvent.click(ocultar());
    await waitFor(() => expect(enLote).toHaveBeenCalledTimes(1));
    expect(enviados()).toEqual([...IMPARES].sort());
  });

  it("con la poda en vuelo no se puede accionar; al llegar quedan solo los del filtro y eso es lo que se manda", async () => {
    montar();
    fireEvent.click(todos());
    await screen.findByText("14 productos seleccionados");

    const poda = diferida<Ids>();
    ids.mockImplementationOnce(() => poda.promesa);
    categoria("Cabello");

    expect(await screen.findByText("Revisando la seleccion…")).toBeTruthy();
    expect((ocultar() as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(ocultar());
    expect(enLote).not.toHaveBeenCalled();

    await act(async () => poda.soltar(idsDe({ categoria: "Cabello" })));
    expect(await screen.findByText("7 productos seleccionados")).toBeTruthy();
    fireEvent.click(ocultar());
    await waitFor(() => expect(enLote).toHaveBeenCalledTimes(1));
    expect(enviados()).toEqual([...PARES].sort());
  });

  it("marcados a mano y cambio de filtro: se manda solo el que sigue en el resultado", async () => {
    montar();
    fireEvent.click(screen.getByRole("checkbox", { name: "Seleccionar Aceite 01" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Seleccionar Aceite 02" }));
    categoria("Cabello");

    expect(await screen.findByText("1 producto seleccionado")).toBeTruthy();
    fireEvent.click(ocultar());
    await waitFor(() => expect(enLote).toHaveBeenCalledTimes(1));
    expect(enviados()).toEqual(["p2"]);
  });

  it("si la poda falla, no queda nada marcado y se dice", async () => {
    montar();
    fireEvent.click(todos());
    await screen.findByText("14 productos seleccionados");
    ids.mockResolvedValueOnce({ ok: false, message: "El servidor no respondio." });

    categoria("Cabello");

    expect(await screen.findByText(/No se pudo revisar la seleccion con el filtro nuevo/)).toBeTruthy();
    expect(barra()).toBeNull();
  });

  it("antes de accionar se revisa contra el servidor: lo que ya no esta se quita y no se manda nada hasta confirmar otra vez", async () => {
    montar();
    fireEvent.click(todos());
    await screen.findByText("14 productos seleccionados");
    // Otro usuario borro p3 mientras tanto: el resultado del filtro ya no lo trae.
    ids.mockResolvedValueOnce({ ok: true, ids: CATALOGO.map((p) => p.id).filter((id) => id !== "p3") });

    fireEvent.click(ocultar());

    expect(await screen.findByText(/1 de los seleccionados ya no estan en el resultado/)).toBeTruthy();
    expect(enLote).not.toHaveBeenCalled();
    expect(screen.getByText("13 productos seleccionados")).toBeTruthy();

    ids.mockResolvedValueOnce({ ok: true, ids: CATALOGO.map((p) => p.id).filter((id) => id !== "p3") });
    fireEvent.click(ocultar());
    await waitFor(() => expect(enLote).toHaveBeenCalledTimes(1));
    expect(enviados()).toHaveLength(13);
    expect(enviados()).not.toContain("p3");
  });

  it("si el filtro cambia mientras se revisa, la accion no sale", async () => {
    montar();
    fireEvent.click(todos());
    await screen.findByText("14 productos seleccionados");
    const revision = diferida<Ids>();
    ids.mockImplementationOnce(() => revision.promesa);

    fireEvent.click(ocultar());
    categoria("Cabello");
    await act(async () => revision.soltar(idsDe({})));

    expect(await screen.findByText("7 productos seleccionados")).toBeTruthy();
    expect(enLote).not.toHaveBeenCalled();
  });

  it("la seleccion entre paginas se conserva y viaja entera", async () => {
    montar();
    fireEvent.click(screen.getByRole("checkbox", { name: "Seleccionar Aceite 01" }));
    fireEvent.click(screen.getByRole("button", { name: "Pagina siguiente" }));
    fireEvent.click(await screen.findByRole("checkbox", { name: "Seleccionar Aceite 07" }));

    fireEvent.click(ocultar());
    await waitFor(() => expect(enLote).toHaveBeenCalledTimes(1));
    expect(enviados()).toEqual(["p1", "p7"]);
  });

  it("marcar una variante no arrastra a las demas de su grupo", async () => {
    const grupo = CATALOGO.map((p, i) => (i < 3 ? { ...p, itemGroupId: "aceite" } : p));
    montar({ inicial: { items: grupo.slice(0, 6), total: 14, page: 0, size: 6 } });

    fireEvent.click(screen.getByRole("checkbox", { name: "Seleccionar Aceite 02" }));
    fireEvent.click(ocultar());

    await waitFor(() => expect(enLote).toHaveBeenCalledTimes(1));
    expect(enviados()).toEqual(["p2"]);
  });
});

