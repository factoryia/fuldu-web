import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import type { ConfirmacionState, RevisionState } from "@/lib/actions/productos";
import type {
  ConfirmacionDeImportacion,
  DecisionDeImportacion,
  FilaDeImportacion,
  Product,
  ProductPromotion,
  RevisionDeImportacion,
} from "@/types";

/**
 * La importacion CSV con revision (F6): que se ensena antes de guardar, que
 * decide quien importa por cada producto y que se manda al confirmar. Las
 * acciones de servidor se reemplazan: aqui se mira lo que la pantalla les
 * manda y lo que hace con lo que devuelven.
 */
const revisar = vi.fn();
const confirmar = vi.fn();
vi.mock("@/lib/actions/productos", () => ({
  revisarImportacionAction: (...a: unknown[]) => revisar(...a),
  confirmarImportacionAction: (...a: unknown[]) => confirmar(...a),
}));

const { ImportarCatalogo } = await import("./importar-catalogo");

beforeAll(() => {
  // jsdom no implementa <dialog>.showModal.
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
});

afterEach(() => {
  cleanup();
  revisar.mockReset();
  confirmar.mockReset();
});

const VEINTE: ProductPromotion = {
  id: "promo-250",
  name: "Semana del cuidado",
  description: "Aceites",
  conditionsSummary: "20 % de descuento",
  type: "PORCENTAJE",
  percent: 20,
  amountCents: null,
  minQuantity: null,
  startsOn: "2026-10-20",
  endsOn: "2026-12-31",
  active: true,
  status: "VIGENTE",
  suspendedReason: null,
  invalidReason: null,
  unitPriceCents: 3_600_000,
  general: true,
  conditionsVersion: "v-250",
  accepted: true,
  warnings: [],
};

const LLEVA: ProductPromotion = {
  ...VEINTE,
  id: "promo-500",
  name: "Lleva",
  conditionsSummary: "$ 10.000 menos por unidad",
  type: "IMPORTE_POR_UNIDAD",
  percent: null,
  amountCents: 1_000_000,
  unitPriceCents: 3_500_000,
  conditionsVersion: "v-500",
};

function producto(id: string, titulo: string, precio: number, efectivo: number, promotion: ProductPromotion | null): Product {
  return {
    id,
    sku: id.toUpperCase(),
    title: titulo,
    description: null,
    priceCents: precio,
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
    effectivePriceCents: efectivo,
    promotion,
  };
}

function fila(parcial: Partial<FilaDeImportacion> & Pick<FilaDeImportacion, "row" | "kind" | "status">): FilaDeImportacion {
  return {
    sku: null,
    operation: null,
    reason: null,
    message: null,
    code: null,
    fingerprint: null,
    productId: null,
    title: null,
    itemGroupId: null,
    attributes: [],
    priceCents: null,
    current: null,
    proposed: null,
    ...parcial,
  };
}

const NUEVA = fila({ row: 2, kind: "LISTA", status: "CREADA", operation: "CREAR", sku: "NUEVA", title: "Crema nueva", priceCents: 1_000_000 });

const DE_250 = fila({
  row: 3,
  kind: "DECISION",
  status: "REQUIERE_DECISION",
  reason: "PROMOCION_VIGENTE",
  message: "Tiene la promocion Semana del cuidado vigente.",
  fingerprint: "huella-250",
  productId: "v-250",
  sku: "ALM-250",
  title: "Aceite de almendras 250 ml",
  itemGroupId: "aceite-almendras",
  attributes: [{ name: "Tamano", value: "250 ml" }],
  priceCents: 5_000_000,
  current: producto("v-250", "Aceite de almendras 250 ml", 4_500_000, 3_600_000, VEINTE),
  proposed: producto("v-250", "Aceite de almendras 250 ml", 5_000_000, 4_000_000, { ...VEINTE, unitPriceCents: 4_000_000 }),
});

