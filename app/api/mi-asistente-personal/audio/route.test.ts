import { beforeEach, describe, expect, it, vi } from "vitest";

const { audio } = vi.hoisted(() => ({audio: vi.fn()}));
vi.mock("@/lib/asistentes-personales", () => ({audioPersonal: audio}));
vi.mock("@/lib/api", () => ({
  BackendError: class extends Error {
    constructor(readonly status: number, readonly code: string, message: string) { super(message); }
  },
}));

import { BackendError } from "@/lib/api";
import { GET } from "./route";

const route = "http://localhost/api/mi-asistente-personal/audio?asistente=perfil&conversacion=hilo&mensaje=nota";

beforeEach(() => { vi.resetAllMocks(); });

describe("audio privado", () => {
  it("transmite el archivo autenticado sin exponer referencias de almacenamiento", async () => {
    audio.mockResolvedValue(new Response("bytes de prueba", {headers: {"x-storage-key": "privado"}}));
    const response = await GET(new Request(route));
    expect(audio).toHaveBeenCalledExactlyOnceWith("perfil", "hilo", "nota");
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(response.headers.has("x-storage-key")).toBe(false);
    expect(await response.text()).toBe("bytes de prueba");
  });

  it("preserva la revocación sin filtrar la respuesta del backend", async () => {
    audio.mockResolvedValueOnce(new Response("Detalle privado", {status: 403}));
    const denied = await GET(new Request(route));
    expect(denied.status).toBe(403);
    expect(await denied.text()).toBe("");
    audio.mockRejectedValueOnce(new BackendError(403, "sin_sesion", "Referencia privada"));
    expect((await GET(new Request(route))).status).toBe(403);
  });
});
