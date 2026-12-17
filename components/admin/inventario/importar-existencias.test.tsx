import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { EstructuraDelExcel, PlanDeImportacion } from "@/types";

const inspeccionar = vi.fn();
const revisar = vi.fn();
const aplicar = vi.fn();
vi.mock("@/lib/actions/importacion-de-existencias", () => ({
  inspeccionarExcelAction: (...a: unknown[]) => inspeccionar(...a),
  revisarImportacionAction: (...a: unknown[]) => revisar(...a),
  aplicarImportacionAction: (...a: unknown[]) => aplicar(...a),
}));
const cargar = vi.fn();
vi.mock("@/lib/actions/productos", () => ({ cargarProductosAction: (...a: unknown[]) => cargar(...a) }));

const { ImportarExistencias } = await import("./importar-existencias");

const NEGOCIO = "b0000000-0000-0000-0000-000000000001";

/** Lo que devuelve el backend del informe real: codigo, barras, nombre y sedes. */
const ESTRUCTURA: EstructuraDelExcel = {
  huellaDelArchivo: "h1",
  archivo: "products_stock_2026-10-29 14_06_28.xlsx",
  hoja: "Informe",
  filas: 3207,
  columnas: [
    { indice: 0, titulo: "#", clave: "#", muestra: ["1", "2"], papelSugerido: "IGNORE", ubicacionSugerida: null },
    { indice: 1, titulo: "Codigo", clave: "CODIGO", muestra: ["A1", "51"], papelSugerido: "CODE", ubicacionSugerida: null },
    { indice: 2, titulo: "Codigo Barras", clave: "CODIGO BARRAS", muestra: ["0000"], papelSugerido: "BARCODE", ubicacionSugerida: null },
    { indice: 3, titulo: "Nombre", clave: "NOMBRE", muestra: ["CREMA"], papelSugerido: "NAME", ubicacionSugerida: null },
    { indice: 4, titulo: "Centro Comercial VIVA", clave: "CENTRO COMERCIAL VIVA", muestra: ["5"], papelSugerido: "LOCATION", ubicacionSugerida: "u-viva" },
    { indice: 5, titulo: "Bodega Master", clave: "BODEGA MASTER", muestra: ["10"], papelSugerido: "IGNORE", ubicacionSugerida: null },
  ],
  fotoSugerida: "2026-10-29T19:06:28Z",
  conUbicaciones: true,
  ubicaciones: [
    { id: "u-viva", businessId: NEGOCIO, nombre: "Centro Comercial VIVA", tipo: "STORE", sedeId: null, activa: true, principal: false, vendeEnLinea: true, prioridad: 100, unidades: 0, productos: 0 },
  ],
};

const PLAN: PlanDeImportacion = {
  huellaDelArchivo: "h1",
  huella: "plan-1",
  hoja: "Informe",
  foto: "2026-10-29T19:06:28Z",
  fotoVieja: true,
  conUbicaciones: true,
  avisos: ["La foto es del 29 oct 2026 2:06 p. m. (hace 20 dias)."],
  resumen: {
    filas: 3, listas: 1, sinCambios: 0, omitidas: 0, rechazadas: 2, productos: 1,
    celdasQueCambian: 2, celdasIguales: 0, celdasSinDato: 0, celdasRechazadas: 0, celdasRecientes: 0,
  },
  filas: [
    {
      numero: 2, codigo: "A1", barras: null, nombre: "CREMA A", productId: "p-a1", sku: "A1", producto: "Crema A", via: "SKU",
      estado: "LISTA", motivo: null, mensaje: null, avisos: [], candidatos: [],
      celdas: [{ columna: 4, titulo: "Centro Comercial VIVA", ubicacionId: "u-viva", ubicacion: "Centro Comercial VIVA", actual: 0, archivo: 5, diferencia: 5, estado: "CAMBIA", mensaje: null }],
    },
    {
      numero: 4, codigo: "51", barras: null, nombre: "ANI-K KIT DE CEJAS", productId: null, sku: null, producto: null, via: null,
      estado: "RECHAZADA", motivo: "CODIGO_REPETIDO", mensaje: "El codigo 51 esta en varias filas", avisos: [], celdas: [],
      candidatos: [{ productId: "p-kit", sku: "kit-cejas", titulo: "Kit de cejas", via: "SKU" }],
    },
    {
      numero: 3, codigo: null, barras: "0000", nombre: "SIN CODIGO", productId: null, sku: null, producto: null, via: null,
      estado: "RECHAZADA", motivo: "SIN_CODIGO", mensaje: "La fila no trae codigo", avisos: [], celdas: [], candidatos: [],
    },
  ],
  ubicacionesNuevas: ["Bodega Master"],
};