const DE_500 = fila({
  row: 4,
  kind: "DECISION",
  status: "REQUIERE_DECISION",
  reason: "PROMOCION_INVALIDADA",
  message: "El precio nuevo deja sin precio valido la promocion activa (Lleva).",
  fingerprint: "huella-500",
  productId: "v-500",
  sku: "ALM-500",
  title: "Aceite de almendras 500 ml",
  itemGroupId: "aceite-almendras",
  attributes: [{ name: "Tamano", value: "500 ml" }],
  priceCents: 900_000,
  current: producto("v-500", "Aceite de almendras 500 ml", 4_500_000, 3_500_000, LLEVA),
  proposed: producto("v-500", "Aceite de almendras 500 ml", 900_000, 900_000, {
    ...LLEVA,
    status: "INVALIDA",
    unitPriceCents: null,
  }),
});

const MALA = fila({ row: 5, kind: "RECHAZADA", status: "ERROR", sku: "MALA", message: "El atributo 'Color' no tiene valor." });

function revision(rows: FilaDeImportacion[], rev = "rev-1"): RevisionState {
  const r: RevisionDeImportacion = {
    revision: rev,
    ready: rows.filter((f) => f.kind === "LISTA").length,
    pending: rows.filter((f) => f.kind === "DECISION").length,
    rejected: rows.filter((f) => f.kind === "RECHAZADA").length,
    rows,
  };
  return { ok: true, revision: r };
}

function confirmado(rows: FilaDeImportacion[], parcial: Partial<ConfirmacionDeImportacion> = {}): ConfirmacionState {
  return {
    ok: true,
    resultado: {
      created: 0,
      updated: 0,
      rejectedByUser: 0,
      needsDecision: 0,
      needsReview: 0,
      conflicts: 0,
      errors: 0,
      rows,
      photoErrors: [],
      photosPending: 0,
      finished: true,
      ...parcial,
    },
  };
}

/** La simulacion de una sola fila: devuelve esa fila como quedaria. */
function simulada(f: FilaDeImportacion): RevisionState {
  return revision([f]);
}

const ARCHIVO = new File(["codigo,nombre\n"], "catalogo.csv", { type: "text/csv" });

/** Abre, elige el archivo y lo revisa; `siguientes`, las respuestas de las simulaciones que vengan despues. */
async function abrirYRevisar(rows: FilaDeImportacion[] = [NUEVA, DE_250, DE_500, MALA], ...siguientes: RevisionState[]) {
  revisar.mockResolvedValueOnce(revision(rows));
  for (const s of siguientes) revisar.mockResolvedValueOnce(s);
  render(<ImportarCatalogo businessId="b1" onClose={vi.fn()} />);
  fireEvent.change(screen.getByLabelText("El archivo"), { target: { files: [ARCHIVO] } });
  fireEvent.click(screen.getByRole("button", { name: "Revisar archivo" }));
  await screen.findByRole("button", { name: "Confirmar importacion" });
}

const seccion = (row: number) => within(screen.getByRole("region", { name: new RegExp(`^Fila ${row}:`) }));
const botonConfirmar = () =>
  screen.getByRole("button", { name: /Confirmar importacion|Importando|Confirmar de nuevo en/ }) as HTMLButtonElement;

/** El FormData de la llamada n a una accion (va en el ultimo argumento). */
function datos(mock: typeof revisar, n: number): FormData {
  const c = mock.mock.calls[n]!;
  return c[c.length - 1] as FormData;
}

function decisionesEnviadas(n = 0): DecisionDeImportacion[] {
  return JSON.parse(String(datos(confirmar, n).get("decisions")));
}

