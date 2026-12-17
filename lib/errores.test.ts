import { afterEach, describe, expect, it, vi } from "vitest";

import { esVersionVieja, recargarPorVersionVieja, textoDeError } from "./errores";

describe("Pagina de un despliegue anterior (QA Al Carbon, 10 nov 2026)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    window.sessionStorage.clear();
  });

  it("reconoce la Server Action que el servidor nuevo ya no tiene", () => {
    const e = new Error(
      'Server Action "60e97a38125d8a3674f0b7bd18145dbaf58af10158f" was not found on the server. Read more: https://nextjs.org/docs/messages/failed-to-find-server-action',
    );
    expect(esVersionVieja(e)).toBe(true);
    expect(textoDeError(e)).toMatch(/mezzi se actualizó/);
    expect(esVersionVieja(new Error("El servidor respondio 500"))).toBe(false);
  });

  it("recarga una sola vez por minuto: no entra en bucle", () => {
    const reload = vi.fn();
    vi.stubGlobal("location", { ...window.location, reload });
    expect(recargarPorVersionVieja(1_000_000)).toBe(true);
    expect(recargarPorVersionVieja(1_010_000)).toBe(false);
    expect(recargarPorVersionVieja(1_100_000)).toBe(true);
    expect(reload).toHaveBeenCalledTimes(2);
  });
});
