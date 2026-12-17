import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { PedidoDeAbastecimiento, ResumenDelPedido, TrasladoDelPedido } from "@/types";

const ver = vi.fn();
const despachar = vi.fn();
const consolidado = vi.fn();
const bodega = vi.fn();
const verTraslado = vi.fn();
const registrarNumero = vi.fn();
const subirDocumento = vi.fn();
const enviarTraslado = vi.fn();
vi.mock("@/lib/acciones-de-abastecimiento", () => ({
  ACCIONES_DE_CONTROL: {
    verPedido: (...a: unknown[]) => ver(...a),
    decidirPedido: vi.fn(),
    despacharPedido: (...a: unknown[]) => despachar(...a),
    consolidado: (...a: unknown[]) => consolidado(...a),
    stockDeBodega: (...a: unknown[]) => bodega(...a),
  },
  ACCIONES_DE_TRASLADO: {
    verTraslado: (...a: unknown[]) => verTraslado(...a),
    registrarNumero: (...a: unknown[]) => registrarNumero(...a),
    subirDocumento: (...a: unknown[]) => subirDocumento(...a),
    enviarTraslado: (...a: unknown[]) => enviarTraslado(...a),
  },
}));
vi.mock("@/lib/toast", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

const { AlistamientoDeBodega } = await import("./alistamiento-de-bodega");

const resumen = (id: string, sedeName: string, over: Partial<ResumenDelPedido> = {}): ResumenDelPedido => ({
  id,
  sede: id,
  sedeName,
  orderDate: "2026-11-15",
  status: "APROBADO",
  dataUntil: null,
  createdByName: "Camila",
  createdAt: "2026-11-13T15:00:00Z",
  decidedByName: "Compras",
  decidedAt: "2026-11-16T13:40:00Z",
  decisionNote: null,
  lines: 2,
  exceedingLines: 0,
  ...over,
});

const linea = (productRef: string, productName: string, approved: number) =>
  ({ productRef, productName, unit: "Porción", requested: approved, approved, dispatched: null }) as PedidoDeAbastecimiento["lines"][number];

const florida = resumen("pf", "Florida");
const unicentro = resumen("pu", "Unicentro");
const detalles: Record<string, PedidoDeAbastecimiento> = {
  pf: { ...florida, note: null, dispatchedByName: null, dispatchedAt: null, dispatchNote: null,
    lines: [linea("10", "Solomito", 30), linea("11", "Punta de anca", 68), linea("20", "Hipoclorito", 2)] },
  pu: { ...unicentro, note: null, dispatchedByName: null, dispatchedAt: null, dispatchNote: null,
    lines: [linea("10", "Solomito", 50), linea("11", "Punta de anca", 54)] },
};
/** Con lo que sale ya registrado: el pedido queda alistado y espera sus documentos. */
function detallesDespachados() {
  ver.mockImplementation(async (_n: string, id: string) => ({
    ok: true,
    datos: { ...detalles[id]!, status: "ALISTADO", dispatchedAt: "2026-11-17T14:00:00Z", lines: detalles[id]!.lines.map((l) => ({ ...l, dispatched: l.approved })) },
  }));
}
const insumo = (productRef: string, over: object) => ({
  productRef, productName: productRef, unit: "Porción", total: 0, porSede: [], sedesConExceso: 0, ...over,
});

/** El traslado de un pedido como lo responde el servidor, segun lo que ya tiene. */
const traslado = (orderId: string, over: Partial<TrasladoDelPedido> = {}): TrasladoDelPedido => ({
  orderId,
  name: orderId === "pf" ? "BOD-FLORIDA" : "BOD-UNICENTRO",
  status: "POR_CREAR",
  posNumber: null,
  numberedByName: null,
  numberedAt: null,
  slipUrl: null,
  slipByName: null,
  slipAt: null,
  qualityUrl: null,
  qualityByName: null,
  qualityAt: null,
  sentByName: null,
  sentAt: null,
  missing: ["registrar el despacho", "el número del traslado en el POS", "la tirilla firmada por el conductor", "la planilla de calidad"],
  ...over,
});

beforeEach(() => {
  localStorage.clear();
  verTraslado.mockImplementation(async (_n: string, id: string) => ({ ok: true, datos: traslado(id) }));
  ver.mockImplementation(async (_n: string, id: string) => ({ ok: true, datos: detalles[id] }));
  consolidado.mockResolvedValue({
    ok: true,
    datos: {
      orderDate: "2026-11-15",
      sedes: [],
      insumos: [
        insumo("11", { seccion: "Carnes", unidadBodega: "Bolsa", factor: 10 }),
        insumo("10", { seccion: "Carnes" }),
        insumo("20", { seccion: "Químicos" }),
      ],
    },
  });
  bodega.mockResolvedValue({ "10": 64, "11": 300, "20": 9 });
  despachar.mockImplementation(async (_n: string, id: string) => ({
    ok: true, datos: { ...detalles[id]!, status: "ALISTADO", dispatchedAt: "2026-11-17T14:00:00Z" },
  }));
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const abrir = async (puedeDespachar = true, pedidos = [florida, unicentro]) => {
  render(<AlistamientoDeBodega businessId="b" pedidos={pedidos} puedeDespachar={puedeDespachar} />);
  await screen.findByText("Punta de anca");
};

describe("Bodega · alistar y registrar el despacho (mockup 4, 12 nov 2026)", () => {
  it("UXA-14: lo aprobado por insumo y por sede, en la presentación de bodega y por sección", async () => {
    await abrir();
    const punta = screen.getByText("Punta de anca").closest("tr")!;
    expect(within(punta).getByText("bolsa de 10 porción")).toBeTruthy();
    expect(within(punta).getAllByRole("cell").slice(1, 4).map((c) => c.textContent)).toEqual(["7", "6", "13"]);
    // Otra seccion, otra lista.
    expect(screen.queryByText("Hipoclorito")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Químicos" }));
    const cloro = screen.getByText("Hipoclorito").closest("tr")!;
    expect(within(cloro).getAllByRole("cell").slice(1, 4).map((c) => c.textContent)).toEqual(["2", "—", "2"]);
  });

  it("UXA-15: «Listo» lleva el avance y se guarda solo en este equipo", async () => {
    await abrir();
    expect(screen.getByText("Alistados 0 de 3 insumos")).toBeTruthy();
    fireEvent.click(screen.getByRole("checkbox", { name: "Punta de anca listo" }));
    expect(screen.getByText("Alistados 1 de 3 insumos")).toBeTruthy();
    expect(screen.getByText("Faltan 2")).toBeTruthy();
    expect(JSON.parse(localStorage.getItem("mezzi:bodega:listo:b:2026-11-15")!)).toEqual(["11"]);
    cleanup();
    await abrir();
    expect(screen.getByText("Alistados 1 de 3 insumos")).toBeTruthy();
  });

  it("UXA-16: si la bodega no alcanza, se escribe lo que sale, y el despacho viaja por sede en la unidad del POS", async () => {
    await abrir();
    expect(screen.getByText("Pedidos 80 · hay 64. Escribe lo que sale.")).toBeTruthy();
    const deFlorida = screen.getByLabelText("Sale de Solomito para Florida") as HTMLInputElement;
    expect(deFlorida.value).toBe("24"); // arranca en el reparto
    fireEvent.change(deFlorida, { target: { value: "20 porciones" } });
    expect(deFlorida.value).toBe("20");
    fireEvent.click(screen.getByRole("button", { name: "Registrar despacho" }));
    expect(despachar).not.toHaveBeenCalled(); // primero confirma
    expect(screen.getByText(/no se puede cambiar después/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Sí, registrar" }));
    await waitFor(() => expect(despachar).toHaveBeenCalledTimes(2));
    expect(despachar).toHaveBeenCalledWith("b", "pf", [
      { productRef: "10", dispatched: 20 },
      { productRef: "11", dispatched: 70 },
      { productRef: "20", dispatched: 2 },
    ]);
    expect(despachar).toHaveBeenCalledWith("b", "pu", [
      { productRef: "10", dispatched: 40 },
      { productRef: "11", dispatched: 60 },
    ]);
    expect(await screen.findByText(/Despacho registrado\. Lo que se ve/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Registrar despacho" })).toBeNull();
  });

  it("UXA-16: si una sede falla, las demás quedan registradas y esa dice por qué", async () => {
    despachar.mockImplementation(async (_n: string, id: string) =>
      id === "pu"
        ? { ok: false, message: "El pedido ya no está aprobado." }
        : { ok: true, datos: { ...detalles[id]!, status: "ALISTADO", dispatchedAt: "2026-11-17T14:00:00Z" } },
    );
    await abrir();
    fireEvent.click(screen.getByRole("button", { name: "Registrar despacho" }));
    fireEvent.click(screen.getByRole("button", { name: "Sí, registrar" }));
    expect(await screen.findByText("Unicentro no se registró: El pedido ya no está aprobado.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Registrar despacho" })).toBeTruthy();
  });

  it("TRA-02: cada sede tiene su traslado; se guarda el número que dio el POS y sin despacho no hay documentos", async () => {
    registrarNumero.mockImplementation(async (_n: string, id: string, numero: string) => ({
      ok: true, datos: traslado(id, { status: "GUARDADO", posNumber: numero }),
    }));
    await abrir();
    const deFlorida = within(await screen.findByRole("region", { name: "Traslado de Florida" }));
    expect(deFlorida.getByText("Por crear en el POS")).toBeTruthy();
    expect(deFlorida.getByText("BOD-FLORIDA")).toBeTruthy();
    expect(deFlorida.queryByRole("button", { name: "Subir foto de la tirilla" })).toBeNull();
    expect((deFlorida.getByRole("button", { name: "Enviar traslado" }) as HTMLButtonElement).disabled).toBe(true);

    fireEvent.change(deFlorida.getByLabelText("1 · Número del traslado en el POS"), { target: { value: "24 639 und" } });
    fireEvent.click(deFlorida.getByRole("button", { name: "Guardar" }));
    await waitFor(() => expect(registrarNumero).toHaveBeenCalledWith("b", "pf", "24639"));
    expect(await deFlorida.findByText("Guardado en el POS")).toBeTruthy();
    expect(deFlorida.getByText("BOD-FLORIDA · POS 24639")).toBeTruthy();
  });

  it("TRA-03 y TRA-04: con el despacho registrado se suben los documentos y solo completo se envía", async () => {
    detallesDespachados();
    const alistado = (id: string, over: Partial<TrasladoDelPedido> = {}) =>
      traslado(id, { status: "ALISTADO", posNumber: "24639", missing: ["la tirilla firmada por el conductor", "la planilla de calidad"], ...over });
    verTraslado.mockImplementation(async (_n: string, id: string) => ({ ok: true, datos: alistado(id) }));
    subirDocumento.mockImplementation(async (_n: string, id: string, tipo: string) => ({
      ok: true,
      datos: tipo === "tirilla"
        ? alistado(id, { slipUrl: "https://ejemplo/tirilla.jpg", missing: ["la planilla de calidad"] })
        : alistado(id, { slipUrl: "https://ejemplo/tirilla.jpg", qualityUrl: "https://ejemplo/planilla.jpg", missing: [] }),
    }));
    enviarTraslado.mockImplementation(async (_n: string, id: string) => ({
      ok: true, datos: alistado(id, { status: "ENVIADO", sentAt: "2026-11-17T15:00:00Z", sentByName: "Bodega", missing: [] }),
    }));
    await abrir(true, [resumen("pf", "Florida", { status: "ALISTADO", dispatchedAt: "2026-11-17T14:00:00Z" })]);
    // Alistado no es enviado: ya no se registra de nuevo, pero el traslado sigue abierto.
    expect(screen.queryByRole("button", { name: "Registrar despacho" })).toBeNull();
    const deFlorida = within(await screen.findByRole("region", { name: "Traslado de Florida" }));
    expect(deFlorida.getByRole("link", { name: "Imprimir tirilla" }).getAttribute("href")).toBe("/bodega/tirilla/pf");
    expect(deFlorida.getByText("Falta la tirilla firmada por el conductor y la planilla de calidad.")).toBeTruthy();

    const foto = new File(["x"], "tirilla.jpg", { type: "image/jpeg" });
    fireEvent.change(deFlorida.getByLabelText("Archivo de la tirilla firmada de Florida"), { target: { files: [foto] } });
    await waitFor(() => expect(subirDocumento).toHaveBeenCalledWith("b", "pf", "tirilla", foto));
    expect(await deFlorida.findByText("Falta la planilla de calidad.")).toBeTruthy();
    expect((deFlorida.getByRole("button", { name: "Enviar traslado" }) as HTMLButtonElement).disabled).toBe(true);

    fireEvent.change(deFlorida.getByLabelText("Archivo de la planilla de calidad de Florida"), { target: { files: [foto] } });
    expect(await deFlorida.findByText("Todo completo. Envíalo en el POS y márcalo aquí.")).toBeTruthy();
    fireEvent.click(deFlorida.getByRole("button", { name: "Enviar traslado" }));
    expect(enviarTraslado).not.toHaveBeenCalled();
    fireEvent.click(deFlorida.getByRole("button", { name: "Sí, enviar" }));
    expect(await deFlorida.findByText("Enviado")).toBeTruthy();
    expect(enviarTraslado).toHaveBeenCalledWith("b", "pf");
    expect(deFlorida.queryByRole("button", { name: "Enviar traslado" })).toBeNull();
    expect(deFlorida.queryByRole("button", { name: "Cambiar la foto" })).toBeNull();
  });

  it("sin permiso de despachar se ve el alistamiento pero no se registra", async () => {
    await abrir(false);
    expect((screen.getByRole("button", { name: "Registrar despacho" }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.queryByLabelText("Sale de Solomito para Florida")).toBeNull();
  });

  it("sin pedidos aprobados dice qué falta", () => {
    render(<AlistamientoDeBodega businessId="b" pedidos={[resumen("x", "Florida", { status: "ENVIADO" })]} puedeDespachar />);
    expect(screen.getByText(/Todavía no hay pedidos aprobados/)).toBeTruthy();
  });
});