describe("la revision antes de guardar", () => {
  it("ensena que entra solo, que no puede entrar y, por producto, los precios y la promocion actual y propuesta", async () => {
    await abrirYRevisar();

    expect(revisar).toHaveBeenCalledTimes(1);
    expect(datos(revisar, 0).get("file")).toBe(ARCHIVO);
    expect(datos(revisar, 0).has("decisions")).toBe(false);
    expect(confirmar).not.toHaveBeenCalled();
    expect(screen.getByText(/1 entra sola .* 2 piden tu decision .* 1 no puede entrar/)).toBeTruthy();
    expect(screen.getByText("Ver la que entra sola")).toBeTruthy();
    expect(screen.getByText(/Todavia no se ha guardado nada/)).toBeTruthy();
    expect(screen.getByText("Fila 5: El atributo 'Color' no tiene valor.")).toBeTruthy();

    const f3 = seccion(3);
    expect(f3.getByText(/ALM-250 · Tamano: 250 ml · variante de aceite-almendras/)).toBeTruthy();
    expect(f3.getByText(/45\.000/)).toBeTruthy();
    expect(f3.getByText(/50\.000/)).toBeTruthy();
    expect(f3.getByText("Semana del cuidado")).toBeTruthy();
    expect(f3.getByText(/20 % de descuento, del 2026-10-20 al 2026-12-31 \(vigente\)/)).toBeTruthy();
    // Lo que paga hoy un cliente, una sola vez: con la promocion general vigente es ese mismo precio.
    expect(f3.getAllByText(/36\.000/)).toHaveLength(1);
    expect(f3.getByText(/36\.000 con la promocion Semana del cuidado/)).toBeTruthy();
    expect(f3.getByText(/40\.000; la promocion quedaria vigente/)).toBeTruthy();
    expect(f3.getByText(/calculo previo/)).toBeTruthy();

    const f4 = seccion(4);
    expect(f4.getByText(/Tamano: 500 ml/)).toBeTruthy();
    expect(f4.getByText(/la promocion quedaria sin un precio valido/)).toBeTruthy();
    expect(f4.getByText(/deja sin precio valido la promocion activa \(Lleva\)/)).toBeTruthy();
    expect(screen.getByText("Faltan 2 decisiones")).toBeTruthy();
    expect(botonConfirmar().disabled).toBe(true);
  });
});

