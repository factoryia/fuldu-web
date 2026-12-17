import { afterEach, describe, expect, it, vi } from "vitest";

// La API habla con el backend con la sesion: aqui se sustituye entera.
const api = vi.hoisted(() => ({
  createCustomerType: vi.fn(),
  updateCustomerType: vi.fn(),
  customerTypeHistory: vi.fn(),
  listTypeSuggestions: vi.fn(),
  approveTypeSuggestion: vi.fn(),
  rejectTypeSuggestion: vi.fn(),
}));
const revalidar = vi.hoisted(() => vi.fn());
class BackendError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}
vi.mock("@/lib/api", () => ({ ...api, BackendError }));
vi.mock("next/cache", () => ({ revalidatePath: revalidar }));

const {
  actualizarTipoAction,
  aprobarSugerenciaAction,
  crearTipoAction,
  historialDeTipoAction,
  listarSugerenciasAction,
  rechazarSugerenciaAction,
} = await import("./clientes");

afterEach(() => {
  Object.values(api).forEach((f) => f.mockReset());
  revalidar.mockReset();
});

describe("acciones de tipos de cliente (V275)", () => {
  it("crear manda el criterio limpio y el modo", async () => {
    api.createCustomerType.mockResolvedValue({ id: "t-1" });

    const r = await crearTipoAction("b-1", "Mayorista", { criterio: "  Autorizado.  ", modo: "SUGGEST" });

    expect(r.ok).toBe(true);
    expect(api.createCustomerType).toHaveBeenCalledWith("b-1", "Mayorista", { criteria: "Autorizado.", mode: "SUGGEST" });
  });

  it("crear como antes: sin criterio ni modo", async () => {
    api.createCustomerType.mockResolvedValue({ id: "t-1" });

    await crearTipoAction("b-1", "Detal");

    expect(api.createCustomerType).toHaveBeenCalledWith("b-1", "Detal", { criteria: null, mode: undefined });
  });

  it("un criterio de mas de 500 caracteres no llega al servidor", async () => {
    const r = await crearTipoAction("b-1", "Mayorista", { criterio: "x".repeat(501) });
    const s = await actualizarTipoAction("b-1", "t-1", { nombre: "Mayorista", criterio: "x".repeat(501), modo: "OFF" });

    expect(r.ok).toBe(false);
    expect(s.ok).toBe(false);
    expect(api.createCustomerType).not.toHaveBeenCalled();
    expect(api.updateCustomerType).not.toHaveBeenCalled();
  });

  it("actualizar con el criterio en blanco lo quita (manda vacio, no null)", async () => {
    api.updateCustomerType.mockResolvedValue({ id: "t-1" });

    await actualizarTipoAction("b-1", "t-1", { nombre: "Mayorista", criterio: "   ", modo: "OFF" });

    expect(api.updateCustomerType).toHaveBeenCalledWith("b-1", "t-1", { name: "Mayorista", criteria: "", mode: "OFF" });
  });

  it("el rechazo del servidor vuelve con su mensaje", async () => {
    api.updateCustomerType.mockRejectedValue(
      new BackendError(400, "bad_request", "La clasificacion automatica todavia no esta disponible."),
    );

    const r = await actualizarTipoAction("b-1", "t-1", { nombre: "Mayorista", criterio: "", modo: "OFF" });

    expect(r).toEqual({ ok: false, mensaje: "La clasificacion automatica todavia no esta disponible." });
  });

  it("leer el historial no revalida nada", async () => {
    api.customerTypeHistory.mockResolvedValue([]);

    const r = await historialDeTipoAction("b-1", "c-1");

    expect(r).toEqual({ ok: true, valor: [] });
    expect(api.customerTypeHistory).toHaveBeenCalledWith("b-1", "c-1");
    expect(revalidar).not.toHaveBeenCalled();
  });
});

describe("acciones de sugerencias de tipo (V285)", () => {
  it("listar pide las pendientes por defecto y no revalida", async () => {
    api.listTypeSuggestions.mockResolvedValue({ items: [], total: 0, page: 1, size: 25, pending: 0 });

    await listarSugerenciasAction("b-1");

    expect(api.listTypeSuggestions).toHaveBeenCalledWith("b-1", { status: "PROPOSED", type: undefined, page: undefined, size: 25 });
    expect(revalidar).not.toHaveBeenCalled();
  });

  it("aprobar manda la confirmacion y el nombre limpio, sin quien (sale de la sesion), y revalida", async () => {
    api.approveTypeSuggestion.mockResolvedValue({ customerId: "c-1", customerCreated: true });

    const r = await aprobarSugerenciaAction("b-1", "s-1", { verificacionConfirmada: true, nombreDelCliente: "  Laura  " });

    expect(r.ok).toBe(true);
    expect(api.approveTypeSuggestion).toHaveBeenCalledWith("b-1", "s-1", { verificationConfirmed: true, customerName: "Laura" });
    expect(revalidar).toHaveBeenCalledWith("/admin/clientes");
  });

  it("rechazar con nota vacia la manda como null; un error del servidor vuelve con su motivo", async () => {
    api.rejectTypeSuggestion.mockResolvedValue(undefined);
    await rechazarSugerenciaAction("b-1", "s-1", "   ");
    expect(api.rejectTypeSuggestion).toHaveBeenCalledWith("b-1", "s-1", null);

    api.approveTypeSuggestion.mockRejectedValue(new BackendError(409, "conflict", "Esa sugerencia ya se decidio."));
    expect(await aprobarSugerenciaAction("b-1", "s-1", { verificacionConfirmada: false })).toEqual({
      ok: false,
      mensaje: "Esa sugerencia ya se decidio.",
    });
  });
});
