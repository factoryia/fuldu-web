import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import type { ProductoState, Simulacion } from "@/lib/actions/productos";
import type { Product, ProductPromotion } from "@/types";

/**
 * Cambiar el precio de un producto con promocion desde su formulario (spec de
 * promociones, F5): cuando se pregunta, que se simula, que se guarda y que se
 * ensena. Las acciones de servidor se reemplazan: aqui se mira lo que la
 * pantalla les manda y lo que hace con lo que devuelven.
 */
const guardar = vi.fn();
const simular = vi.fn();
vi.mock("@/lib/actions/categorias", () => ({ crearCategoriaAction: vi.fn() }));
vi.mock("@/lib/actions/productos", () => ({
  guardarProductoAction: (...a: unknown[]) => guardar(...a),
  leerFichaTecnicaAction: vi.fn(),
  simularProductoAction: (...a: unknown[]) => simular(...a),
  borrarProductoAction: vi.fn(),
}));
const push = vi.fn();
const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, refresh }) }));
const avisos = { success: vi.fn(), error: vi.fn() };
vi.mock("@/lib/toast", () => ({ toast: Object.assign(vi.fn(), avisos) }));
// Las fotos y la ficha tienen sus propias pruebas.
vi.mock("@/components/ui/galeria-de-fotos", () => ({ GaleriaDeFotos: () => null }));
vi.mock("@/components/admin/ficha-de-producto", () => ({ AtributosEditor: () => null }));

const { ProductoFormularioPagina } = await import("./producto-formulario-pagina");

beforeAll(() => {
  // jsdom no implementa <dialog>.showModal.
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
});

beforeEach(() => {
  Object.defineProperty(document, "execCommand", { value: vi.fn(() => true), configurable: true, writable: true });
  Object.defineProperty(document, "queryCommandState", { value: vi.fn(() => false), configurable: true, writable: true });
});

afterEach(() => {
  cleanup();
  guardar.mockReset();
  simular.mockReset();
  push.mockReset();
  refresh.mockReset();
  avisos.success.mockReset();
  avisos.error.mockReset();
});

const VEINTE: ProductPromotion = {
  id: "promo-1",
  name: "Semana del cuidado",
  description: "Cremas corporales",
  conditionsSummary: "20 % de descuento",
  type: "PORCENTAJE",
  percent: 20,
  amountCents: null,
  minQuantity: null,
  startsOn: null,
  endsOn: "2026-12-31",
  active: true,
  status: "VIGENTE",
  suspendedReason: null,
  invalidReason: null,
  unitPriceCents: 3_600_000,
  general: true,
  conditionsVersion: "v1",
  accepted: true,
  warnings: [],
};

/** Una variante (250 ml) de un grupo de tres; las otras no estan en pantalla. */
function variante(promotion: ProductPromotion | null = VEINTE): Product {
  return {
    id: "v-250",
    sku: "ALM-250",
    title: "Aceite de almendras 250 ml",
    description: null,
    priceCents: 4_500_000,
    salePriceCents: null,
    currency: "COP",
    available: true,
    published: true,
    category: "Cuerpo",
    imageUrl: null,
    stockQuantity: 5,
    updatedAt: "2026-10-27T00:00:00Z",
    brand: null,
    unit: "UNIDAD",
    unitShort: "und",
    attributes: [],
    itemGroupId: "aceite-almendras",
    effectivePriceCents: promotion?.status === "VIGENTE" ? 3_600_000 : 4_500_000,
    promotion,
  };
}

function resultado(effectivePriceCents: number, promotion: ProductPromotion | null): Simulacion {
  return { ok: true, resultado: { priceCents: 5_000_000, effectivePriceCents, promotion } };
}

function guardadoCon(effectivePriceCents: number, promotion: ProductPromotion | null): ProductoState {
  return { guardadoAt: 1, resultado: { priceCents: 5_000_000, effectivePriceCents, promotion } };
}

function pintar(producto: Product) {
  render(<ProductoFormularioPagina businessId="b1" producto={producto} modo="editar" />);
}

function precio(valor: string) {
  fireEvent.change(screen.getByLabelText("Precio"), { target: { value: valor } });
}

function enviar() {
  fireEvent.submit(document.getElementById("producto-form")!);
}

const modal = () => screen.queryByRole("dialog");
const enModal = () => within(modal()!);
const botonGuardar = () => enModal().getByRole("button", { name: "Guardar precio y promocion" }) as HTMLButtonElement;

/** El FormData de la llamada n a una accion (va en el ultimo argumento). */
function datosDe(mock: typeof guardar, n: number): FormData {
  const c = mock.mock.calls[n]!;
  return c[c.length - 1] as FormData;
}

