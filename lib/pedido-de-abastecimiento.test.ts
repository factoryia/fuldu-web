import { describe, expect, it } from "vitest";

import type { InsumoDelPedido, PedidoSugerido } from "@/types";
import {
  armarPedido,
  atencionDe,
  atencionResuelta,
  avanceDelConteo,
  pasoDelConteo,
  yaContado,
  cambiosDeLaSede,
  conAtencion,
  conFueraDeFecha,
  enSuUnidad,
  soloNumeros,
  cantidadPedida,
  datosViejos,
  edicionesIniciales,
  conConteo,
  motivoParaJustificar,
  pasaDelMaximo,
  repartir,
  revisar,
} from "./pedido-de-abastecimiento";

const insumo = (over: Partial<InsumoDelPedido> & { productRef: string; nombre: string }): InsumoDelPedido => ({
  unidad: "UNIDADES", estado: "PEDIR", existencia: 36, dias: 4, seAcabaEl: null, necesitaSemana: 40,
  consumoDiario: 5.7, semanaAnterior: 0, mismaSemanaAnioAnterior: null, sugeridoBase: 64, sugerido: 64,
  tope: 64, minimo: 40, maximo: 100, porLimite: false, normalHasta: 84, trasladadoSemanaAnterior: 0, consumoPasaMaximo: false, contado: false, ...over,
});

const pedido = (insumos: InsumoDelPedido[]): PedidoSugerido => ({
  sede: "AL CARBON ASADOS FLORIDA", idalmacen: "31", fechaPedido: "2026-07-26", existenciaAl: "2026-07-23",
  ultimoTraslado: "2026-07-17", semanasPromediadas: 1, diasHastaElPedido: 3, metodo: "semana-anterior",
  umbralJustificacionPct: 30, advertencias: [],
  cuantos: { pedirYa: 0, pedir: insumos.length, alcanza: 0 }, insumos,
});

const solomito = insumo({ productRef: "1", nombre: "SOLOMITO" });
const pollo = insumo({ productRef: "21", nombre: "POLLO", tope: null, minimo: null, maximo: null, sugerido: 30, normalHasta: 39 });
const sal = insumo({ productRef: "4", nombre: "SAL", sugerido: 0, estado: "ALCANZA", normalHasta: 0, minimo: null, maximo: null, tope: null });

