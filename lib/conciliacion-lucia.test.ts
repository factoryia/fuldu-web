import { describe, expect, it } from "vitest";

import {
  conflictoSugerido,
  dondeSeCorrige,
  externas,
  nuevaClave,
  parametrosDePendientes,
  recuperables,
  vinculable,
} from "@/lib/conciliacion-lucia";

describe("conciliacion con Lucia", () => {
  it("un codigo vacio o repetido se corrige en Lucia; uno unico se resuelve en mezzi", () => {
    expect(dondeSeCorrige({ codigo: null, codigoUnico: false })).toBe("LUCIA");
    expect(dondeSeCorrige({ codigo: "  ", codigoUnico: true })).toBe("LUCIA");
    expect(dondeSeCorrige({ codigo: "K-1", codigoUnico: false })).toBe("LUCIA");
    expect(dondeSeCorrige({ codigo: "K-1", codigoUnico: true })).toBe("MEZZI");
  });

  it("propone el conflicto que corresponde al codigo", () => {
    expect(conflictoSugerido({ codigo: null, codigoUnico: true })).toBe("CODIGO_VACIO");
    expect(conflictoSugerido({ codigo: "K-1", codigoUnico: false })).toBe("CODIGO_REPETIDO");
    expect(conflictoSugerido({ codigo: "K-1", codigoUnico: true })).toBe("INCONSISTENTE");
  });

  it("solo ofrece vincular lo exacto o probable (el backend igual revisa)", () => {
    expect(vinculable("EXACTA")).toBe(true);
    expect(vinculable("PROBABLE")).toBe(true);
    expect(vinculable("POSIBLE_VARIANTE")).toBe(false);
    expect(vinculable("DIFERENTE")).toBe(false);
    expect(vinculable("YA_VINCULADO")).toBe(false);
  });

  it("separa el stock rechazado que se recupera del que pide corregir fuera", () => {
    const conteo = {
      IDENTIFICABLE_HOY: 3,
      RECUPERABLE_AL_VINCULAR: 40,
      CODIGO_REPETIDO_EN_LUCIA: 5,
      DESCONOCIDO: 200,
      SIN_CODIGO: 7,
    };
    expect(recuperables(conteo)).toBe(43);
    expect(externas(conteo)).toBe(205);
    expect(recuperables({})).toBe(0);
  });

  it("los filtros vacios no se mandan y la busqueda se recorta", () => {
    expect(parametrosDePendientes({ estado: "", q: "  " }).toString()).toBe("");
    const p = parametrosDePendientes({ estado: "CONFLICTO_LUCIA", q: ` ${"x".repeat(150)} ` });
    expect(p.get("estado")).toBe("CONFLICTO_LUCIA");
    expect(p.get("q")).toHaveLength(100);
  });

  it("cada vista previa tiene su propia clave de idempotencia", () => {
    const a = nuevaClave();
    const b = nuevaClave();
    expect(a).not.toBe(b);
    expect(a.length).toBeGreaterThan(8);
    expect(a.length).toBeLessThanOrEqual(100);
  });
});