describe("cuando se pregunta", () => {
  it("una variante sin promocion guarda directo el precio nuevo, sin preguntar", async () => {
    guardar.mockResolvedValue({ guardadoAt: 1 });
    pintar(variante(null));

    precio("50.000");
    enviar();

    await waitFor(() => expect(guardar).toHaveBeenCalledTimes(1));
    expect(modal()).toBeNull();
    expect(guardar.mock.calls[0]!.slice(0, 2)).toEqual(["b1", "v-250"]);
    expect(datosDe(guardar, 0).get("priceCents")).toBe("50.000");
    expect(datosDe(guardar, 0).has("promotionAction")).toBe(false);
    expect(simular).not.toHaveBeenCalled();
  });

  it("con una promocion inactiva o vencida no hay nada que decidir", async () => {
    guardar.mockResolvedValue({ guardadoAt: 1 });
    for (const promo of [{ ...VEINTE, active: false, status: "INACTIVA" as const }, { ...VEINTE, status: "VENCIDA" as const }]) {
      pintar(variante(promo));
      precio("50.000");
      enviar();
      expect(modal()).toBeNull();
      cleanup();
    }
    await waitFor(() => expect(guardar).toHaveBeenCalledTimes(2));
  });

  it("sin cambiar el precio no pregunta aunque haya promocion", async () => {
    guardar.mockResolvedValue({ guardadoAt: 1 });
    pintar(variante());

    fireEvent.change(screen.getByPlaceholderText("Nike Air Max"), { target: { value: "Aceite 250 ml" } });
    precio("45.000");
    enviar();

    await waitFor(() => expect(guardar).toHaveBeenCalledTimes(1));
    expect(modal()).toBeNull();
  });

  it("precio nuevo con promocion vigente: pregunta antes de guardar y ensena lo que hay hoy", () => {
    pintar(variante());

    precio("50.000");
    enviar();

    expect(modal()).toBeTruthy();
    expect(guardar).not.toHaveBeenCalled();
    expect(enModal().getByText(/pasa a/).textContent).toMatch(/45\.000.*50\.000/);
    expect(enModal().getByText("Semana del cuidado")).toBeTruthy();
    expect(enModal().getByText(/36\.000/)).toBeTruthy();
    expect(botonGuardar().disabled).toBe(true);
  });
});