describe("pedido de abastecimiento (Al Carbon, 23 oct 2026)", () => {
  it("arranca con lo sugerido, y vacio donde no hay nada que pedir", () => {
    expect(edicionesIniciales(pedido([solomito, pollo, sal]))).toEqual({
      "1": { cantidad: "64", justificacion: "" },
      "21": { cantidad: "30", justificacion: "" },
      "4": { cantidad: "", justificacion: "" },
    });
  });

  it("lee la cantidad como la escribe quien pide: coma decimal, vacio es cero, texto malo es invalido", () => {
    expect(cantidadPedida({ cantidad: "2,5", justificacion: "" })).toBe(2.5);
    expect(cantidadPedida({ cantidad: "", justificacion: "" })).toBe(0);
    expect(cantidadPedida({ cantidad: "mucho", justificacion: "" })).toBeNull();
    expect(cantidadPedida({ cantidad: "-3", justificacion: "" })).toBeNull();
  });

  it("pasa del maximo solo si hay maximo y pide mas de lo que cabe", () => {
    expect(pasaDelMaximo(solomito, 64)).toBe(false);
    expect(pasaDelMaximo(solomito, 65)).toBe(true);
    expect(pasaDelMaximo(pollo, 9999)).toBe(false);
  });

  it("ABA-04: sin maximo, pedir mas de lo sugerido + el porcentaje tambien se justifica", () => {
    expect(motivoParaJustificar(pollo, 39)).toBeNull();
    expect(motivoParaJustificar(pollo, 40)).toBe("sugerido");
    expect(motivoParaJustificar(solomito, 65)).toBe("maximo");
    expect(motivoParaJustificar(sal, 1)).toBe("sugerido"); // sin sugerido, cualquier cantidad
    expect(motivoParaJustificar(insumo({ productRef: "9", nombre: "VIEJO", normalHasta: null, tope: null }), 999)).toBeNull();
  });

  it("ABA-09: si con lo que pide queda bajo su minimo, se justifica; no pedirlo tambien", () => {
    const pechuga = insumo({ productRef: "7", nombre: "PECHUGA", existencia: 5, minimo: 20, sugerido: 15, normalHasta: 20, tope: 35 });
    expect(motivoParaJustificar(pechuga, 10)).toBe("minimo");
    expect(motivoParaJustificar(pechuga, 15)).toBeNull();

    const p = pedido([pechuga]);
    const e = { "7": { cantidad: "", justificacion: "" } };
    expect(revisar(p, e).faltanJustificar).toEqual(["PECHUGA"]);
    e["7"] = { cantidad: "", justificacion: "Cerramos el lunes" };
    expect(revisar(p, e).faltanJustificar).toEqual([]);
    expect(armarPedido(p, e, "").lines).toEqual([
      expect.objectContaining({ productRef: "7", requested: 0, justification: "Cerramos el lunes" }),
    ]);
  });

  it("ABA-07: un insumo que se cuenta a mano se calcula con lo que escribio la sede", () => {
    const salsa = insumo({ productRef: "8", nombre: "SALSA BBQ", contado: true, existencia: 0, necesitaSemana: 30,
      minimo: 10, maximo: 50, tope: 50, sugerido: 50, normalHasta: 65 });
    const contado = conConteo(salsa, { cantidad: "", justificacion: "", contado: "25" });
    expect(contado).toMatchObject({ existencia: 25, tope: 25, sugerido: 5 }); // 30 - 25, sin pasar de 50 - 25
    expect(conConteo(salsa, { cantidad: "", justificacion: "" })).toBe(salsa);
    expect(conConteo({ ...salsa, contado: false }, { cantidad: "", justificacion: "", contado: "25" }).existencia).toBe(0);

    const p = pedido([salsa]);
    const r = armarPedido(p, { "8": { cantidad: "5", justificacion: "", contado: "25" } }, "");
    expect(r.lines[0]).toMatchObject({ onHand: 25, suggested: 5, requested: 5 });
  });

  it("ABA-14: si la bodega no alcanza, reparte en proporcion a lo pedido, sin decimales y sin pasarse", () => {
    expect(repartir(100, [60, 40])).toEqual([60, 40]);
    expect(repartir(50, [60, 40])).toEqual([30, 20]);
    const r = repartir(10, [1, 1, 1]);
    expect(r.reduce((t, x) => t + x, 0)).toBe(3);
    const corto = repartir(7, [5, 5, 5]);
    expect(corto.reduce((t, x) => t + x, 0)).toBe(7);
    expect(Math.max(...corto) - Math.min(...corto)).toBeLessThanOrEqual(1);
    expect(repartir(-5, [3])).toEqual([0]);
  });

  it("revisa: cuantos pide, cuantos pasan y a cuales les falta la justificacion", () => {
    const p = pedido([solomito, pollo, sal]);
    const e = edicionesIniciales(p);
    e["1"] = { cantidad: "80", justificacion: "" };
    e["4"] = { cantidad: "abc", justificacion: "" };

    const r = revisar(p, e);

    expect(r).toEqual({ pedidos: 2, conExceso: 1, faltanJustificar: ["SOLOMITO"], invalidos: ["SAL"],
      sinContar: [], pendientes: new Set(["1", "4"]) });
    e["1"] = { cantidad: "80", justificacion: "Evento empresarial" };
    e["4"] = { cantidad: "", justificacion: "" };
    expect(revisar(p, e)).toEqual({ pedidos: 2, conExceso: 1, faltanJustificar: [], invalidos: [],
      sinContar: [], pendientes: new Set() });
  });

  it("arma el pedido solo con lo que se pide; la justificacion solo viaja donde se paso del maximo", () => {
    const p = pedido([solomito, pollo, sal]);
    const e = edicionesIniciales(p);
    e["1"] = { cantidad: "80", justificacion: " Evento " };
    e["21"] = { cantidad: "30", justificacion: "esto no se manda: no pasa de nada" };

    const r = armarPedido(p, e, "  para el sabado ");

    expect(r).toMatchObject({ sede: "31", sedeName: "AL CARBON ASADOS FLORIDA", orderDate: "2026-07-26",
      dataUntil: "2026-07-23", note: "para el sabado", metodo: "semana-anterior" });
    expect(r.lines.map((l) => [l.productRef, l.requested, l.suggested, l.justification])).toEqual([
      ["1", 80, 64, "Evento"],
      ["21", 30, 30, null],
    ]);
  });

  it("avisa si los datos del POS son viejos, y no si son de hace unos dias", () => {
    const p = pedido([solomito]);

    expect(datosViejos(p, new Date("2026-10-23T12:00:00"))).toBe("2026-07-23");
    expect(datosViejos(p, new Date("2026-07-25T12:00:00"))).toBeNull();
  });
});

