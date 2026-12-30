import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import type { ProductoState, Simulacion } from "@/lib/actions/productos";
import { formatCop } from "@/lib/format";
import type { DisponibilidadDePromociones, Product, ProductPromotion, PromotionInput } from "@/types";

/**
 * La seccion Promocion del formulario del producto (F8): consultar, crear,
 * editar entera, activar o desactivar y retirar la promocion de ESTE producto,
 * previsualizada en el servidor y guardada con el producto en una peticion.
 * Las acciones de servidor se reemplazan: aqui se mira lo que la pantalla les
 * manda y lo que ensena de lo que devuelven.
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
vi.mock("@/components/ui/galeria-de-fotos", () => ({ GaleriaDeFotos: () => null }));
vi.mock("@/components/admin/ficha-de-producto", () => ({ AtributosEditor: () => null }));

const { ProductoFormularioPagina } = await import("./producto-formulario-pagina");

beforeAll(() => {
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

function producto(promotion: ProductPromotion | null = VEINTE): Product {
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

const LIBRE: DisponibilidadDePromociones = { enabled: true, blockers: [] };

function pintar(p: Product | null, disponibilidad: DisponibilidadDePromociones | null = LIBRE) {
  render(
    <ProductoFormularioPagina
      businessId="b1"
      producto={p}
      modo={p ? "editar" : "crear"}
      disponibilidad={disponibilidad}
    />,
  );
}

function simulado(effectivePriceCents: number, promotion: ProductPromotion | null): Simulacion {
  return { ok: true, resultado: { priceCents: 4_500_000, effectivePriceCents, promotion } };
}

function guardadoCon(promotion: ProductPromotion | null): ProductoState {
  return { guardadoAt: 1, resultado: { priceCents: 4_500_000, effectivePriceCents: 3_825_000, promotion } };
}

/** Como lo pinta formatCop, con el espacio normalizado como lo lee Testing Library. */
const cop = (centavos: number) => formatCop(centavos).replace(/\s+/g, " ");

const editor = () => within(screen.getByRole("region", { name: "La promocion" }));
const boton = (nombre: string) => screen.getByRole("button", { name: nombre }) as HTMLButtonElement;

function datosDe(mock: typeof guardar, n: number): FormData {
  const c = mock.mock.calls[n]!;
  return c[c.length - 1] as FormData;
}

function promocionEnviada(datos: FormData): PromotionInput {
  return JSON.parse(String(datos.get("promotion")));
}

function enviar() {
  fireEvent.submit(document.getElementById("producto-form")!);
}

/** Llena el editor con una promocion nueva del 15 %, activa y aceptada. */
function llenarQuince() {
  fireEvent.change(editor().getByLabelText("Nombre"), { target: { value: "Quincena" } });
  fireEvent.change(editor().getByLabelText("Descripcion"), { target: { value: "Aceites corporales" } });
  fireEvent.change(editor().getByLabelText("Porcentaje"), { target: { value: "15" } });
  fireEvent.click(editor().getByLabelText(/^Activa:/));
  fireEvent.click(editor().getByLabelText(/Acepto las condiciones/));
}

describe("consultar", () => {
  it("ensena la promocion como la devolvio el servidor: estado, reglas, fechas, precio con ella y aceptacion", () => {
    pintar(producto());

    expect(screen.getByText("Semana del cuidado")).toBeTruthy();
    expect(screen.getByText("vigente")).toBeTruthy();
    expect(screen.getByText("20 % de descuento")).toBeTruthy();
    expect(screen.getByText("Hasta el 2026-12-31")).toBeTruthy();
    expect(screen.getByText(/Con la promocion:/).closest("p")!.textContent).toContain(formatCop(3_600_000));
    expect(screen.getByText("Cremas corporales")).toBeTruthy();
    expect(screen.getByText("Condiciones aceptadas.")).toBeTruthy();
    expect(simular).not.toHaveBeenCalled();
  });

  it("una suspendida o sin precio valido dice por que, con el motivo del servidor", () => {
    pintar(producto({ ...VEINTE, status: "SUSPENDIDA", suspendedReason: "OFERTA_FIJA", unitPriceCents: null }));
    expect(screen.getByText("suspendida")).toBeTruthy();
    expect(screen.getByText(/El producto tiene precio de oferta, y no se acumulan/)).toBeTruthy();
    cleanup();

    pintar(producto({ ...VEINTE, status: "INVALIDA", invalidReason: "NO_REBAJA", unitPriceCents: null }));
    expect(screen.getByText(/no rebaja nada/)).toBeTruthy();
    // El estado y el precio con la promocion dicen lo mismo.
    expect(screen.getAllByText(/sin un precio valido/)).toHaveLength(2);
  });

  it("sin promocion lo dice y ofrece agregarla", () => {
    pintar(producto(null));
    expect(screen.getByText("Este producto no tiene promocion.")).toBeTruthy();
    expect(boton("Agregar promocion").disabled).toBe(false);
  });
});