describe("las decisiones por producto", () => {
  it("aplicar el precio de una fila y rechazar el de otra: cada decision va con su producto y su huella", async () => {
    confirmar.mockResolvedValue(confirmado([], { updated: 1, rejectedByUser: 1 }));
    await abrirYRevisar();

    fireEvent.click(seccion(3).getByLabelText(/Aplicar el precio nuevo/));
    fireEvent.click(seccion(4).getByLabelText(/Rechazar y conservar el precio actual/));
    expect(botonConfirmar().disabled).toBe(false);
    fireEvent.click(botonConfirmar());

    await waitFor(() => expect(confirmar).toHaveBeenCalledTimes(1));
    expect(datos(confirmar, 0).get("file")).toBe(ARCHIVO);
    expect(datos(confirmar, 0).get("revision")).toBe("rev-1");
    expect(String(datos(confirmar, 0).get("confirmationKey"))).toMatch(/^[A-Za-z0-9_-]{16,64}$/);
    expect(decisionesEnviadas()).toEqual([
      { row: 3, productId: "v-250", fingerprint: "huella-250", apply: true, promotionAction: "KEEP" },
      { row: 4, productId: "v-500", fingerprint: "huella-500", apply: false, promotionAction: "KEEP" },
    ]);
  });

  it("si el precio invalida la promocion, aplicar exige resolverla y simularla antes de confirmar", async () => {
    confirmar.mockResolvedValue(confirmado([], { updated: 1 }));
    await abrirYRevisar(undefined, simulada({ ...DE_500, status: "ACTUALIZADA", proposed: { ...DE_500.proposed!, promotion: null } }));
    fireEvent.click(seccion(3).getByLabelText(/Rechazar/));

    fireEvent.click(seccion(4).getByLabelText(/Aplicar el precio nuevo/));

    expect(seccion(4).getByText("Mantenerla no es posible con este precio.")).toBeTruthy();
    expect(seccion(4).queryByLabelText(/Mantener/)).toBeNull();
    expect(screen.getByText("Falta 1 decision")).toBeTruthy();
    expect(botonConfirmar().disabled).toBe(true);

    fireEvent.click(seccion(4).getByLabelText(/Quitar la promocion/));

    await waitFor(() => expect(botonConfirmar().disabled).toBe(false));
    expect(datos(revisar, 1).getAll("rows")).toEqual(["4"]);
    expect(JSON.parse(String(datos(revisar, 1).get("decisions")))).toEqual([
      { row: 4, productId: "v-500", fingerprint: "huella-500", apply: true, promotionAction: "REMOVE" },
    ]);
    expect(seccion(4).getByText(/todavia no se ha guardado/)).toBeTruthy();
    expect(seccion(4).getByText(/sin promocion/)).toBeTruthy();

    fireEvent.click(botonConfirmar());
    await waitFor(() => expect(confirmar).toHaveBeenCalledTimes(1));
    expect(decisionesEnviadas()[1]).toEqual({
      row: 4, productId: "v-500", fingerprint: "huella-500", apply: true, promotionAction: "REMOVE",
    });
  });

  it("modificar: previsualiza SET con la promocion de ESA variante y confirma con la version simulada", async () => {
    const modificada = { ...LLEVA, amountCents: 200_000, unitPriceCents: 700_000, conditionsVersion: "v-500-b" };
    confirmar.mockResolvedValue(confirmado([], { updated: 1 }));
    await abrirYRevisar(undefined, simulada({ ...DE_500, status: "ACTUALIZADA", proposed: { ...DE_500.proposed!, effectivePriceCents: 700_000, promotion: modificada } }));
    fireEvent.click(seccion(3).getByLabelText(/Rechazar/));
    fireEvent.click(seccion(4).getByLabelText(/Aplicar el precio nuevo/));
    fireEvent.click(seccion(4).getByLabelText(/Modificar la promocion/));
    expect(revisar).toHaveBeenCalledTimes(1);

    fireEvent.change(seccion(4).getByLabelText("Descuento por unidad"), { target: { value: "2.000" } });
    fireEvent.click(seccion(4).getByLabelText(/Acepto las condiciones/));
    fireEvent.click(seccion(4).getByRole("button", { name: "Previsualizar" }));

    await waitFor(() => expect(botonConfirmar().disabled).toBe(false));
    const simulo = JSON.parse(String(datos(revisar, 1).get("decisions")))[0];
    expect(simulo).toMatchObject({ row: 4, productId: "v-500", apply: true, promotionAction: "SET" });
    expect(simulo.promotion).toMatchObject({
      name: "Lleva", type: "IMPORTE_POR_UNIDAD", amountCents: 200_000, acceptance: { accepted: true, version: null },
    });
    expect(seccion(4).getByText(/un cliente pagaria/).textContent).toMatch(/7\.000 con la promocion Lleva\.$/);

    // Cambiar algo despues de previsualizar vuelve a pedir la simulacion.
    fireEvent.change(seccion(4).getByLabelText("Descuento por unidad"), { target: { value: "3.000" } });
    expect(botonConfirmar().disabled).toBe(true);
    fireEvent.change(seccion(4).getByLabelText("Descuento por unidad"), { target: { value: "2.000" } });
    expect(botonConfirmar().disabled).toBe(false);

    fireEvent.click(botonConfirmar());
    await waitFor(() => expect(confirmar).toHaveBeenCalledTimes(1));
    const enviada = decisionesEnviadas()[1]!;
    expect(enviada.promotion).toMatchObject({ name: "Lleva", amountCents: 200_000, acceptance: { accepted: true, version: "v-500-b" } });
    expect(decisionesEnviadas()[0]!.promotion).toBeUndefined();
  });

  it("una resolucion que el servidor rechaza se explica y no deja confirmar", async () => {
    await abrirYRevisar(undefined, simulada({
      ...DE_500,
      status: "CONFLICTO",
      code: "CONDICIONES_NO_SOPORTADAS",
      message: "Para activar la promocion acepta sus condiciones.",
    }));
    fireEvent.click(seccion(3).getByLabelText(/Rechazar/));
    fireEvent.click(seccion(4).getByLabelText(/Aplicar el precio nuevo/));
    fireEvent.click(seccion(4).getByLabelText(/Modificar la promocion/));
    fireEvent.change(seccion(4).getByLabelText("Descuento por unidad"), { target: { value: "2.000" } });
    fireEvent.click(seccion(4).getByRole("button", { name: "Previsualizar" }));

    expect(await seccion(4).findByText("Para activar la promocion acepta sus condiciones.")).toBeTruthy();
    expect(botonConfirmar().disabled).toBe(true);
    fireEvent.click(botonConfirmar());
    expect(confirmar).not.toHaveBeenCalled();
  });
});

