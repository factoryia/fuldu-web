import { describe, expect, it } from "vitest";

import {
  borradorDe,
  borradorVacio,
  centavosDe,
  centesimasDe,
  paraQuienes,
  porcentajeEscrito,
  solicitudDe,
  type CommercialCondition,
} from "@/lib/admin/condiciones-comerciales";

const MAYORISTAS: CommercialCondition = {
  id: "c1",
  name: "Mayoristas",
  description: null,
  audience: "SEGMENTADA",
  customerTypeIds: ["t-may"],
  includeUntyped: false,
  includeNew: false,
  priceMode: "GENERAL",
  priceModeAvailable: true,
  priceAdjustmentBasisPoints: null,
  initialMinimumCents: 85_000_000,
  repurchaseMinimumCents: 85_000_000,
  tiers: [
    { name: "Bronce", fromCents: 85_000_000, discountBasisPoints: 0 },
    { name: "Plata", fromCents: 180_000_000, discountBasisPoints: 250 },
    { name: "Oro", fromCents: 300_000_000, discountBasisPoints: 500 },
  ],
  promotionPolicy: "EXCLUIDAS",
  priority: 100,
  active: false,
  startsOn: null,
  endsOn: null,
  version: 1,
  createdAt: "2026-11-23T00:00:00Z",
  updatedAt: "2026-11-23T00:00:00Z",
};

describe("montos y porcentajes, con enteros", () => {
  it("pesos escritos -> centavos", () => {
    expect(centavosDe("850.000")).toBe(85_000_000);
    expect(centavosDe("$ 1.800.000")).toBe(180_000_000);
    expect(centavosDe("849999")).toBe(84_999_900);
    expect(centavosDe("")).toBe(0);
    expect(centavosDe("850,5")).toBeNull();
    expect(centavosDe("-1")).toBeNull();
  });

  it("porcentaje escrito -> centesimas de punto, sin 2.5 * 100", () => {
    expect(centesimasDe("2,5")).toBe(250);
    expect(centesimasDe("2.5")).toBe(250);
    expect(centesimasDe("5")).toBe(500);
    expect(centesimasDe("0,01")).toBe(1);
    expect(centesimasDe("100")).toBe(10_000);
    expect(centesimasDe("100,01")).toBeNull();
    expect(centesimasDe("2,555")).toBeNull();
    expect(centesimasDe("abc")).toBeNull();
    expect(porcentajeEscrito(250)).toBe("2,5");
    expect(porcentajeEscrito(500)).toBe("5");
    expect(porcentajeEscrito(1)).toBe("0,01");
  });
});

describe("del formulario a lo que se envia", () => {
  it("ida y vuelta: una condicion guardada se reenvia igual", () => {
    const solicitud = solicitudDe(borradorDe(MAYORISTAS), false);
    expect(solicitud).toMatchObject({
      name: "Mayoristas",
      audience: "SEGMENTADA",
      customerTypeIds: ["t-may"],
      priceMode: "GENERAL",
      initialMinimumCents: 85_000_000,
      repurchaseMinimumCents: 85_000_000,
      tiers: MAYORISTAS.tiers,
      promotionPolicy: "EXCLUIDAS",
      priority: 100,
      active: false,
    });
  });

  it("dice el primer problema en vez de enviar", () => {
    expect(solicitudDe(borradorVacio(), false)).toBe("Escribe un nombre para la condicion.");
    expect(solicitudDe({ ...borradorVacio(), name: "X" }, false)).toMatch(/Elige al menos un tipo/);
    const conTipo = { ...borradorVacio(), name: "X", tipos: ["t"] };
    expect(solicitudDe({ ...conTipo, tramos: [{ name: "Oro", desde: "3.000.000", porcentaje: "150" }] }, false)).toMatch(
      /de 0 a 100 %/,
    );
    expect(solicitudDe({ ...conTipo, prioridad: "0" }, false)).toBe("La prioridad va de 1 a 1000.");
    expect(solicitudDe({ ...conTipo, desde: "2026-12-31", hasta: "2026-01-01" }, false)).toMatch(/inicio/);
  });

  it("editar no cambia en silencio un precio base que no es el general", () => {
    const lista = { ...MAYORISTAS, priceMode: "LISTA_PROPIA" as const, priceModeAvailable: false };
    expect(solicitudDe(borradorDe(lista), false)).toMatchObject({ priceMode: "LISTA_PROPIA" });
  });

  it("para todos no lleva tipos ni segmentos", () => {
    const s = solicitudDe({ ...borradorDe(MAYORISTAS), paraTodos: true, sinTipo: true }, false);
    expect(s).toMatchObject({ audience: "TODOS", customerTypeIds: [], includeUntyped: false, includeNew: false });
  });

  it("para quienes, con nombres de tipos", () => {
    expect(paraQuienes(MAYORISTAS, [{ id: "t-may", name: "Mayorista" }])).toBe("Mayorista");
    expect(paraQuienes({ ...MAYORISTAS, audience: "TODOS" }, [])).toBe("Todos los clientes");
    expect(paraQuienes({ ...MAYORISTAS, customerTypeIds: [] }, [])).toMatch(/Nadie/);
  });
});