describe("las tres decisiones", () => {
  it("mantener un porcentaje: simula KEEP, ensena el precio del servidor y guarda en una sola peticion", async () => {
    simular.mockResolvedValue(resultado(4_000_000, { ...VEINTE, unitPriceCents: 4_000_000 }));
    guardar.mockResolvedValue(guardadoCon(4_000_000, { ...VEINTE, unitPriceCents: 4_000_000 }));
    pintar(variante());
    precio("50.000");
    enviar();

    fireEvent.click(enModal().getByLabelText(/Mantener la promocion/));

    await waitFor(() => expect(enModal().getByText(/todavia no se ha guardado/)).toBeTruthy());
    expect(simular).toHaveBeenCalledWith("b1", "v-250", expect.any(FormData));
    expect(datosDe(simular, 0).get("promotionAction")).toBe("KEEP");
    expect(datosDe(simular, 0).get("priceCents")).toBe("50.000");
    expect(enModal().getAllByText(/40\.000/).length).toBeGreaterThan(0);

    fireEvent.click(botonGuardar());

    await waitFor(() => expect(guardar).toHaveBeenCalledTimes(1));
    expect(guardar.mock.calls[0]!.slice(0, 2)).toEqual(["b1", "v-250"]);
    expect(datosDe(guardar, 0).get("promotionAction")).toBe("KEEP");
    expect(datosDe(guardar, 0).get("priceCents")).toBe("50.000");
    await waitFor(() => expect(push).toHaveBeenCalledWith("/admin/productos"));
    expect(avisos.success.mock.calls[0]![0]).toMatch(/un cliente paga \$\s?40\.000 por unidad \(promocion Semana del cuidado: vigente\)/);
  });

  it("modificar: previsualiza SET con lo escrito y guarda con la version que se simulo", async () => {
    const nueva: ProductPromotion = {
      ...VEINTE,
      type: "IMPORTE_POR_UNIDAD",
      percent: null,
      amountCents: 200_000,
      conditionsSummary: "$ 2.000 menos por unidad",
      unitPriceCents: 4_800_000,
      conditionsVersion: "v2",
    };
    simular.mockResolvedValue(resultado(4_800_000, nueva));
    guardar.mockResolvedValue(guardadoCon(4_800_000, nueva));
    pintar(variante());
    precio("50.000");
    enviar();

    fireEvent.click(enModal().getByLabelText(/Modificar la promocion/));
    expect(simular).not.toHaveBeenCalled();
    fireEvent.change(enModal().getByLabelText("Tipo de descuento"), { target: { value: "IMPORTE_POR_UNIDAD" } });
    fireEvent.change(enModal().getByLabelText("Descuento por unidad"), { target: { value: "2.000" } });
    fireEvent.click(enModal().getByLabelText(/Acepto las condiciones/));
    fireEvent.click(enModal().getByRole("button", { name: "Previsualizar" }));

    await waitFor(() => expect(botonGuardar().disabled).toBe(false));
    expect(datosDe(simular, 0).get("promotionAction")).toBe("SET");
    expect(JSON.parse(String(datosDe(simular, 0).get("promotion")))).toMatchObject({
      name: "Semana del cuidado",
      type: "IMPORTE_POR_UNIDAD",
      percent: null,
      amountCents: 200_000,
      active: true,
      acceptance: { accepted: true, version: null },
    });
    expect(enModal().getAllByText(/48\.000/).length).toBeGreaterThan(0);

    fireEvent.click(botonGuardar());

    await waitFor(() => expect(guardar).toHaveBeenCalledTimes(1));
    expect(JSON.parse(String(datosDe(guardar, 0).get("promotion")))).toMatchObject({
      amountCents: 200_000,
      acceptance: { accepted: true, version: "v2" },
    });
  });

  it("modificar y cambiar algo despues de previsualizar obliga a previsualizar otra vez", async () => {
    simular.mockResolvedValue(resultado(4_000_000, VEINTE));
    pintar(variante());
    precio("50.000");
    enviar();
    fireEvent.click(enModal().getByLabelText(/Modificar la promocion/));
    fireEvent.click(enModal().getByLabelText(/Acepto las condiciones/));
    fireEvent.click(enModal().getByRole("button", { name: "Previsualizar" }));
    await waitFor(() => expect(botonGuardar().disabled).toBe(false));

    fireEvent.change(enModal().getByLabelText("Porcentaje"), { target: { value: "25" } });

    expect(botonGuardar().disabled).toBe(true);
    expect(enModal().getByText(/pulsa Previsualizar otra vez/)).toBeTruthy();
  });

  it("quitar: simula REMOVE y guarda el precio nuevo sin promocion", async () => {
    simular.mockResolvedValue(resultado(5_000_000, null));
    guardar.mockResolvedValue(guardadoCon(5_000_000, null));
    pintar(variante());
    precio("50.000");
    enviar();

    fireEvent.click(enModal().getByLabelText(/Quitar la promocion/));
    await waitFor(() => expect(botonGuardar().disabled).toBe(false));
    expect(datosDe(simular, 0).get("promotionAction")).toBe("REMOVE");
    expect(enModal().getByText("ninguna")).toBeTruthy();

    fireEvent.click(botonGuardar());

    await waitFor(() => expect(guardar).toHaveBeenCalledTimes(1));
    expect(datosDe(guardar, 0).get("promotionAction")).toBe("REMOVE");
    expect(datosDe(guardar, 0).has("promotion")).toBe(false);
    await waitFor(() => expect(avisos.success).toHaveBeenCalled());
    expect(avisos.success.mock.calls[0]![0]).toMatch(/\(sin promocion\)/);
  });
});

