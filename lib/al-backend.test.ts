import { afterEach, describe, expect, it, vi } from "vitest";

import { alBackend, noAbrioConexion } from "./al-backend";

/** Como falla fetch de Node (undici) cuando el backend no escucha. */
function rechazada(code = "ECONNREFUSED") {
  return new TypeError("fetch failed", { cause: Object.assign(new Error(code), { code }) });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("alBackend", () => {
  it("si el backend esta reiniciando, espera y la peticion pasa", async () => {
    const fetchFalso = vi
      .fn()
      .mockRejectedValueOnce(rechazada())
      .mockRejectedValueOnce(rechazada("ENOTFOUND"))
      .mockResolvedValueOnce(new Response("{}", { status: 201 }));
    vi.stubGlobal("fetch", fetchFalso);

    const r = await alBackend("http://backend/api/x", { method: "POST", body: "{}" }, { pausa: 1 });

    expect(r.status).toBe(201);
    expect(fetchFalso).toHaveBeenCalledTimes(3);
  });

  it("un corte a mitad de camino NO se repite: el servidor pudo haber guardado", async () => {
    const fetchFalso = vi.fn().mockRejectedValue(rechazada("ECONNRESET"));
    vi.stubGlobal("fetch", fetchFalso);

    await expect(alBackend("http://backend/api/x", { method: "POST" }, { pausa: 1 })).rejects.toThrow();
    expect(fetchFalso).toHaveBeenCalledTimes(1);
  });

  it("si no vuelve dentro del limite, se rinde con el error", async () => {
    const fetchFalso = vi.fn().mockRejectedValue(rechazada());
    vi.stubGlobal("fetch", fetchFalso);

    await expect(
      alBackend("http://backend/api/x", {}, { esperaMaxima: 30, pausa: 10 }),
    ).rejects.toThrow("fetch failed");
    expect(fetchFalso.mock.calls.length).toBeGreaterThan(1);
    expect(fetchFalso.mock.calls.length).toBeLessThan(6);
  });

  it("reconoce el codigo aunque venga anidado", () => {
    expect(noAbrioConexion(rechazada())).toBe(true);
    expect(noAbrioConexion(new Error("otra cosa"))).toBe(false);
    expect(noAbrioConexion(rechazada("ETIMEDOUT"))).toBe(false);
  });
});