describe("crear y editar", () => {
  it("agregar: se previsualiza en el servidor y se guarda con el producto, con la version que se previsualizo", async () => {
    const nueva: ProductPromotion = { ...VEINTE, id: "promo-2", name: "Quincena", percent: 15, conditionsVersion: "v-15" };
    simular.mockResolvedValueOnce(simulado(3_825_000, nueva));
    guardar.mockResolvedValueOnce(guardadoCon(nueva));
    pintar(producto(null));

    fireEvent.click(boton("Agregar promocion"));
    llenarQuince();
    fireEvent.click(boton("Previsualizar"));

    expect(await screen.findByText(cop(3_825_000))).toBeTruthy();
    const [negocio, id, datos] = simular.mock.calls[0]!;
    expect([negocio, id]).toEqual(["b1", "v-250"]);
    expect((datos as FormData).get("promotionAction")).toBe("SET");
    expect(promocionEnviada(datos as FormData)).toEqual({
      name: "Quincena",
      description: "Aceites corporales",
      type: "PORCENTAJE",
      percent: 15,
      amountCents: null,
      minQuantity: null,
      startsOn: null,
      endsOn: null,
      active: true,
      acceptance: { accepted: true, version: null },
    });
    expect((datos as FormData).get("title")).toBe("Aceite de almendras 250 ml");

    enviar();

    await waitFor(() => expect(guardar).toHaveBeenCalledTimes(1));
    const enviados = datosDe(guardar, 0);
    expect(enviados.get("promotionAction")).toBe("SET");
    expect(promocionEnviada(enviados).acceptance).toEqual({ accepted: true, version: "v-15" });
    expect(screen.queryByRole("dialog")).toBeNull();
    await waitFor(() => expect(avisos.success).toHaveBeenCalledWith(expect.stringContaining("promocion Quincena")));
  });

  it("editar la que hay: se cambian el nombre, la descripcion y las reglas, y va todo en el SET", async () => {
    guardar.mockResolvedValueOnce(guardadoCon(VEINTE));
    pintar(producto());

    fireEvent.click(boton("Editar"));
    expect((editor().getByLabelText("Nombre") as HTMLInputElement).value).toBe("Semana del cuidado");
    fireEvent.change(editor().getByLabelText("Nombre"), { target: { value: "Semana del aceite" } });
    fireEvent.change(editor().getByLabelText("Descripcion"), { target: { value: "Solo aceites" } });
    fireEvent.change(editor().getByLabelText("Cantidad minima"), { target: { value: "3" } });
    fireEvent.change(editor().getByLabelText("Desde"), { target: { value: "2026-11-01" } });
    enviar();

    await waitFor(() => expect(guardar).toHaveBeenCalledTimes(1));
    expect(promocionEnviada(datosDe(guardar, 0))).toMatchObject({
      name: "Semana del aceite",
      description: "Solo aceites",
      percent: 20,
      minQuantity: 3,
      startsOn: "2026-11-01",
      endsOn: "2026-12-31",
      active: true,
      acceptance: null,
    });
  });

  it("al agregar un producto se previsualiza con la simulacion de crear (sin id)", async () => {
    simular.mockResolvedValueOnce(simulado(3_825_000, { ...VEINTE, name: "Quincena" }));
    pintar(null);

    fireEvent.click(boton("Agregar promocion"));
    llenarQuince();
    fireEvent.click(boton("Previsualizar"));

    await waitFor(() => expect(simular).toHaveBeenCalledTimes(1));
    expect(simular.mock.calls[0]![1]).toBeNull();
    expect(screen.getByText("Se guarda al agregar el producto.")).toBeTruthy();
  });

  it("lo que no se puede leer se dice sin preguntarle al servidor", () => {
    pintar(producto(null));
    fireEvent.click(boton("Agregar promocion"));
    fireEvent.change(editor().getByLabelText("Porcentaje"), { target: { value: "veinte" } });
    fireEvent.click(boton("Previsualizar"));

    expect(screen.getAllByText(/Escribe el porcentaje como un numero entero/).length).toBeGreaterThan(0);
    expect(simular).not.toHaveBeenCalled();
  });

  it("el error del servidor al previsualizar se ensena tal cual", async () => {
    simular.mockResolvedValueOnce({
      ok: false,
      error: "Para activar la promocion acepta sus condiciones.",
      code: "REQUIERE_CONFIRMACION",
    });
    pintar(producto(null));
    fireEvent.click(boton("Agregar promocion"));
    fireEvent.change(editor().getByLabelText("Nombre"), { target: { value: "Quincena" } });
    fireEvent.change(editor().getByLabelText("Porcentaje"), { target: { value: "15" } });
    fireEvent.click(editor().getByLabelText(/^Activa:/));
    fireEvent.click(boton("Previsualizar"));

    expect(await screen.findByText("Para activar la promocion acepta sus condiciones.")).toBeTruthy();
  });

  it("si guardar falla por la promocion, el error del servidor se ve y lo escrito sigue ahi", async () => {
    guardar.mockResolvedValueOnce({ error: "La fecha final ya paso: cambiala o guarda la promocion inactiva.", code: "PROMOCION_VENCIDA" });
    pintar(producto());
    fireEvent.click(boton("Editar"));
    fireEvent.change(editor().getByLabelText("Hasta"), { target: { value: "2026-01-01" } });
    enviar();

    expect(await screen.findByText(/La fecha final ya paso/)).toBeTruthy();
    expect((editor().getByLabelText("Hasta") as HTMLInputElement).value).toBe("2026-01-01");
    expect(push).not.toHaveBeenCalled();
  });
});

