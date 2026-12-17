import { afterEach, describe, expect, it, vi } from "vitest";

// La API habla con el backend con la sesion: aqui se sustituye entera.
const api = vi.hoisted(() => ({
  setCustomerTypeClassification: vi.fn(),
  setBusinessModules: vi.fn(),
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

const { cambiarClasificacionInteligenteAction, setModulesAction } = await import("./plataforma");

afterEach(() => {
  Object.values(api).forEach((f) => f.mockReset());
  revalidar.mockReset();
});

const ESTADO = {
  enabled: true,
  effective: true,
  catalogEnabled: true,
  businessActive: true,
  suggestTypes: 1,
  pendingSuggestions: 0,
};

describe("Superadmin: acciones de la clasificacion inteligente", () => {
  it("devuelve el estado que quedo en el backend y refresca la ficha", async () => {
    api.setCustomerTypeClassification.mockResolvedValue(ESTADO);

    const r = await cambiarClasificacionInteligenteAction("b-1", true);

    expect(r).toEqual({ ok: true, estado: ESTADO });
    expect(api.setCustomerTypeClassification).toHaveBeenCalledWith("b-1", true);
    expect(revalidar).toHaveBeenCalledWith("/negocios/b-1");
  });

  it("un rechazo del backend vuelve con su motivo y no refresca", async () => {
    api.setCustomerTypeClassification.mockRejectedValue(
      new BackendError(400, "bad_request", "Primero enciende el modulo Productos (Tienda)"),
    );

    const r = await cambiarClasificacionInteligenteAction("b-1", true);

    expect(r).toEqual({ ok: false, error: "Primero enciende el modulo Productos (Tienda)" });
    expect(revalidar).not.toHaveBeenCalled();
  });

  it("guardar la lista de modulos no cuenta la clasificacion (la conserva el backend)", async () => {
    api.setBusinessModules.mockResolvedValue({ modules: ["CATALOG", "PQRS", "AI_CUSTOMER_TYPES"] });

    const r = await setModulesAction("b-1", ["CATALOG", "PQRS"]);

    expect(r).toEqual({ savedAt: expect.any(Number) });
  });
});
