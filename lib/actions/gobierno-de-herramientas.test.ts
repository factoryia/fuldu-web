import { afterEach, describe, expect, it, vi } from "vitest";

/**
 * Reconocer diferencias de la sombra desde una accion de servidor (fase 6).
 *
 * La accion se puede llamar sin pasar por la pantalla, asi que no se fia del
 * dialogo: aceptar como esperada exige el motivo aqui tambien, y el 409 del
 * backend (una tecnica, otro negocio, una causa que cambio) llega a la pantalla
 * como conflicto para que recargue.
 */
const reconocerApi = vi.fn();
const revalidar = vi.fn();

vi.mock("next/cache", () => ({ revalidatePath: (...a: unknown[]) => revalidar(...a) }));
vi.mock("@/lib/api", () => {
  class BackendError extends Error {
    constructor(
      readonly status: number,
      readonly code: string,
      message: string,
    ) {
      super(message);
    }
  }
  return { BackendError, acknowledgeShadowDifferences: (...a: unknown[]) => reconocerApi(...a) };
});

const { reconocerDiferenciasAction } = await import("./gobierno-de-herramientas");
const { BackendError } = await import("@/lib/api");

afterEach(() => {
  reconocerApi.mockReset();
  revalidar.mockReset();
});

const NEGOCIO = "6f1c2a52-1f0e-4f43-9d55-2b1d3c4e5f60";
const ITEMS = [{ agentId: "11111111-1f0e-4f43-9d55-2b1d3c4e5f60", tool: "agendar_cita", kind: "FALTARIA_EN_GOBERNADO" as const }];

describe("reconocer diferencias de la sombra", () => {
  it("aceptar como esperada sin motivo, o con uno corto o largo, no sale", async () => {
    for (const nota of [undefined, null, "", "   corto   ", "x".repeat(501)]) {
      const r = await reconocerDiferenciasAction(NEGOCIO, "ESPERADA", ITEMS, nota);
      expect(r).toEqual({ ok: false, mensaje: "Escribe el motivo de la decision (entre 10 y 500 caracteres)." });
    }
    expect(reconocerApi).not.toHaveBeenCalled();
  });

  it("con motivo, lo manda limpio de espacios", async () => {
    reconocerApi.mockResolvedValue({ changed: 1 });
    const r = await reconocerDiferenciasAction(NEGOCIO, "ESPERADA", ITEMS, "  Ana ya no agenda citas  ");
    expect(r).toEqual({ ok: true, valor: { changed: 1 } });
    expect(reconocerApi).toHaveBeenCalledWith(NEGOCIO, "ESPERADA", ITEMS, "Ana ya no agenda citas");
    expect(revalidar).toHaveBeenCalledWith(`/negocios/${NEGOCIO}`);
  });

  it("corregir o volver a pendiente no pide motivo", async () => {
    reconocerApi.mockResolvedValue({ changed: 1 });
    await reconocerDiferenciasAction(NEGOCIO, "CORREGIDA", ITEMS);
    await reconocerDiferenciasAction(NEGOCIO, "PENDIENTE", ITEMS, "  ");
    expect(reconocerApi).toHaveBeenNthCalledWith(1, NEGOCIO, "CORREGIDA", ITEMS, null);
    expect(reconocerApi).toHaveBeenNthCalledWith(2, NEGOCIO, "PENDIENTE", ITEMS, null);
  });

  it("el rechazo del backend llega como conflicto para recargar", async () => {
    reconocerApi.mockRejectedValue(new BackendError(409, "agent_tools_acknowledgement_not_allowed",
      "Una diferencia tecnica se corrige: no se acepta como esperada."));
    const r = await reconocerDiferenciasAction(NEGOCIO, "ESPERADA", ITEMS, "Es una decision del negocio");
    expect(r).toEqual({ ok: false, conflicto: true, mensaje: "Una diferencia tecnica se corrige: no se acepta como esperada." });
    expect(revalidar).not.toHaveBeenCalled();
  });

  it("no se fia de los argumentos", async () => {
    expect((await reconocerDiferenciasAction("../x", "CORREGIDA", ITEMS)).ok).toBe(false);
    expect((await reconocerDiferenciasAction(NEGOCIO, "BORRADA" as never, ITEMS)).ok).toBe(false);
    expect((await reconocerDiferenciasAction(NEGOCIO, "CORREGIDA", [])).ok).toBe(false);
    expect((await reconocerDiferenciasAction(NEGOCIO, "CORREGIDA", [{ ...ITEMS[0], tool: "../x" }])).ok).toBe(false);
    expect(reconocerApi).not.toHaveBeenCalled();
  });
});
