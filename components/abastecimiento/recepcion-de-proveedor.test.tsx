import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type {
  InsumoDeRecepcion,
  LineaDeRecepcion,
  ProveedorDeRecepcion,
  RecepcionDeProveedor,
} from "@/types";

const proveedores = vi.fn();
const insumos = vi.fn();
const recientes = vi.fn();
const subirFactura = vi.fn();
const ver = vi.fn();
const guardarFactura = vi.fn();
const agregarLinea = vi.fn();
const corregirLinea = vi.fn();
const quitarLinea = vi.fn();
const recibir = vi.fn();
const anular = vi.fn();
const registrarEnElPos = vi.fn();
const soporte = vi.fn();
vi.mock("@/lib/acciones-de-abastecimiento", () => ({
  ACCIONES_DE_RECEPCION: {
    proveedores: (...a: unknown[]) => proveedores(...a),
    insumos: (...a: unknown[]) => insumos(...a),
    recientes: (...a: unknown[]) => recientes(...a),
    subirFactura: (...a: unknown[]) => subirFactura(...a),
    ver: (...a: unknown[]) => ver(...a),
    guardarFactura: (...a: unknown[]) => guardarFactura(...a),
    agregarLinea: (...a: unknown[]) => agregarLinea(...a),
    corregirLinea: (...a: unknown[]) => corregirLinea(...a),
    quitarLinea: (...a: unknown[]) => quitarLinea(...a),
    recibir: (...a: unknown[]) => recibir(...a),
    anular: (...a: unknown[]) => anular(...a),
    registrarEnElPos: (...a: unknown[]) => registrarEnElPos(...a),
    soporte: (...a: unknown[]) => soporte(...a),
  },
}));
vi.mock("@/lib/toast", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

const { RecepcionDeProveedorDeSede } = await import("./recepcion-de-proveedor");

const ok = <T,>(datos: T) => ({ ok: true as const, datos });

const SEDES = [{ sede: "PAN", sedeName: "AL CARBON PANAMA" }];

const PROVEEDORES: ProveedorDeRecepcion[] = [
  { id: "prov-1", name: "Fruver La Cosecha", nit: "900123456", posCode: "T-77", enabled: true },
];

const INSUMOS: InsumoDeRecepcion[] = [
  { id: "tomate", name: "Tomate chonto", origin: "PROVEEDOR", invoiceUnit: "Kilo", posUnit: "KILO", factor: 1, weighed: true, enabled: true },
  { id: "lomo", name: "Lomo de res", origin: "PROVEEDOR", invoiceUnit: "Kl", posUnit: "PORCION 250 GR", factor: 4, weighed: true, enabled: true },
  { id: "cebolla", name: "Cebolla cabezona", origin: "PROVEEDOR", invoiceUnit: "Kilo", posUnit: "KILO", factor: null, weighed: true, enabled: true },
];

const linea = (over: Partial<LineaDeRecepcion> = {}): LineaDeRecepcion => ({
  id: "l1",
  position: 1,
  readDescription: "TOMATE CHONTO X KG",
  readQuantity: 12.5,
  readUnit: "kg",
  readUnitPrice: 3200,
  proposedItemId: "tomate",
  itemId: "tomate",
  itemName: "Tomate chonto",
  invoiceUnit: "Kilo",
  posUnit: "KILO",
  weighed: true,
  quantity: 12.5,
  unitPrice: 3200,
  posQuantity: 12.5,
  correctedByName: null,
  correctedAt: null,
  attention: null,
  posCode: "1020",
  posUnitCost: 3200,
  ...over,
});

const recepcion = (over: Partial<RecepcionDeProveedor> = {}): RecepcionDeProveedor => ({
  id: "r1",
  sede: "PAN",
  sedeName: "AL CARBON PANAMA",
  status: "POR_REVISAR",
  reading: "LEIDA",
  invoiceUrl: "https://archivos.test/factura.jpg",
  invoiceMime: "image/jpeg",
  supplier: PROVEEDORES[0]!,
  readSupplier: "FRUVER LA COSECHA SAS",
  readNit: "900123456",
  invoiceNumber: "FE-1043",
  invoiceDate: "2026-12-09",
  createdByName: "Camila",
  createdAt: "2026-12-09T14:00:00Z",
  receivedByName: null,
  receivedAt: null,
  voidedByName: null,
  voidedAt: null,
  voidReason: null,
  lines: [linea()],
  missing: [],
  posEntry: null,
  ...over,
});

/** Abre una recepcion desde la lista de recientes. */
async function abrir(r: RecepcionDeProveedor) {
  recientes.mockResolvedValue(ok([{ ...r, invoiceUrl: null }]));
  ver.mockResolvedValue(ok(r));
  render(<RecepcionDeProveedorDeSede businessId="b" sedes={SEDES} />);
  fireEvent.click(await screen.findByRole("button", { name: /Fruver La Cosecha|Sin proveedor/ }));
  await screen.findByRole("region", { name: "Recepción de proveedor" });
}

beforeEach(() => {
  proveedores.mockResolvedValue(ok(PROVEEDORES));
  insumos.mockResolvedValue(ok(INSUMOS));
  recientes.mockResolvedValue(ok([]));
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("Recibir proveedor", () => {
  it("REC-04: la foto sube a la sede y mientras se lee dice «Leyendo la factura…»", async () => {
    let responder: (v: unknown) => void = () => {};
    subirFactura.mockReturnValue(new Promise((r) => (responder = r)));
    render(<RecepcionDeProveedorDeSede businessId="b" sedes={SEDES} />);
    await screen.findByText("Todavía no hay recepciones en esta sede.");

    const foto = new File(["x"], "factura.jpg", { type: "image/jpeg" });
    const campo = screen.getByLabelText("Foto de la factura");
    expect(campo.getAttribute("accept")).toBe("image/*,application/pdf");
    expect(campo.getAttribute("capture")).toBe("environment");
    fireEvent.change(campo, { target: { files: [foto] } });

    expect(await screen.findByText("Leyendo la factura…")).toBeTruthy();
    expect(subirFactura).toHaveBeenCalledWith("b", "PAN", foto);

    responder(ok(recepcion()));
    expect(await screen.findByRole("region", { name: "Recepción de proveedor" })).toBeTruthy();
  });

  it("REC-04: un archivo de mas de 15 MB no se sube", async () => {
    render(<RecepcionDeProveedorDeSede businessId="b" sedes={SEDES} />);
    await screen.findByText("Todavía no hay recepciones en esta sede.");
    const grande = new File(["x"], "factura.pdf", { type: "application/pdf" });
    Object.defineProperty(grande, "size", { value: 16 * 1024 * 1024 });
    fireEvent.change(screen.getByLabelText("Archivo de la factura"), { target: { files: [grande] } });
    expect(await screen.findByText(/pesa más de 15 MB/)).toBeTruthy();
    expect(subirFactura).not.toHaveBeenCalled();
  });

  it("REC-06: una factura que no se leyo avisa y deja escribir las lineas a mano", async () => {
    await abrir(
      recepcion({
        reading: "NO_LEIDA",
        supplier: null,
        readSupplier: null,
        readNit: null,
        invoiceNumber: null,
        invoiceDate: null,
        lines: [],
        missing: ["Elige el proveedor.", "Escribe el numero de la factura.", "Agrega lo que llego."],
      }),
    );

    expect(screen.getByText("No pude leer la factura. Escribe lo que llegó.")).toBeTruthy();
    const formulario = screen.getByRole("form", { name: "Agregar una línea" });

    agregarLinea.mockResolvedValue(ok(recepcion({ reading: "NO_LEIDA", lines: [linea({ readDescription: null })] })));
    fireEvent.change(within(formulario).getByLabelText("Insumo de la línea nueva"), { target: { value: "lomo" } });
    fireEvent.change(within(formulario).getByLabelText("Cantidad de la línea nueva"), { target: { value: "10" } });
    fireEvent.change(within(formulario).getByLabelText("Precio unitario de la línea nueva"), { target: { value: "42000" } });
    fireEvent.click(within(formulario).getByRole("button", { name: "Agregar" }));

    await waitFor(() =>
      expect(agregarLinea).toHaveBeenCalledWith("b", "r1", { itemId: "lomo", quantity: 10, unitPrice: 42000 }),
    );
    expect(await screen.findByText("Escrita a mano")).toBeTruthy();
  });

  it("REC-07: la linea con atencion se marca; la buena muestra lo leido y su cantidad en el POS", async () => {
    await abrir(
      recepcion({
        lines: [
          linea(),
          linea({
            id: "l2",
            position: 2,
            readDescription: "LOMO DE RES",
            readQuantity: 10,
            readUnit: "Kl",
            readUnitPrice: 42000,
            proposedItemId: "lomo",
            itemId: "lomo",
            itemName: "Lomo de res",
            invoiceUnit: "Kl",
            posUnit: "PORCION 250 GR",
            quantity: 10,
            unitPrice: 42000,
            posQuantity: 40,
          }),
          linea({
            id: "l3",
            position: 3,
            readDescription: "CEBOLLA CABEZONA",
            itemId: "cebolla",
            itemName: "Cebolla cabezona",
            posQuantity: null,
            attention: "Cebolla cabezona no tiene conversion a la unidad del POS: ponle el factor en el maestro.",
          }),
        ],
        missing: ["Una linea necesita tu atencion."],
      }),
    );

    const buena = screen.getByRole("listitem", { name: "Línea 1" });
    expect(within(buena).getByText("Leído: TOMATE CHONTO X KG · 12,5 kg · $3.200")).toBeTruthy();
    expect(within(buena).getByText("12,5 Kilo → 12,5 KILO")).toBeTruthy();
    expect(buena.hasAttribute("data-atencion")).toBe(false);

    const porcionada = screen.getByRole("listitem", { name: "Línea 2" });
    expect(within(porcionada).getByText("10 Kl → 40 PORCION 250 GR")).toBeTruthy();

    const mala = screen.getByRole("listitem", { name: "Línea 3" });
    expect(mala.hasAttribute("data-atencion")).toBe(true);
    expect(
      within(mala).getByText(
        "Necesita tu atención: Cebolla cabezona no tiene conversion a la unidad del POS: ponle el factor en el maestro.",
      ),
    ).toBeTruthy();
    expect(within(mala).queryByText(/→/)).toBeNull();
  });

  it("REC-08: cambiar el insumo de una linea la corrige con insumo, cantidad y precio; se ve quien corrigio", async () => {
    await abrir(recepcion());
    corregirLinea.mockResolvedValue(
      ok(
        recepcion({
          lines: [
            linea({
              itemId: "lomo",
              itemName: "Lomo de res",
              invoiceUnit: "Kl",
              posUnit: "PORCION 250 GR",
              posQuantity: 50,
              correctedByName: "Camila",
              correctedAt: "2026-12-09T14:05:00Z",
            }),
          ],
        }),
      ),
    );

    fireEvent.change(screen.getByLabelText("Insumo de la línea 1"), { target: { value: "lomo" } });

    await waitFor(() =>
      expect(corregirLinea).toHaveBeenCalledWith("b", "r1", "l1", {
        itemId: "lomo",
        quantity: 12.5,
        unitPrice: 3200,
      }),
    );
    expect(await screen.findByText("Corregido por Camila")).toBeTruthy();
  });

  it("REC-08: corregir la cantidad pide guardar y manda la cantidad escrita", async () => {
    await abrir(recepcion());
    corregirLinea.mockResolvedValue(ok(recepcion()));
    fireEvent.change(screen.getByLabelText("Cantidad de la línea 1 en Kilo"), { target: { value: "11,8" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar" }));
    await waitFor(() =>
      expect(corregirLinea).toHaveBeenCalledWith("b", "r1", "l1", {
        itemId: "tomate",
        quantity: 11.8,
        unitPrice: 3200,
      }),
    );
  });

  it("REC-12: «Recibir» no se enciende mientras falte algo, y dice que falta", async () => {
    await abrir(recepcion({ missing: ["Elige el proveedor.", "Una linea necesita tu atencion."] }));
    const boton = screen.getByRole("button", { name: "Recibir" }) as HTMLButtonElement;
    expect(boton.disabled).toBe(true);
    expect(screen.getByText("Elige el proveedor.")).toBeTruthy();
    expect(screen.getByText("Una linea necesita tu atencion.")).toBeTruthy();
  });

  it("REC-12: recibida queda de solo lectura, con quien y cuando", async () => {
    await abrir(recepcion());
    recibir.mockResolvedValue(
      ok(recepcion({ status: "RECIBIDA", receivedByName: "Camila", receivedAt: "2026-12-09T14:10:00Z" })),
    );
    fireEvent.click(screen.getByRole("button", { name: "Recibir" }));
    fireEvent.click(screen.getByRole("button", { name: "Sí, recibir" }));

    await waitFor(() => expect(recibir).toHaveBeenCalledWith("b", "r1"));
    expect(await screen.findByText(/Por Camila el/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Recibir" })).toBeNull();
    expect(screen.queryByLabelText("Insumo de la línea 1")).toBeNull();
    expect(screen.queryByRole("form", { name: "Agregar una línea" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Quitar la línea 1" })).toBeNull();
    expect(screen.getByText("12,5 Kilo → 12,5 KILO")).toBeTruthy();
  });

  it("REC-12: anular pide la razon; sin razon no se anula", async () => {
    await abrir(recepcion({ status: "RECIBIDA", receivedByName: "Camila", receivedAt: "2026-12-09T14:10:00Z" }));
    anular.mockResolvedValue(
      ok(
        recepcion({
          status: "ANULADA",
          receivedByName: "Camila",
          receivedAt: "2026-12-09T14:10:00Z",
          voidedByName: "Andres",
          voidedAt: "2026-12-09T15:00:00Z",
          voidReason: "La cantidad del tomate quedo mal",
        }),
      ),
    );

    fireEvent.click(screen.getByRole("button", { name: "Anular" }));
    const confirmar = screen.getByRole("button", { name: "Anular recepción" }) as HTMLButtonElement;
    expect(confirmar.disabled).toBe(true);
    fireEvent.change(screen.getByLabelText("¿Por qué se anula?"), { target: { value: "   " } });
    expect(confirmar.disabled).toBe(true);
    expect(anular).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText("¿Por qué se anula?"), {
      target: { value: "La cantidad del tomate quedo mal" },
    });
    expect(confirmar.disabled).toBe(false);
    fireEvent.click(confirmar);

    await waitFor(() =>
      expect(anular).toHaveBeenCalledWith("b", "r1", "La cantidad del tomate quedo mal"),
    );
    expect(await screen.findByText(/La cantidad del tomate quedo mal/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Anular" })).toBeNull();
  });

  it("la lista de recientes muestra estado, proveedor, factura, fecha y lineas", async () => {
    recientes.mockResolvedValue(
      ok([recepcion({ invoiceUrl: null, status: "RECIBIDA", lines: [linea(), linea({ id: "l2", position: 2 })] })]),
    );
    render(<RecepcionDeProveedorDeSede businessId="b" sedes={SEDES} />);
    const fila = await screen.findByRole("button", { name: /Fruver La Cosecha/ });
    expect(within(fila).getByText("Recibida, falta el POS")).toBeTruthy();
    expect(within(fila).getByText(/Factura FE-1043 · .* · 2 líneas/)).toBeTruthy();
    expect(recientes).toHaveBeenCalledWith("b", "PAN");
  });

  it("REC-13: una recibida da la hoja para digitar la compra en el POS", async () => {
    // jsdom no trae createObjectURL: se pone para la prueba y se quita al final.
    const crear = vi.fn<(b: Blob) => string>(() => "blob:hoja");
    Object.assign(URL, { createObjectURL: crear, revokeObjectURL: vi.fn() });
    const clic = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    await abrir(recepcion({ status: "RECIBIDA", receivedByName: "Camila", receivedAt: "2026-12-09T14:10:00Z" }));

    fireEvent.click(screen.getByRole("button", { name: "Descargar para digitar en el POS" }));
    expect(clic).toHaveBeenCalled();
    const hoja = await (crear.mock.calls[0]![0] as Blob).text();
    expect(hoja).toContain("Tercero en el POS;T-77");
    expect(hoja).toContain("1020;Tomate chonto;12,5;KILO;3200;40000");
    Object.assign(URL, { createObjectURL: undefined, revokeObjectURL: undefined });
    clic.mockRestore();
  });

  it("REC-14: sin número o sin desprendible no se registra; con los dos queda registrada en el POS", async () => {
    const recibida = recepcion({ status: "RECIBIDA", receivedByName: "Camila", receivedAt: "2026-12-09T14:10:00Z" });
    await abrir(recibida);
    const registrar = screen.getByRole("button", { name: "Registrar en el POS" }) as HTMLButtonElement;
    expect(registrar.disabled).toBe(true);

    fireEvent.change(screen.getByLabelText("Número de la entrada en el POS"), { target: { value: "EC-5501" } });
    expect(registrar.disabled).toBe(true);
    fireEvent.change(screen.getByLabelText("Foto del desprendible"), {
      target: { files: [new File(["x"], "notas.txt", { type: "text/plain" })] },
    });
    expect(screen.getByText("Sube una foto (JPG, PNG) o un PDF del desprendible.")).toBeTruthy();
    expect(registrar.disabled).toBe(true);

    const foto = new File(["x"], "desprendible.jpg", { type: "image/jpeg" });
    fireEvent.change(screen.getByLabelText("Foto del desprendible"), { target: { files: [foto] } });
    registrarEnElPos.mockResolvedValue(
      ok({
        ...recibida,
        status: "REGISTRADA",
        posEntry: {
          posNumber: "EC-5501",
          slipUrl: "https://archivos.test/desprendible.jpg",
          slipMime: "image/jpeg",
          registeredByName: "Andres",
          registeredAt: "2026-12-09T16:00:00Z",
          supportUrl: "https://archivos.test/soporte.pdf",
        },
      }),
    );
    expect(registrar.disabled).toBe(false);
    fireEvent.click(registrar);

    await waitFor(() => expect(registrarEnElPos).toHaveBeenCalledWith("b", "r1", "EC-5501", foto));
    expect(await screen.findByText("Registrada en el POS: entrada EC-5501")).toBeTruthy();
    expect(screen.getByRole("link", { name: /Soporte en PDF/ }).getAttribute("href")).toBe(
      "https://archivos.test/soporte.pdf",
    );
    expect(screen.getByRole("link", { name: "Ver el desprendible" })).toBeTruthy();
    // Registrada no se anula en Mezzi ni se registra de nuevo.
    expect(screen.queryByRole("button", { name: "Anular" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Registrar en el POS" })).toBeNull();
  });

  it("REC-15: si el soporte no se armó al registrar, se pide y se abre", async () => {
    const abrirVentana = vi.spyOn(window, "open").mockImplementation(() => null);
    await abrir(
      recepcion({
        status: "REGISTRADA",
        receivedAt: "2026-12-09T14:10:00Z",
        posEntry: {
          posNumber: "EC-5501",
          slipUrl: null,
          slipMime: "image/jpeg",
          registeredByName: "Andres",
          registeredAt: "2026-12-09T16:00:00Z",
          supportUrl: null,
        },
      }),
    );
    soporte.mockResolvedValue(ok({ url: "https://archivos.test/soporte.pdf" }));
    fireEvent.click(screen.getByRole("button", { name: /Armar el soporte en PDF/ }));
    await waitFor(() => expect(soporte).toHaveBeenCalledWith("b", "r1"));
    await waitFor(() =>
      expect(abrirVentana).toHaveBeenCalledWith("https://archivos.test/soporte.pdf", "_blank", "noopener"),
    );
    abrirVentana.mockRestore();
  });
});