describe("activar, desactivar y retirar", () => {
  it("desactivar: se previsualiza sola y se guarda como SET inactiva, sin volver a aceptar", async () => {
    simular.mockResolvedValueOnce(simulado(4_500_000, { ...VEINTE, active: false, status: "INACTIVA" }));
    guardar.mockResolvedValueOnce(guardadoCon({ ...VEINTE, active: false, status: "INACTIVA" }));
    pintar(producto());

    fireEvent.click(boton("Desactivar"));

    await waitFor(() => expect(simular).toHaveBeenCalledTimes(1));
    expect(promocionEnviada(datosDe(simular, 0))).toMatchObject({ active: false, acceptance: null, name: "Semana del cuidado" });
    expect(await screen.findByText(/Semana del cuidado, inactiva/)).toBeTruthy();
    enviar();
    await waitFor(() => expect(guardar).toHaveBeenCalledTimes(1));
    expect(promocionEnviada(datosDe(guardar, 0)).active).toBe(false);
  });

  it("activar una inactiva manda active true", async () => {
    simular.mockResolvedValueOnce(simulado(3_600_000, VEINTE));
    pintar(producto({ ...VEINTE, active: false, status: "INACTIVA" }));

    fireEvent.click(boton("Activar"));

    await waitFor(() => expect(simular).toHaveBeenCalledTimes(1));
    expect(promocionEnviada(datosDe(simular, 0)).active).toBe(true);
  });

  it("quitar: REMOVE sin promocion en el cuerpo; descartar vuelve a no tocarla", async () => {
    simular.mockResolvedValue(simulado(4_500_000, null));
    guardar.mockResolvedValue(guardadoCon(null));
    pintar(producto());

    fireEvent.click(boton("Quitar"));

    await waitFor(() => expect(simular).toHaveBeenCalledTimes(1));
    expect(datosDe(simular, 0).get("promotionAction")).toBe("REMOVE");
    expect(datosDe(simular, 0).get("promotion")).toBeNull();
    expect(screen.getByText(/deja de tener la promocion y se cobra el precio de lista/)).toBeTruthy();

    fireEvent.click(boton("Descartar cambios de la promocion"));
    enviar();
    await waitFor(() => expect(guardar).toHaveBeenCalledTimes(1));
    expect(datosDe(guardar, 0).get("promotionAction")).toBeNull();
  });

  it("cambiar el precio con la promocion ya decidida en la seccion no vuelve a preguntar", async () => {
    simular.mockResolvedValueOnce(simulado(5_000_000, null));
    guardar.mockResolvedValueOnce(guardadoCon(null));
    pintar(producto());

    fireEvent.change(screen.getByLabelText("Precio"), { target: { value: "50.000" } });
    fireEvent.click(boton("Quitar"));
    enviar();

    await waitFor(() => expect(guardar).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(datosDe(guardar, 0).get("promotionAction")).toBe("REMOVE");
    expect(datosDe(guardar, 0).get("priceCents")).toBe("50.000");
  });
});

describe("lo que el negocio puede hacer", () => {
  const SIN_MODULO: DisponibilidadDePromociones = {
    enabled: false,
    blockers: [{ code: "SIN_MODULO_TIENDA", message: "El negocio no tiene el modulo Tienda encendido." }],
  };

  it("sin el modulo Tienda no se agrega ni se edita, pero se puede quitar la que haya", () => {
    pintar(producto(null), SIN_MODULO);
    expect(boton("Agregar promocion").disabled).toBe(true);
    expect(screen.getByText(/No se pueden crear ni editar promociones/)).toBeTruthy();
    cleanup();

    pintar(producto(), SIN_MODULO);
    expect(boton("Editar").disabled).toBe(true);
    expect(boton("Desactivar").disabled).toBe(true);
    expect(boton("Quitar").disabled).toBe(false);
  });

  it("con una tienda externa se avisa que solo se pueden guardar inactivas, y se deja editar", () => {
    pintar(producto(null), {
      enabled: false,
      blockers: [{ code: "TIENDA_EXTERNA", message: "Hay una tienda externa conectada. Se pueden guardar inactivas." }],
    });
    expect(screen.getByText(/Se pueden guardar inactivas/)).toBeTruthy();
    expect(boton("Agregar promocion").disabled).toBe(false);
  });
});
