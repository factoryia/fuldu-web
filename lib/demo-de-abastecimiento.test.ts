import { describe, expect, it } from "vitest";

import { DemoDeAbastecimiento, pedidoSugeridoDeEjemplo, proximoDomingo } from "./demo-de-abastecimiento";

const HOY = "2026-10-24"; // sabado

describe("demostracion de abastecimiento", () => {
  it("el dia de pedido es el domingo siguiente", () => {
    expect(proximoDomingo(HOY)).toBe("2026-10-25");
    expect(proximoDomingo("2026-10-25")).toBe("2026-10-25");
    expect(proximoDomingo("2026-10-26")).toBe("2026-11-01");
  });

  it("lo sugerido nunca pasa de lo que deja el maximo y lo que se acaba va primero", () => {
    const p = pedidoSugeridoDeEjemplo("31", HOY)!;
    for (const i of p.insumos) expect(i.sugerido).toBeLessThanOrEqual(Math.ceil(i.tope ?? Infinity));
    expect(p.insumos[0].estado).toBe("PEDIR_YA");
    expect(p.cuantos.pedirYa + p.cuantos.pedir + p.cuantos.alcanza).toBe(p.insumos.length);
  });

  it("arranca con dos pedidos enviados y uno pasa del maximo con su justificacion", async () => {
    const demo = new DemoDeAbastecimiento(HOY);
    const lista = demo.resumenes();
    expect(lista.map((p) => p.status)).toEqual(["ENVIADO", "ENVIADO"]);
    expect(lista.reduce((t, p) => t + p.exceedingLines, 0)).toBe(1);
  });

  it("aprobar un pedido lo descuenta de la bodega y devolverlo lo saca del consolidado", async () => {
    const demo = new DemoDeAbastecimiento(HOY);
    const [a, b] = demo.resumenes();
    await demo.deControl.decidirPedido("d", a.id, true);
    const despachado = demo.bodegaDespuesDeDespachar().reduce((t, f) => t + f.despachado, 0);
    expect(despachado).toBeGreaterThan(0);

    const sinDevolver = await demo.deControl.consolidado("d", demo.fecha);
    const devuelto = await demo.deControl.decidirPedido("d", b.id, false, "Faltan datos");
    expect(devuelto.ok).toBe(true);
    const conDevuelto = await demo.deControl.consolidado("d", demo.fecha);
    expect(sinDevolver.ok && conDevuelto.ok && conDevuelto.datos.sedes.length).toBe(1);
  });

  it("devolver sin motivo no se deja", async () => {
    const demo = new DemoDeAbastecimiento(HOY);
    const r = await demo.deControl.decidirPedido("d", demo.resumenes()[0].id, false, "  ");
    expect(r.ok).toBe(false);
  });

  it("el pedido que envia la sede aparece en Control y marca lo que pasa del maximo", async () => {
    const demo = new DemoDeAbastecimiento(HOY);
    const s = pedidoSugeridoDeEjemplo("31", HOY)!;
    const i = s.insumos[0];
    const r = await demo.deSede.enviarPedido("d", {
      sede: "31",
      sedeName: s.sede,
      orderDate: s.fechaPedido,
      dataUntil: s.existenciaAl,
      note: null,
      lines: [
        { productRef: i.productRef, productName: i.nombre, unit: i.unidad, onHand: i.existencia, suggested: i.sugerido, requested: (i.tope ?? 0) + 10, justification: "Evento" },
      ],
    });
    expect(r.ok && r.datos.exceedingLines).toBe(1);
    expect(demo.resumenes()).toHaveLength(3);
  });

  it("ABA-11 y ABA-12: compras aprueba con otra cantidad y la bodega despacha menos; la bodega descuenta lo despachado", async () => {
    const demo = new DemoDeAbastecimiento(HOY);
    const [, chipichape] = demo.resumenes();
    const p = (await demo.deControl.verPedido("d", chipichape!.id)) as { ok: true; datos: { lines: { productRef: string; requested: number }[] } };
    const linea = p.datos.lines[0]!;

    const aprobado = await demo.deControl.decidirPedido("d", chipichape!.id, true, undefined, [
      { productRef: linea.productRef, approved: linea.requested + 5, note: "temporada" },
    ]);
    expect(aprobado.ok && aprobado.datos.lines[0]!.approved).toBe(linea.requested + 5);

    const despachado = await demo.deControl.despacharPedido("d", chipichape!.id, [
      { productRef: linea.productRef, dispatched: 1 },
    ]);
    expect(despachado.ok && despachado.datos.status).toBe("ALISTADO");
    const fila = demo.bodegaDespuesDeDespachar().find((f) => f.ref === linea.productRef)!;
    expect(fila.despachado).toBe(1);
  });
});