describe("cuando el backend dice que no", () => {
  it("PROMOCION_INVALIDADA_POR_PRECIO al mantener: lo explica, no deja guardar y se resuelve quitandola", async () => {
    simular.mockResolvedValueOnce({
      ok: false,
      code: "PROMOCION_INVALIDADA_POR_PRECIO",
      error: "El precio nuevo deja sin precio valido la promocion activa (Lleva).",
    });
    simular.mockResolvedValueOnce(resultado(900_000, null));
    guardar.mockResolvedValue(guardadoCon(900_000, null));
    const lleva = { ...VEINTE, name: "Lleva", type: "IMPORTE_POR_UNIDAD" as const, percent: null, amountCents: 1_000_000 };
    pintar(variante(lleva));
    precio("9.000");
    enviar();

    fireEvent.click(enModal().getByLabelText(/Mantener la promocion/));

    expect(await enModal().findByText(/no se puede mantener/)).toBeTruthy();
    expect(enModal().getByText(/Elige modificarla o quitarla/)).toBeTruthy();
    expect(botonGuardar().disabled).toBe(true);
    fireEvent.click(botonGuardar());
    expect(guardar).not.toHaveBeenCalled();

    fireEvent.click(enModal().getByLabelText(/Quitar la promocion/));
    await waitFor(() => expect(botonGuardar().disabled).toBe(false));
    fireEvent.click(botonGuardar());
    await waitFor(() => expect(guardar).toHaveBeenCalledTimes(1));
    expect(datosDe(guardar, 0).get("promotionAction")).toBe("REMOVE");
  });

  it("otro error al guardar: se dice, el modal sigue, y al volver el formulario conserva lo escrito", async () => {
    simular.mockResolvedValue(resultado(4_000_000, VEINTE));
    guardar.mockResolvedValue({ error: "El servidor no respondio." });
    pintar(variante());
    fireEvent.change(screen.getByPlaceholderText("Nike Air Max"), { target: { value: "Aceite 250 ml nuevo" } });
    precio("50.000");
    enviar();
    fireEvent.click(enModal().getByLabelText(/Mantener la promocion/));
    await waitFor(() => expect(botonGuardar().disabled).toBe(false));

    fireEvent.click(botonGuardar());

    expect(await enModal().findByText("No se guardo: El servidor no respondio.")).toBeTruthy();
    expect(push).not.toHaveBeenCalled();
    fireEvent.click(enModal().getByRole("button", { name: "Volver al formulario" }));
    expect(modal()).toBeNull();
    expect((screen.getByLabelText("Precio") as HTMLInputElement).value).toBe("50.000");
    expect((screen.getByPlaceholderText("Nike Air Max") as HTMLInputElement).value).toBe("Aceite 250 ml nuevo");
  });

  it("un 409 al guardar sin haber preguntado (la pantalla no sabia de la promocion): recarga y dice que hacer", async () => {
    guardar.mockResolvedValue({
      error: "El precio nuevo deja sin precio valido la promocion activa (Lleva).",
      code: "PROMOCION_INVALIDADA_POR_PRECIO",
    });
    pintar(variante(null));
    precio("9.000");
    enviar();

    expect(await screen.findByText(/pulsa Guardar otra vez para decidir que pasa con ella/)).toBeTruthy();
    // router.refresh() va en un efecto de React: corre despues de pintar el aviso, no en el mismo instante.
    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(push).not.toHaveBeenCalled();
    expect((screen.getByLabelText("Precio") as HTMLInputElement).value).toBe("9.000");
  });
});

describe("simulaciones fuera de orden", () => {
  it("si se cambia de decision antes de que responda la primera, la respuesta vieja no se ensena ni se guarda", async () => {
    let soltarMantener!: (v: Simulacion) => void;
    simular.mockImplementationOnce(() => new Promise<Simulacion>((ok) => (soltarMantener = ok)));
    simular.mockResolvedValueOnce(resultado(5_000_000, null));
    guardar.mockResolvedValue(guardadoCon(5_000_000, null));
    pintar(variante());
    precio("50.000");
    enviar();

    fireEvent.click(enModal().getByLabelText(/Mantener la promocion/));
    fireEvent.click(enModal().getByLabelText(/Quitar la promocion/));
    await waitFor(() => expect(enModal().getByText("ninguna")).toBeTruthy());
    await act(async () => soltarMantener(resultado(4_000_000, VEINTE)));

    expect(enModal().getByText("ninguna")).toBeTruthy();
    expect(enModal().queryByText(/40\.000/)).toBeNull();
    fireEvent.click(botonGuardar());
    await waitFor(() => expect(guardar).toHaveBeenCalledTimes(1));
    expect(datosDe(guardar, 0).get("promotionAction")).toBe("REMOVE");
  });
});

describe("lo que se ensena y a quien se aplica", () => {
  it("el precio final es el que calcula el servidor, no una cuenta de la pantalla", async () => {
    // 20 % de 50.000 son 40.000; si el servidor dice otra cosa, manda el servidor.
    simular.mockResolvedValue(resultado(3_333_300, { ...VEINTE, unitPriceCents: 3_333_300 }));
    pintar(variante());
    precio("50.000");
    enviar();

    fireEvent.click(enModal().getByLabelText(/Mantener la promocion/));

    await waitFor(() => expect(enModal().getAllByText(/33\.333/).length).toBeGreaterThan(0));
    expect(enModal().queryByText(/40\.000/)).toBeNull();
  });

  it("una variante de un grupo: solo esa variante se simula y se guarda", async () => {
    simular.mockResolvedValue(resultado(5_000_000, null));
    guardar.mockResolvedValue(guardadoCon(5_000_000, null));
    pintar(variante());
    precio("50.000");
    enviar();
    fireEvent.click(enModal().getByLabelText(/Quitar la promocion/));
    await waitFor(() => expect(botonGuardar().disabled).toBe(false));
    fireEvent.click(botonGuardar());
    await waitFor(() => expect(guardar).toHaveBeenCalledTimes(1));

    const ids = [...simular.mock.calls, ...guardar.mock.calls].map((c) => c[1]);
    expect(new Set(ids)).toEqual(new Set(["v-250"]));
    expect(datosDe(guardar, 0).has("itemGroupId")).toBe(false);
  });
});
