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
