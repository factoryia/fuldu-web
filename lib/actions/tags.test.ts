import { afterEach, describe, expect, it, vi } from "vitest";

// La API habla con el backend con la sesion: aqui se sustituye entera.
const crear = vi.fn();
const guardarCriterio = vi.fn();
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
  attachTag: vi.fn(),
  createTag: (...args: unknown[]) => crear(...args),
  deleteTag: vi.fn(),
  detachTag: vi.fn(),
  setTagAi: vi.fn(),
  setTagCriteria: (...args: unknown[]) => guardarCriterio(...args),
  setTagInboxFilter: vi.fn(),
  setTagNoArchive: vi.fn(),
  BackendError,
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const { createTagAction, saveTagCriteriaAction } = await import("./tags");

afterEach(() => {
  crear.mockReset();
  guardarCriterio.mockReset();
});

function formulario(campos: Record<string, string>): FormData {
  const f = new FormData();
  for (const [k, v] of Object.entries(campos)) f.set(k, v);
  return f;
}

describe("createTagAction", () => {
  it("con la casilla marcada y criterio, lo manda limpio", async () => {
    crear.mockResolvedValue({});

    const r = await createTagAction(
      {},
      formulario({ name: " Lead caliente ", color: "#b3372b", aiEnabled: "on", aiCriteria: "  Cuando pida como pagar. " }),
    );

    expect(r.createdAt).toBeTypeOf("number");
    expect(crear).toHaveBeenCalledWith("Lead caliente", "#b3372b", {
      aiEnabled: true,
      aiCriteria: "Cuando pida como pagar.",
    });
  });

  it("sin la casilla, la crea sin prestarla al agente; un criterio en blanco va como null", async () => {
    crear.mockResolvedValue({});

    await createTagAction({}, formulario({ name: "Cliente VIP", color: "#7c3aed", aiCriteria: "   " }));

    expect(crear).toHaveBeenCalledWith("Cliente VIP", "#7c3aed", { aiEnabled: false, aiCriteria: null });
  });

  it("un criterio de mas de 500 caracteres no llega al servidor", async () => {
    const r = await createTagAction(
      {},
      formulario({ name: "Reclamo", color: "#b3372b", aiEnabled: "on", aiCriteria: "x".repeat(501) }),
    );

    expect(r.error).toMatch(/500/);
    expect(crear).not.toHaveBeenCalled();
  });
});

describe("saveTagCriteriaAction", () => {
  it("guarda el criterio sin espacios de sobra", async () => {
    guardarCriterio.mockResolvedValue({});

    const r = await saveTagCriteriaAction("t1", "  Cuando pregunte precios.\n");

    expect(r.ok).toBe(true);
    expect(guardarCriterio).toHaveBeenCalledWith("t1", "Cuando pregunte precios.");
  });

  it("en blanco lo quita (null)", async () => {
    guardarCriterio.mockResolvedValue({});

    await saveTagCriteriaAction("t1", "   ");

    expect(guardarCriterio).toHaveBeenCalledWith("t1", null);
  });

  it("si el servidor lo rechaza, devuelve su mensaje", async () => {
    guardarCriterio.mockRejectedValue(new BackendError(400, "bad_request", "La etiqueta no existe"));

    const r = await saveTagCriteriaAction("t1", "Algo");

    expect(r).toEqual({ ok: false, message: "La etiqueta no existe" });
  });

  it("de mas de 500 caracteres no se manda", async () => {
    const r = await saveTagCriteriaAction("t1", "x".repeat(501));

    expect(r.ok).toBe(false);
    expect(guardarCriterio).not.toHaveBeenCalled();
  });
});
