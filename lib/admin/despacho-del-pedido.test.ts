import { describe, expect, it } from "vitest";

import {
  asignadoEn,
  borradorDe,
  decisionDe,
  problemasDelBorrador,
  type DespachoDelPedido,
} from "./despacho-del-pedido";

function despacho(parcial: Partial<DespachoDelPedido> = {}): DespachoDelPedido {
  return {
    orderId: "o1",
    operando: true,
    modalidad: "ANTICIPADO",
    estado: "RECOMENDADA",
    version: 3,
    destino: "Villavicencio, Meta",
    regla: "Villavicencio, Meta",
    politica: "CONSOLIDAR_PRIMERO",
    cobertura: "COMPLETA",
    explicacion: null,
    generadaEn: null,
    confirmadaEn: null,
    preparacionEn: null,
    despachadaEn: null,
    conFaltantes: false,
    incidencia: null,
    devolucionPendiente: false,
    variasUbicaciones: true,
    dividirUnidades: true,
    productos: [
      {
        producto: "shampoo",
        titulo: "Shampoo",
        sku: "SH",
        solicitado: 5,
        asignado: 5,
        pendiente: 0,
        motivo: null,
        kit: false,
        tomas: [{ ubicacion: "principal", nombre: "Principal", cantidad: 5 }],
        existencias: [
          { ubicacion: "principal", nombre: "Principal", cantidad: 6, elegible: true },
          { ubicacion: "bodega", nombre: "Bodega", cantidad: 2, elegible: true },
          { ubicacion: "cerrada", nombre: "Cerrada", cantidad: 9, elegible: false },
        ],
      },
    ],
    porUbicacion: [],
    ubicaciones: [],
    lucia: {
      conectado: false,
      estado: "SIN_LUCIA",
      momento: null,
      sucursal: null,
      bloqueo: null,
      consecutivo: null,
      error: null,
      anulacionPendiente: false,
      aviso: null,
      manual: false,
    },
    financiero: "PENDIENTE_DE_PAGO",
    unidadesAseguradas: false,
    sugerenciaDeModalidad: null,
    acciones: ["MODIFICAR", "CONFIRMAR"],
    ...parcial,
  };
}

describe("borrador de la asignacion", () => {
  it("parte de la recomendacion y manda solo las ubicaciones con unidades", () => {
    const d = despacho();
    const b = borradorDe(d);
    expect(asignadoEn(b, "shampoo")).toBe(5);
    b.shampoo = { principal: 3, bodega: 2, cerrada: 0 };
    expect(decisionDe(d, b, true)).toEqual({
      version: 3,
      confirm: true,
      lines: [
        {
          productId: "shampoo",
          takes: [
            { locationId: "principal", quantity: 3 },
            { locationId: "bodega", quantity: 2 },
          ],
        },
      ],
    });
    expect(problemasDelBorrador(d, b)).toEqual([]);
  });

  it("avisa lo que el backend rechazaria: mas de lo pedido, mas de lo que hay, ubicacion cerrada y division", () => {
    const d = despacho({ dividirUnidades: false });
    const b = { shampoo: { principal: 4, bodega: 3, cerrada: 1 } };
    const problemas = problemasDelBorrador(d, b);
    expect(problemas.some((p) => p.includes("asignas 8"))).toBe(true);
    expect(problemas.some((p) => p.includes("solo hay 2"))).toBe(true);
    expect(problemas.some((p) => p.includes("no despacha"))).toBe(true);
    expect(problemas.some((p) => p.includes("repartir"))).toBe(true);
  });

  it("con las unidades ya aseguradas no compara con las existencias (las suyas estan afuera)", () => {
    const d = despacho({ unidadesAseguradas: true });
    expect(problemasDelBorrador(d, { shampoo: { bodega: 5 } })).toEqual([]);
  });
});
