import { beforeEach, describe, expect, it, vi } from "vitest";

const api = vi.hoisted(() => ({ getConversation: vi.fn(), suggestReply: vi.fn(), sendReply: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/api", () => ({
  ...api,
  BackendError: class BackendError extends Error {
    constructor(readonly status: number, readonly code: string, message: string) {
      super(message);
    }
  },
}));

import { BackendError } from "@/lib/api";
import { enviarPropuestaAction, proponerRespuestaAction } from "./propuestas";

const HORA = new Date(Date.now() - 60_000).toISOString();
const chat = (extra = {}) => ({
  id: "c1",
  status: "OPEN",
  channel: "whatsapp",
  contactRef: "+573000000000",
  lastMessageDirection: "INBOUND",
  lastMessageAt: HORA,
  lastInboundAt: HORA,
  ...extra,
});

beforeEach(() => {
  vi.clearAllMocks();
  api.getConversation.mockResolvedValue(chat());
});

describe("proponerRespuestaAction", () => {
  it("devuelve el texto con la hora del chat y no envia nada", async () => {
    api.suggestReply.mockResolvedValue({ suggestion: " Son $30.000 " });
    expect(await proponerRespuestaAction("c1")).toEqual({ propuesta: { texto: "Son $30.000", hasta: HORA } });
    expect(api.sendReply).not.toHaveBeenCalled();
  });

  it("no redacta si el chat ya tiene respuesta", async () => {
    api.getConversation.mockResolvedValue(chat({ lastMessageDirection: "OUTBOUND" }));
    expect((await proponerRespuestaAction("c1")).error).toMatch(/ya tiene respuesta/);
    expect(api.suggestReply).not.toHaveBeenCalled();
  });
});

describe("enviarPropuestaAction", () => {
  it("envia lo aprobado si el chat sigue igual", async () => {
    expect(await enviarPropuestaAction("c1", " Son $30.000 ", HORA)).toEqual({ ok: true });
    expect(api.sendReply).toHaveBeenCalledWith("c1", "Son $30.000", {});
  });

  it.each([
    ["llego otro mensaje", { lastMessageAt: new Date().toISOString() }],
    ["alguien ya contesto", { lastMessageDirection: "OUTBOUND" }],
    ["la ventana se cerro", { lastInboundAt: "2020-01-01T00:00:00Z" }],
  ])("no envia si %s", async (_, cambio) => {
    api.getConversation.mockResolvedValue(chat(cambio));
    expect((await enviarPropuestaAction("c1", "Hola", HORA)).ok).toBe(false);
    expect(api.sendReply).not.toHaveBeenCalled();
  });

  it("dice que no salio cuando el proveedor lo rechaza", async () => {
    api.sendReply.mockRejectedValueOnce(new BackendError(502, "x", "bad gateway"));
    expect(await enviarPropuestaAction("c1", "Hola", HORA)).toMatchObject({
      ok: false,
      error: expect.stringContaining("No se envió"),
    });
  });
});
