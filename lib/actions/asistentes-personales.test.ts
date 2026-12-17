import { beforeEach, describe, expect, it, vi } from "vitest";

const { session, put } = vi.hoisted(() => ({session: vi.fn(), put: vi.fn()}));
vi.mock("@/lib/asistentes-personales", () => ({
  sesionPersonal: session,
  escribirPersonal: put,
}));
vi.mock("@/lib/api", () => ({
  BackendError: class extends Error {
    constructor(readonly status: number, readonly code: string, message: string) { super(message); }
  },
}));

import { BackendError } from "@/lib/api";
import { guardarAsistentePersonal } from "./asistentes-personales";

const BUSINESS = "00000000-0000-4000-8000-000000000001";
const ASSISTANT = "00000000-0000-4000-8000-000000000002";
const CHANNEL = "00000000-0000-4000-8000-000000000003";
const LEGACY = "00000000-0000-4000-8000-000000000004";

function transfer() {
  const data = new FormData();
  data.set("revision", "4");
  data.set("channelId", CHANNEL);
  data.set("legacy", LEGACY + ":2:false");
  return data;
}

beforeEach(() => {
  vi.resetAllMocks();
  session.mockResolvedValue({user: {userId: "titular", businessId: BUSINESS}});
});

describe("acciones autenticadas", () => {
  it.each(["TEXT", "AUDIO", "AUTO"])("guarda preferencias con modalidad %s", async (mode) => {
    const data = new FormData();
    data.set("revision", "12");
    data.set("name", "Asistente de prueba");
    data.set("responseMode", mode);
    expect((await guardarAsistentePersonal(BUSINESS, "titular", ASSISTANT, "preferencias", data)).success).toBe(true);
    expect(put).toHaveBeenCalledExactlyOnceWith(BUSINESS, ASSISTANT, "/preferences", {
      revision: 12, preferences: {
        name: "Asistente de prueba", responseMode: mode,
        personality: "", instructions: "", tone: "", interactionPreferences: "",
      },
    });
  });

  it("impide guardar instrucciones fuera del límite antes de consultar el backend", async () => {
    const data = new FormData();
    data.set("revision", "1");
    data.set("name", "Asistente de prueba");
    data.set("responseMode", "TEXT");
    data.set("instructions", "x".repeat(4001));
    expect((await guardarAsistentePersonal(BUSINESS, "titular", ASSISTANT, "preferencias", data)).error).toContain("límites");
    expect(put).not.toHaveBeenCalled();
  });

  it("envía un traslado atómico y no lo reintenta ante un conflicto", async () => {
    put.mockRejectedValueOnce(new BackendError(409, "conflicto", "Cambio"));
    const result = await guardarAsistentePersonal(BUSINESS, "titular", ASSISTANT, "traslado", transfer());
    expect(result.conflict).toBe(true);
    expect(put).toHaveBeenCalledExactlyOnceWith(BUSINESS, ASSISTANT, "/binding/transfer", {
      revision: 4, legacyId: LEGACY, legacyRevision: 2, legacyEnabled: false, channelId: CHANNEL,
    });
  });

  it("rechaza una acción emitida antes de cambiar de cuenta o de negocio", async () => {
    session.mockResolvedValue({user: {userId: "otra-cuenta", businessId: BUSINESS}});
    expect((await guardarAsistentePersonal(BUSINESS, "titular", ASSISTANT, "traslado", transfer())).error).toMatch(/sesión/);
    expect(put).not.toHaveBeenCalled();
  });

  it("devuelve un rechazo controlado de autorización del backend", async () => {
    put.mockRejectedValueOnce(new BackendError(403, "forbidden", "Información interna"));
    const result = await guardarAsistentePersonal(BUSINESS, "titular", ASSISTANT, "traslado", transfer());
    expect(result.error).toContain("no tiene acceso");
    expect(result.error).not.toContain("Información interna");
  });
});
