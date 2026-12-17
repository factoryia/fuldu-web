import { describe, expect, it } from "vitest";

import {
  alternar,
  alternarPagina,
  borradorDe,
  borradorNuevo,
  claveDeFiltros,
  condiciones,
  cuantosElegidos,
  eleccionInicial,
  estaElegido,
  estadoDeLaPagina,
  estadoEnElProducto,
  faltaDecidir,
  NINGUNO,
  promocionDelBorrador,
  quienes,
  resolucionDe,
  resultadoEsperado,
  solicitudDeSeleccion,
  todosLosFiltrados,
  vigencia,
  type Promotion,
  type PromotionReview,
} from "@/lib/admin/promociones";

const revision = (parcial: Partial<PromotionReview> = {}): PromotionReview => ({
  review: "h".repeat(64),
  version: "v".repeat(64),
  requiresDecision: true,
  counts: { total: 4, free: 1, compatible: 1, conflicting: 1, notApplicable: 1 },
  rows: [
    { productId: "a", title: "A", sku: "A", imageUrl: null, priceCents: 1, kind: "FREE", isNew: true, reason: null, others: [] },
    { productId: "b", title: "B", sku: "B", imageUrl: null, priceCents: 1, kind: "COMPATIBLE", isNew: true, reason: null, others: [] },
    { productId: "c", title: "C", sku: "C", imageUrl: null, priceCents: 1, kind: "CONFLICT", isNew: true, reason: null, others: [] },
    { productId: "d", title: "D", sku: "D", imageUrl: null, priceCents: 1, kind: "NOT_APPLICABLE", isNew: true, reason: "Oferta", others: [] },
  ],
  replacements: [{ promotionId: "p", productId: "c" }],
  warnings: [],
  ...parcial,
});

describe("Promociones: seleccion masiva", () => {
  it("por ids: marcar, desmarcar y la pagina entera", () => {
    let s = alternar(NINGUNO, "a");
    expect(estaElegido(s, "a")).toBe(true);
    s = alternarPagina(s, ["a", "b", "c"], true);
    expect(cuantosElegidos(s)).toBe(3);
    expect(estadoDeLaPagina(s, ["a", "b", "c"])).toEqual({ todos: true, algunos: false });
    s = alternar(s, "b");
    expect(estadoDeLaPagina(s, ["a", "b", "c"])).toEqual({ todos: false, algunos: true });
    expect(solicitudDeSeleccion(s)).toEqual({ productIds: ["a", "c"] });
  });

  it("todos los filtrados viajan como filtros mas los desmarcados, en cualquier pagina", () => {
    let s = todosLosFiltrados({ category: "Cremas", maxPriceCents: 5_000_000 }, 120);
    expect(cuantosElegidos(s)).toBe(120);
    expect(estaElegido(s, "cualquiera-de-la-pagina-5")).toBe(true);
    s = alternar(s, "x");
    s = alternarPagina(s, ["y", "z"], false);
    expect(cuantosElegidos(s)).toBe(117);
    expect(solicitudDeSeleccion(s)).toEqual({
      allMatching: true,
      filters: { category: "Cremas", maxPriceCents: 5_000_000 },
      excludedIds: ["x", "y", "z"],
    });
    s = alternar(s, "x");
    expect(cuantosElegidos(s)).toBe(118);
  });

  it("sin nada elegido no hay solicitud", () => {
    expect(solicitudDeSeleccion(NINGUNO)).toBeNull();
    expect(solicitudDeSeleccion(todosLosFiltrados({}, 0))).toBeNull();
  });

  it("la clave de los filtros ignora lo vacio y el orden", () => {
    expect(claveDeFiltros({ q: "", category: "A", promotion: "ALL" })).toBe(claveDeFiltros({ category: "A" }));
    expect(claveDeFiltros({ category: "A", brand: "B" })).toBe(claveDeFiltros({ brand: "B", category: "A" }));
    expect(claveDeFiltros({ category: "A" })).not.toBe(claveDeFiltros({ category: "B" }));
  });
});