describe("que necesita la atencion de la sede (rediseño del 12 nov 2026)", () => {
  const manual = insumo({
    productRef: "m", nombre: "POLVO", modalidad: "MANUAL", contado: true, existencia: 0, necesitaSemana: 0,
    sugeridoBase: 0, sugerido: 0, tope: 2, minimo: 2, maximo: 2, normalHasta: 0,
  });

  it("lo sugerido tal cual no pide atencion; pasarse o quedar corto, si", () => {
    expect(atencionDe(pollo, { cantidad: "30", justificacion: "" })).toBeNull();
    expect(atencionDe(pollo, { cantidad: "50", justificacion: "" })).toBe("sugerido");
    expect(atencionDe(solomito, { cantidad: "70", justificacion: "" })).toBe("maximo");
    // 36 que hay + 1 que pide no llegan al minimo de 40.
    expect(atencionDe(solomito, { cantidad: "1", justificacion: "" })).toBe("minimo");
    expect(atencionDe(pollo, { cantidad: "abc", justificacion: "" })).toBe("invalida");
  });

  it("un manual sin contar solo pide atencion si ya se esta pidiendo", () => {
    expect(atencionDe(manual, { cantidad: "", justificacion: "" })).toBeNull();
    expect(atencionDe(manual, { cantidad: "1", justificacion: "" })).toBe("sin-contar");
    expect(atencionDe(manual, { cantidad: "2", justificacion: "", contado: "0" })).toBeNull();
  });

  it("se resuelve con la razon; contar o corregir el numero no se resuelve con texto", () => {
    expect(atencionResuelta("sugerido", { cantidad: "50", justificacion: "Temporada o festivo" })).toBe(true);
    expect(atencionResuelta("sugerido", { cantidad: "50", justificacion: "  " })).toBe(false);
    expect(atencionResuelta("sin-contar", { cantidad: "1", justificacion: "x" })).toBe(false);
  });

  it("lista los que piden atencion y cuenta los cambios de la sede, igual que revisar", () => {
    const p = pedido([solomito, pollo, sal]);
    const e = { ...edicionesIniciales(p), "21": { cantidad: "50", justificacion: "" } };
    expect(conAtencion(p, e)).toEqual(["21"]);
    expect([...revisar(p, e).pendientes]).toEqual(["21"]);
    expect(cambiosDeLaSede(p, edicionesIniciales(p))).toBe(0);
    expect(cambiosDeLaSede(p, e)).toBe(1);
  });

  it("las cantidades solo aceptan numeros", () => {
    expect(soloNumeros("12a")).toBe("12");
    expect(soloNumeros("1,5kg")).toBe("1,5");
    expect(soloNumeros("1.2.3")).toBe("1.23");
    expect(soloNumeros("-4")).toBe("4");
  });
});

describe("el conteo de la sede (mockup 1, 12 nov 2026)", () => {
  const manual = (ref: string) =>
    insumo({ productRef: ref, nombre: ref, modalidad: "MANUAL", contado: true, sugerido: 0, normalHasta: 0 });

  it("cero tambien es contar; vacio o letras, no", () => {
    expect(yaContado({ cantidad: "", justificacion: "", contado: "0" })).toBe(true);
    expect(yaContado({ cantidad: "", justificacion: "", contado: "1,5" })).toBe(true);
    expect(yaContado({ cantidad: "", justificacion: "", contado: "" })).toBe(false);
    expect(yaContado({ cantidad: "", justificacion: "" })).toBe(false);
    expect(yaContado(undefined)).toBe(false);
  });

  it("el avance cuenta solo los que se cuentan a mano", () => {
    const insumos = [manual("a"), manual("b"), pollo];
    expect(avanceDelConteo(insumos, {})).toEqual({ total: 2, contados: 0, faltan: 2 });
    expect(avanceDelConteo(insumos, { a: { cantidad: "", justificacion: "", contado: "3" } })).toEqual({
      total: 2, contados: 1, faltan: 1,
    });
  });

  it("− y + van de uno en uno y nunca bajan de cero", () => {
    expect(pasoDelConteo(undefined, 1)).toBe("1");
    expect(pasoDelConteo("", -1)).toBe("0");
    expect(pasoDelConteo("0", -1)).toBe("0");
    expect(pasoDelConteo("4", 1)).toBe("5");
    expect(pasoDelConteo("1,5", 1)).toBe("2,5");
    expect(pasoDelConteo("0,5", -1)).toBe("0");
  });
});