function archivo() {
  return new File(["x"], "products_stock_2026-10-29 14_06_28.xlsx", {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
}

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  inspeccionar.mockReset().mockResolvedValue({ ok: true, valor: ESTRUCTURA });
  revisar.mockReset().mockResolvedValue({ ok: true, valor: PLAN });
  aplicar.mockReset();
  cargar.mockReset();
});
afterEach(cleanup);

async function hastaColumnas() {
  render(<ImportarExistencias businessId={NEGOCIO} onClose={() => {}} onImportada={() => {}} />);
  fireEvent.change(screen.getByLabelText("Excel de existencias"), { target: { files: [archivo()] } });
  await screen.findByText(/Di que es cada columna/);
}

function mapeoEnviado(llamada: unknown[]) {
  const f = llamada[1] as FormData;
  return JSON.parse(String(f.get("mapping")));
}

describe("Importar existencias desde Excel", () => {
  it("propone lo de cada columna y la fecha del nombre del archivo, en hora de Colombia", async () => {
    await hastaColumnas();
    expect((screen.getByLabelText("Que es Codigo") as HTMLSelectElement).value).toBe("CODE");
    expect((screen.getByLabelText("Que es Nombre") as HTMLSelectElement).value).toBe("NAME");
    expect((screen.getByLabelText("Ubicacion de Centro Comercial VIVA") as HTMLSelectElement).value).toBe("u-viva");
    expect((screen.getByLabelText("Que es Bodega Master") as HTMLSelectElement).value).toBe("IGNORE");
    expect((screen.getByLabelText("Fecha y hora de la foto") as HTMLInputElement).value).toBe("2026-10-29T14:06");
  });

  it("una columna a una ubicacion nueva; revisar manda el mapeo, la foto con su zona y sin pisar lo reciente", async () => {
    await hastaColumnas();
    fireEvent.change(screen.getByLabelText("Que es Bodega Master"), { target: { value: "LOCATION" } });
    fireEvent.change(screen.getByLabelText("Ubicacion de Bodega Master"), { target: { value: "__nueva" } });
    fireEvent.change(screen.getByLabelText("Tipo de la ubicacion nueva para Bodega Master"), { target: { value: "WAREHOUSE" } });
    fireEvent.click(screen.getByRole("button", { name: "Revisar" }));

    await screen.findByText(/Existencias que cambian/);
    expect(mapeoEnviado(revisar.mock.calls[0])).toEqual({
      codeColumn: 1,
      barcodeColumn: 2,
      nameColumn: 3,
      destinations: [
        { column: 4, locationId: "u-viva" },
        { column: 5, newLocation: "Bodega Master", newLocationKind: "WAREHOUSE" },
      ],
      snapshotAt: "2026-10-29T14:06:00-05:00",
      includeRecent: false,
      assignments: [],
      onlyPublished: false,
    });
    expect(screen.getByText(/La foto es del 29 oct/)).toBeTruthy();
    expect(screen.getByText(/Se crearan: Bodega Master/)).toBeTruthy();
  });

  it("el boton \"Tomar en cuenta los publicados\" se prende y viaja en el mapeo", async () => {
    await hastaColumnas();
    const boton = screen.getByRole("button", { name: "Tomar en cuenta los publicados" });
    expect(boton.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(boton);
    expect(boton.getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByText(/los productos ocultos no se usan/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Revisar" }));

    await screen.findByText(/Existencias que cambian/);
    expect(mapeoEnviado(revisar.mock.calls[0]).onlyPublished).toBe(true);
  });

  it("sin codigo o sin columnas de cantidad no se puede revisar", async () => {
    await hastaColumnas();
    fireEvent.change(screen.getByLabelText("Que es Codigo"), { target: { value: "IGNORE" } });
    expect((screen.getByRole("button", { name: "Revisar" }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(screen.getByLabelText("Que es Codigo"), { target: { value: "CODE" } });
    fireEvent.change(screen.getByLabelText("Que es Centro Comercial VIVA"), { target: { value: "IGNORE" } });
    expect((screen.getByRole("button", { name: "Revisar" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("una fila dudosa se asigna a mano a un candidato y se vuelve a revisar con esa decision", async () => {
    await hastaColumnas();
    fireEvent.click(screen.getByRole("button", { name: "Revisar" }));
    const fila = (await screen.findByText("ANI-K KIT DE CEJAS")).closest("tr")!;
    fireEvent.click(within(fila).getByRole("button", { name: "Elegir producto" }));
    fireEvent.click(within(fila).getByRole("button", { name: /Kit de cejas/ }));
    await waitFor(() => expect(revisar).toHaveBeenCalledTimes(2));
    expect(mapeoEnviado(revisar.mock.calls[1]).assignments).toEqual([{ row: 4, productId: "p-kit" }]);

    const sinCodigo = screen.getByText("SIN CODIGO").closest("tr")!;
    fireEvent.click(within(sinCodigo).getByRole("button", { name: "No importar" }));
    await waitFor(() => expect(revisar).toHaveBeenCalledTimes(3));
    expect(mapeoEnviado(revisar.mock.calls[2]).assignments).toEqual([
      { row: 3, productId: null },
      { row: 4, productId: "p-kit" },
    ]);
  });

  it("importar manda la huella revisada y una llave; si algo cambio, se ofrece revisar otra vez", async () => {
    aplicar.mockResolvedValueOnce({ ok: false, code: "PLAN_DISTINTO", message: "Algo cambio desde la revision" });
    await hastaColumnas();
    fireEvent.click(screen.getByRole("button", { name: "Revisar" }));
    fireEvent.click(await screen.findByRole("button", { name: "Importar 2 cambios en 1 productos" }));
    expect(await screen.findByText(/Algo cambio desde la revision/)).toBeTruthy();
    const f = aplicar.mock.calls[0][1] as FormData;
    expect(f.get("plan")).toBe("plan-1");
    expect(String(f.get("llave"))).toMatch(/.{8,}/);

    fireEvent.click(screen.getByRole("button", { name: "Revisar otra vez" }));
    await waitFor(() => expect(revisar).toHaveBeenCalledTimes(2));
  });

  it("al importar dice que paso y avisa a la pantalla", async () => {
    aplicar.mockResolvedValue({
      ok: true,
      valor: {
        id: "i1", archivo: "x.xlsx", hoja: "Informe", foto: "2026-10-29T19:06:28Z", modo: "LOCATIONS", estado: "APPLIED",
        filas: 3, productos: 1, celdasQueCambian: 2, celdasIguales: 0, celdasOmitidas: 0, celdasRechazadas: 0,
        aplicadaPor: null, aplicadaPorNombre: null, aplicada: "2026-11-18T15:00:00Z", revertidaPor: null, revertida: null,
        repetida: false,
      },
    });
    const onImportada = vi.fn();
    render(<ImportarExistencias businessId={NEGOCIO} onClose={() => {}} onImportada={onImportada} />);
    fireEvent.change(screen.getByLabelText("Excel de existencias"), { target: { files: [archivo()] } });
    await screen.findByText(/Di que es cada columna/);
    fireEvent.click(screen.getByRole("button", { name: "Revisar" }));
    fireEvent.click(await screen.findByRole("button", { name: /Importar 2 cambios/ }));
    expect(await screen.findByText("Existencias importadas")).toBeTruthy();
    expect(onImportada).toHaveBeenCalled();
  });
});