describe("Promociones: formulario", () => {
  it("porcentaje, minima, fechas y audiencia segmentada", () => {
    const b = {
      ...borradorNuevo(),
      nombre: " Mayoristas ",
      descripcion: "15% en cremas",
      valor: "15",
      minima: "3",
      desde: "2026-11-20",
      paraTodos: false,
      tipos: ["t1"],
      nuevos: true,
    };
    expect(promocionDelBorrador(b, "v".repeat(64))).toEqual({
      name: "Mayoristas",
      description: "15% en cremas",
      type: "PORCENTAJE",
      percent: 15,
      amountCents: null,
      minQuantity: 3,
      startsOn: "2026-11-20",
      endsOn: null,
      active: true,
      audience: { all: false, typeIds: ["t1"], untyped: false, newCustomers: true },
      acceptance: { accepted: true, version: "v".repeat(64) },
    });
  });

  it("importe en pesos y para todos; sin aceptar no lleva aceptacion", () => {
    const r = promocionDelBorrador(
      { ...borradorNuevo(), nombre: "N", descripcion: "D", tipo: "IMPORTE_POR_UNIDAD", valor: "2.000" },
      null,
    );
    expect(r).toMatchObject({ amountCents: 200_000, percent: null, acceptance: null, audience: { all: true } });
  });

  it("dice que falta en vez de mandar algo ilegible", () => {
    expect(promocionDelBorrador({ ...borradorNuevo(), descripcion: "D", valor: "10" }, null)).toMatch(/nombre/);
    expect(promocionDelBorrador({ ...borradorNuevo(), nombre: "N", descripcion: "D", valor: "10,5" }, null)).toMatch(
      /porcentaje/,
    );
    expect(
      promocionDelBorrador({ ...borradorNuevo(), nombre: "N", descripcion: "D", valor: "10", paraTodos: false }, null),
    ).toMatch(/al menos un tipo/);
  });

  it("vuelve a escribir una guardada tal como estaba", () => {
    const p: Promotion = {
      id: "1",
      name: "Semana",
      description: "Cremas",
      type: "IMPORTE_POR_UNIDAD",
      percent: null,
      amountCents: 250_000,
      minQuantity: null,
      startsOn: null,
      endsOn: "2026-11-30",
      active: false,
      status: "DISABLED",
      audience: { all: false, typeIds: ["t"], typeNames: ["Detal"], untyped: true, newCustomers: false, hasRecipients: true },
      productCount: 3,
      accepted: true,
      version: "x",
      updatedAt: "2026-11-17T00:00:00Z",
    };
    const b = borradorDe(p);
    expect(b.valor).toBe("2.500");
    expect(b.paraTodos).toBe(false);
    expect(promocionDelBorrador(b, null)).toMatchObject({ amountCents: 250_000, endsOn: "2026-11-30", active: false });
  });
});

describe("Promociones: revision y decision", () => {
  it("con cruces en una activa hay que elegir A o B antes de confirmar", () => {
    expect(faltaDecidir(revision(), eleccionInicial())).toBe(true);
    expect(faltaDecidir(revision(), { ...eleccionInicial(), conflictos: "EXCLUDE" })).toBe(false);
    expect(faltaDecidir(revision({ requiresDecision: false }), eleccionInicial())).toBe(false);
  });

  it("A: los cruzados y los no aplicables quedan fuera; los compatibles conviven", () => {
    const e = { ...eleccionInicial(), conflictos: "EXCLUDE" as const };
    expect(resultadoEsperado(revision(), e)).toEqual({ conPromocion: 2, fuera: 2, reemplazos: 0 });
    expect(resolucionDe(revision(), e)).toEqual({
      conflicts: "EXCLUDE",
      excludeCompatible: false,
      excludeNotApplicable: true,
      replacements: [],
      review: "h".repeat(64),
    });
  });

  it("B: manda exactamente los reemplazos de la revision", () => {
    const e = { ...eleccionInicial(), conflictos: "REPLACE" as const, excluirNoAplicables: false };
    expect(resultadoEsperado(revision(), e)).toEqual({ conPromocion: 4, fuera: 0, reemplazos: 1 });
    expect(resolucionDe(revision(), e).replacements).toEqual([{ promotionId: "p", productId: "c" }]);
  });

  it("sin cruces no se manda decision", () => {
    const r = revision({ requiresDecision: false, counts: { total: 1, free: 1, compatible: 0, conflicting: 0, notApplicable: 0 } });
    expect(resolucionDe(r, { ...eleccionInicial(), conflictos: "REPLACE" }).conflicts).toBeNull();
  });
});

describe("Promociones: etiquetas", () => {
  it("condiciones, vigencia y a quienes", () => {
    expect(condiciones({ type: "PORCENTAJE", percent: 20, amountCents: null, minQuantity: 2 })).toBe(
      "20 % desde 2 unidades",
    );
    expect(condiciones({ type: "IMPORTE_POR_UNIDAD", percent: null, amountCents: 200_000, minQuantity: null })).toMatch(
      /2\.000 por unidad/,
    );
    expect(vigencia(null, null)).toBe("Sin fechas");
    expect(vigencia("2026-11-01", null)).toMatch(/^Desde el 1 /);
    expect(
      quienes({ all: false, typeNames: ["Mayorista"], untyped: false, newCustomers: true, hasRecipients: true }),
    ).toBe("Mayorista, Clientes nuevos");
    expect(quienes({ all: false, typeNames: [], untyped: false, newCustomers: false, hasRecipients: false })).toBe(
      "Sin destinatarios",
    );
  });

  it("el estado en cada producto se dice con su motivo", () => {
    expect(estadoEnElProducto({ state: "SUSPENDIDA", suspension: "OFERTA_FIJA", invalidity: null })).toMatch(/oferta/);
    expect(estadoEnElProducto({ state: "VIGENTE", suspension: null, invalidity: null })).toBe("Se aplica");
  });
});