describe("despues de confirmar", () => {
  it("separa lo aplicado (con el precio que devolvio el servidor) de lo rechazado y lo que no entro", async () => {
    confirmar.mockResolvedValue(confirmado(
      [
        { ...NUEVA },
        { ...DE_250, status: "ACTUALIZADA" },
        { ...DE_500, status: "RECHAZADA_POR_USUARIO", message: "Rechazaste el precio nuevo: el producto y su promocion siguen como estaban." },
        { ...MALA },
      ],
      { created: 1, updated: 1, rejectedByUser: 1, errors: 1 },
    ));
    await abrirYRevisar();
    fireEvent.click(seccion(3).getByLabelText(/Aplicar el precio nuevo/));
    fireEvent.click(seccion(4).getByLabelText(/Rechazar/));
    fireEvent.click(botonConfirmar());

    expect(await screen.findByText(/1 creado · 1 actualizado · 1 con el precio rechazado · 1 sin aplicar/)).toBeTruthy();
    expect(screen.getByText(/Fila 3 · Aceite de almendras 250 ml: .*50\.000; un cliente paga .*40\.000 \(promocion Semana del cuidado: vigente\)/)).toBeTruthy();
    expect(screen.getByText("Fila 4 · Aceite de almendras 500 ml: Precio rechazado.")).toBeTruthy();
    expect(screen.getByText("Fila 5: No entro.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Revisar de nuevo lo pendiente" })).toBeNull();
  });

  it("lo que cambio desde la revision se puede revisar de nuevo, y se conservan las decisiones que siguen valiendo", async () => {
    confirmar.mockResolvedValue(confirmado(
      [{ ...DE_250, status: "REVISAR", message: "El producto o su promocion cambiaron desde la revision." }, { ...DE_500, status: "RECHAZADA_POR_USUARIO" }],
      { needsReview: 1, rejectedByUser: 1 },
    ));
    await abrirYRevisar([DE_250, DE_500]);
    fireEvent.click(seccion(3).getByLabelText(/Aplicar el precio nuevo/));
    fireEvent.click(seccion(4).getByLabelText(/Rechazar/));
    fireEvent.click(botonConfirmar());
    expect(await screen.findByText(/Fila 3 · Aceite de almendras 250 ml: Cambio desde la revision\./)).toBeTruthy();

    revisar.mockResolvedValueOnce(revision([{ ...DE_250, fingerprint: "huella-250-nueva" }, DE_500]));
    fireEvent.click(screen.getByRole("button", { name: "Revisar de nuevo lo pendiente" }));
    await screen.findByRole("button", { name: "Confirmar importacion" });

    expect((seccion(3).getByLabelText(/Aplicar el precio nuevo/) as HTMLInputElement).checked).toBe(false);
    expect((seccion(4).getByLabelText(/Rechazar/) as HTMLInputElement).checked).toBe(true);
    expect(screen.getByText("Falta 1 decision")).toBeTruthy();
  });
});