describe("ABA-18: un insumo por frecuencia pedido antes de su fecha", () => {
  const hipoclorito = {
    productRef: "m:hipo", nombre: "Hipoclorito", unidad: "Garrafa", proximaEntrega: "2026-08-31",
    cadaCuanto: "cada mes", cantidadPorEntrega: 1,
  };
  const base = { ...pedido([solomito]), fueraDeFecha: [hipoclorito] };

  it("sin agregarlo, el pedido queda igual", () => {
    expect(conFueraDeFecha(base, [])).toBe(base);
    expect(conFueraDeFecha(base, ["otro"]).insumos).toHaveLength(1);
  });

  it("agregado, entra como un insumo mas que siempre se justifica, y viaja con su razon", () => {
    const p = conFueraDeFecha(base, ["m:hipo"]);
    expect(p.insumos.map((i) => i.productRef)).toEqual(["1", "m:hipo"]);
    const e = { ...edicionesIniciales(base), "m:hipo": { cantidad: "1", justificacion: "" } };

    expect(atencionDe(p.insumos[1]!, e["m:hipo"])).toBe("fuera-de-fecha");
    expect(revisar(p, e).faltanJustificar).toEqual(["Hipoclorito"]);

    const conRazon = { ...e, "m:hipo": { cantidad: "1", justificacion: "Se regó una garrafa" } };
    expect(revisar(p, conRazon).faltanJustificar).toEqual([]);
    expect(armarPedido(p, conRazon, "").lines[1]).toEqual(
      expect.objectContaining({ productRef: "m:hipo", requested: 1, justification: "Se regó una garrafa" }),
    );
  });

  it("en cero no pide atencion ni viaja", () => {
    const p = conFueraDeFecha(base, ["m:hipo"]);
    const e = { ...edicionesIniciales(base), "m:hipo": { cantidad: "", justificacion: "" } };
    expect(atencionDe(p.insumos[1]!, e["m:hipo"])).toBeNull();
    expect(armarPedido(p, e, "").lines.map((l) => l.productRef)).toEqual(["1"]);
  });
});

describe("Cantidades solo numericas (Compras, 11 nov 2026)", () => {
  it("las letras no entran; coma o punto decimal, uno solo y hasta tres decimales", async () => {
    const { soloCantidad, soloEntero } = await import("./pedido-de-abastecimiento");
    expect(soloCantidad("5 und")).toBe("5");
    expect(soloCantidad("2k")).toBe("2");
    expect(soloCantidad("1.5")).toBe("1,5");
    expect(soloCantidad("1,25,3")).toBe("1,253");
    expect(soloCantidad("0,12345")).toBe("0,123");
    expect(soloCantidad("kilo")).toBe("");
    expect(soloEntero("30 días")).toBe("30");
  });
});

describe("Tarea 4: la sede pide en la unidad de compra (Al Carbon, 11 nov 2026)", () => {
  // 1 paquete = 20 porciones; el servidor ya mando lo sugerido en paquetes enteros.
  const papa = insumo({
    productRef: "7", nombre: "PAPA FRANCESA", unidad: "PORCION", sugerido: 40, normalHasta: 60,
    tope: null, minimo: null, maximo: null, unidadCompra: "Paquete", factorCompra: 20,
  });

  it("arranca en paquetes y manda porciones al servidor", () => {
    const p = pedido([papa]);
    const e = edicionesIniciales(p);
    expect(e["7"]).toEqual({ cantidad: "2", justificacion: "" });
    expect(armarPedido(p, e, "").lines[0]).toMatchObject({ requested: 40, unit: "PORCION" });
  });

  it("justifica en porciones: 3 paquetes (60) no, 4 paquetes (80) si", () => {
    const p = pedido([papa]);
    expect(revisar(p, { "7": { cantidad: "3", justificacion: "" } }).conExceso).toBe(0);
    expect(revisar(p, { "7": { cantidad: "4", justificacion: "" } }).faltanJustificar).toEqual(["PAPA FRANCESA"]);
  });

  it("la atencion y los cambios de la sede tambien cuentan en paquetes (pantallas del 12 nov)", () => {
    const p = pedido([papa]);
    expect(atencionDe(papa, { cantidad: "3", justificacion: "" })).toBeNull();
    expect(atencionDe(papa, { cantidad: "4", justificacion: "" })).toBe("sugerido");
    expect(cambiosDeLaSede(p, edicionesIniciales(p))).toBe(0);
    expect(enSuUnidad(papa, 40)).toBe("2 paquete");
    expect(enSuUnidad(pollo, 30)).toBe("30 und");
  });

  it("sin factor queda en la unidad del POS", () => {
    expect(cantidadPedida({ cantidad: "2,5", justificacion: "" }, 1)).toBe(2.5);
    expect(cantidadPedida({ cantidad: "2,5", justificacion: "" }, 20)).toBe(50);
  });
});
