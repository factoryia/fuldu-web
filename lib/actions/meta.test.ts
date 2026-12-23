import { afterEach, describe, expect, it, vi } from "vitest";

const conectar = vi.fn();
const soltar = vi.fn();
class BackendError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}
vi.mock("@/lib/api", () => ({
  connectMetaChannel: (...a: unknown[]) => conectar(...a),
  connectMetaNumber: vi.fn(),
  getWhatsAppNumbers: vi.fn(),
  soltarCuentaDeWhatsapp: (...a: unknown[]) => soltar(...a),
  BackendError,
}));
let origen: string | null = "https://www.fuldu.com";
vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ headers: async () => new Headers(origen ? { origin: origen } : {}) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const { connectMetaAction, soltarCuentaDeWhatsappAction } = await import("./meta");

afterEach(() => {
  conectar.mockReset();
  soltar.mockReset();
});

const datos = { code: "c", wabaId: "1995430074461218", phoneNumberId: null, coexistence: true };

describe("Cambiar de cuenta de WhatsApp Business (Urbrands, 6 nov 2026)", () => {
  it("si el numero es de otra cuenta, dice el motivo y avisa que se puede soltar la vieja", async () => {
    conectar.mockRejectedValue(new BackendError(409, "meta_waba_mismatch", "Este negocio ya tiene conectada la cuenta..."));
    const r = await connectMetaAction("b1", datos);
    expect(r).toEqual({ error: "Este negocio ya tiene conectada la cuenta...", otraCuenta: true });
  });

  it("otro rechazo de Meta no ofrece soltar nada", async () => {
    conectar.mockRejectedValue(new BackendError(409, "meta_waba_in_use", "La cuenta es de otro negocio"));
    const r = await connectMetaAction("b1", datos);
    expect(r.otraCuenta).toBeUndefined();
  });

  it("soltar la cuenta devuelve ok, o el mensaje del servidor si aun hay numeros conectados", async () => {
    soltar.mockResolvedValueOnce(undefined);
    expect(await soltarCuentaDeWhatsappAction("b1")).toEqual({ ok: true });

    soltar.mockRejectedValueOnce(new BackendError(409, "meta_account_in_use", "Desconectalos primero"));
    expect(await soltarCuentaDeWhatsappAction("b1")).toEqual({ ok: false, error: "Desconectalos primero" });
  });
});

describe("Conectar desde fuldu o desde Mezzi (Equivida, 22 dic 2026)", () => {
  it("manda la direccion con la que se abrio la ventana de Meta", async () => {
    conectar.mockResolvedValue({ displayNumber: "+57 300" });
    await connectMetaAction("b1", datos);
    expect(conectar).toHaveBeenCalledWith("b1", {
      ...datos,
      redirectUri: "https://www.fuldu.com/meta/callback",
    });
  });

  it("sin Origin no inventa una: decide el servidor", async () => {
    origen = null;
    conectar.mockResolvedValue({ displayNumber: null });
    await connectMetaAction("b1", datos);
    expect(conectar.mock.calls[0][1].redirectUri).toBeUndefined();
  });

  it("dice el motivo del servidor y no siempre que el codigo caduco", async () => {
    conectar.mockRejectedValue(new BackendError(502, "provider_error", "Reintentar no lo arregla"));
    expect(await connectMetaAction("b1", datos)).toEqual({ error: "Reintentar no lo arregla" });
  });
});