describe("errores, reintentos y doble clic", () => {
  it("un error al confirmar no pierde las decisiones; reintentar lo mismo usa la misma llave", async () => {
    confirmar.mockResolvedValueOnce({ ok: false, error: "No se pudo contactar el servidor", code: "backend_unreachable" });
    confirmar.mockResolvedValueOnce(confirmado([], { updated: 1 }));
    await abrirYRevisar([DE_250]);
    fireEvent.click(seccion(3).getByLabelText(/Aplicar el precio nuevo/));

    fireEvent.click(botonConfirmar());

    expect(await screen.findByText(
      "No se pudo contactar el servidor. Puedes volver a confirmar: si ya se habia aplicado, no se repite.",
    )).toBeTruthy();
    expect((seccion(3).getByLabelText(/Aplicar el precio nuevo/) as HTMLInputElement).checked).toBe(true);
    fireEvent.click(botonConfirmar());
    await waitFor(() => expect(confirmar).toHaveBeenCalledTimes(2));
    expect(datos(confirmar, 1).get("confirmationKey")).toBe(datos(confirmar, 0).get("confirmationKey"));
  });

  it("si quedaron filas por un error temporal, lo dice y Reintentar lo que falto confirma con la misma llave", async () => {
    const temporal = fila({
      row: 2,
      kind: "RECHAZADA",
      status: "ERROR",
      sku: "NUEVA-1",
      title: "Nueva",
      code: "ERROR_TEMPORAL",
      message: "No se pudo aplicar por un error temporal y no quedo nada a medias.",
    });
    confirmar.mockResolvedValueOnce(confirmado([temporal], { errors: 1, finished: false }));
    confirmar.mockResolvedValueOnce(confirmado([NUEVA], { created: 1 }));
    await abrirYRevisar([NUEVA]);

    fireEvent.click(botonConfirmar());

    expect(await screen.findByText(/1 fila no se pudo aplicar por un error temporal, sin dejar nada a medias/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Revisar de nuevo lo pendiente" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Reintentar lo que falto" }));

    expect(await screen.findByText(/1 creado · 0 actualizados/)).toBeTruthy();
    expect(confirmar).toHaveBeenCalledTimes(2);
    expect(datos(confirmar, 1).get("confirmationKey")).toBe(datos(confirmar, 0).get("confirmationKey"));
    expect(screen.queryByText(/por un error temporal/)).toBeNull();
    expect(screen.queryByRole("button", { name: "Reintentar lo que falto" })).toBeNull();
  });

  it("si otra peticion la esta aplicando, espera lo que pide el servidor (sin reintentar solo) y reintentar usa la misma llave", async () => {
    confirmar.mockResolvedValueOnce({
      ok: false,
      error: "Esta importacion se esta aplicando. Vuelve a confirmar en unos segundos: no se repite lo que ya se aplico.",
      code: "CONFIRMACION_EN_CURSO",
      retryAfter: 1,
    });
    confirmar.mockResolvedValueOnce(confirmado([NUEVA], { created: 1 }));
    await abrirYRevisar([NUEVA]);

    fireEvent.click(botonConfirmar());

    expect(await screen.findByText(
      "Esta importacion se esta aplicando. Vuelve a confirmar en unos segundos: no se repite lo que ya se aplico.",
    )).toBeTruthy();
    expect(botonConfirmar().textContent).toBe("Confirmar de nuevo en 1 s");
    expect(botonConfirmar().disabled).toBe(true);
    fireEvent.click(botonConfirmar());
    expect(confirmar).toHaveBeenCalledTimes(1);

    await waitFor(() => expect(botonConfirmar().disabled).toBe(false), { timeout: 3000 });
    expect(confirmar).toHaveBeenCalledTimes(1);
    fireEvent.click(botonConfirmar());
    expect(await screen.findByText(/1 creado · 0 actualizados/)).toBeTruthy();
    expect(datos(confirmar, 1).get("confirmationKey")).toBe(datos(confirmar, 0).get("confirmationKey"));
  });

  it("si una interrumpida se podra retomar mas tarde, lo dice y no deja confirmar antes de tiempo", async () => {
    confirmar.mockResolvedValueOnce({
      ok: false,
      error: "Esta importacion se interrumpio mientras se aplicaba (no da senales hace 70 s). Podras retomarla en 51 s con el mismo boton: lo que ya se aplico no se repite.",
      code: "CONFIRMACION_EN_CURSO",
      retryAfter: 51,
    });
    await abrirYRevisar([NUEVA]);

    fireEvent.click(botonConfirmar());

    expect(await screen.findByText(/Podras retomarla en 51 s con el mismo boton/)).toBeTruthy();
    expect(botonConfirmar().textContent).toBe("Confirmar de nuevo en 51 s");
    expect(botonConfirmar().disabled).toBe(true);
  });

  it("si quedaron fotos sin guardar, lo dice y Reintentar lo que falto confirma con la misma llave", async () => {
    confirmar.mockResolvedValueOnce(confirmado([NUEVA], {
      created: 1,
      finished: false,
      photosPending: 1,
      photoErrors: ["Fila 2: no se pudo guardar la foto de https://cdn/s2.jpg: el almacenamiento no responde"],
    }));
    confirmar.mockResolvedValueOnce(confirmado([NUEVA], { created: 1 }));
    await abrirYRevisar([NUEVA]);

    fireEvent.click(botonConfirmar());

    expect(await screen.findByText(/1 producto quedo con fotos sin guardar por un error temporal/)).toBeTruthy();
    expect(screen.queryByText(/filas? no se pudo aplicar/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Reintentar lo que falto" }));
    await waitFor(() => expect(confirmar).toHaveBeenCalledTimes(2));
    expect(datos(confirmar, 1).get("confirmationKey")).toBe(datos(confirmar, 0).get("confirmationKey"));
    expect(await screen.findByText(/1 creado · 0 actualizados/)).toBeTruthy();
    expect(screen.queryByText(/fotos sin guardar/)).toBeNull();
  });

  it("si el archivo no es el revisado, lo dice y ofrece revisarlo de nuevo", async () => {
    confirmar.mockResolvedValue({ ok: false, error: "El archivo no es el que revisaste.", code: "ARCHIVO_DISTINTO" });
    await abrirYRevisar([DE_250]);
    fireEvent.click(seccion(3).getByLabelText(/Aplicar el precio nuevo/));
    fireEvent.click(botonConfirmar());

    expect(await screen.findByText(/El archivo no es el que revisaste\. Pulsa Revisar de nuevo\./)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Revisar de nuevo" })).toBeTruthy();
  });

  it("dos clics seguidos en Confirmar mandan una sola confirmacion", async () => {
    let soltar!: (v: ConfirmacionState) => void;
    confirmar.mockImplementation(() => new Promise<ConfirmacionState>((ok) => (soltar = ok)));
    await abrirYRevisar([DE_250]);
    fireEvent.click(seccion(3).getByLabelText(/Aplicar el precio nuevo/));

    fireEvent.click(botonConfirmar());
    fireEvent.click(botonConfirmar());

    expect(confirmar).toHaveBeenCalledTimes(1);
    expect(botonConfirmar().disabled).toBe(true);
    soltar(confirmado([], { updated: 1 }));
    expect(await screen.findByText(/0 creados · 1 actualizado/)).toBeTruthy();
  });

  it("un archivo sin productos con promocion se importa como siempre: nada que decidir", async () => {
    confirmar.mockResolvedValue(confirmado([NUEVA, { ...NUEVA, row: 3, title: "Otra" }], { created: 2 }));
    await abrirYRevisar([NUEVA, { ...NUEVA, row: 3, title: "Otra" }]);

    expect(screen.queryByRole("region")).toBeNull();
    expect(botonConfirmar().disabled).toBe(false);
    fireEvent.click(botonConfirmar());

    expect(await screen.findByText(/2 creados · 0 actualizados/)).toBeTruthy();
    expect(decisionesEnviadas()).toEqual([]);
  });

  it("un archivo que no se puede leer se dice en la revision y no se confirma nada", async () => {
    revisar.mockResolvedValueOnce({ ok: false, error: "El precio 'abc' no es un numero", code: "bad_request" });
    render(<ImportarCatalogo businessId="b1" onClose={vi.fn()} />);
    fireEvent.change(screen.getByLabelText("El archivo"), { target: { files: [ARCHIVO] } });
    fireEvent.click(screen.getByRole("button", { name: "Revisar archivo" }));

    expect(await screen.findByText("El precio 'abc' no es un numero")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Confirmar importacion" })).toBeNull();
    expect(confirmar).not.toHaveBeenCalled();
  });
});
