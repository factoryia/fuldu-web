import { describe, expect, it } from "vitest";

import { admiteNumero, conLoQueSale, numeroDeTraslado, porAlistar, porDespachar, siguientePaso } from "./traslado-del-pedido";

describe("camino del traslado (tarea 7, 13 nov 2026)", () => {
  it("el número del POS lleva solo dígitos; el punto de miles se quita", () => {
    expect(numeroDeTraslado("24.638")).toBe("24638");
    expect(numeroDeTraslado("BOD-FLORIDA")).toBeNull();
    expect(numeroDeTraslado("")).toBeNull();
  });

  it("aprobado → guardado → alistado; despachado → recibido; corregir el número no devuelve de estado", () => {
    expect(siguientePaso({ status: "APROBADO" }, "TRASLADO_GUARDADO", "24638")).toEqual({
      ok: true, estado: "TRASLADO_GUARDADO", numero: "24638",
    });
    expect(siguientePaso({ status: "ALISTADO" }, "TRASLADO_GUARDADO", "24639")).toMatchObject({ estado: "ALISTADO" });
    expect(siguientePaso({ status: "TRASLADO_GUARDADO" }, "ALISTADO")).toMatchObject({ estado: "ALISTADO" });
    expect(siguientePaso({ status: "DESPACHADO" }, "RECIBIDO")).toMatchObject({ estado: "RECIBIDO" });
    expect(siguientePaso({ status: "ENVIADO" }, "TRASLADO_GUARDADO", "1").ok).toBe(false);
    expect(siguientePaso({ status: "APROBADO" }, "ALISTADO").ok).toBe(false);
    expect(siguientePaso({ status: "ALISTADO" }, "RECIBIDO").ok).toBe(false);
  });

  it("se despacha aprobado, guardado o alistado", () => {
    expect(["APROBADO", "TRASLADO_GUARDADO", "ALISTADO"].every((e) => porDespachar(e as never))).toBe(true);
    expect(porDespachar("DESPACHADO")).toBe(false);
  });

  it("registrar lo que sale lo deja alistado; enviado es solo con los documentos (reunion del 11-nov)", () => {
    const marcado = { status: "ALISTADO" as const, dispatchedAt: null };
    const registrado = { status: "ALISTADO" as const, dispatchedAt: "2026-11-17T14:00:00Z" };
    expect(porAlistar({ status: "APROBADO" })).toBe(true);
    expect(porAlistar(marcado)).toBe(true);
    expect(porAlistar(registrado)).toBe(false);
    expect(conLoQueSale(marcado)).toBe(false);
    expect(conLoQueSale(registrado)).toBe(true);
    expect(conLoQueSale({ status: "DESPACHADO" })).toBe(true);
    // El numero se corrige mientras no haya salido para la sede.
    expect(admiteNumero("ALISTADO")).toBe(true);
    expect(admiteNumero("DESPACHADO")).toBe(false);
  });
});
