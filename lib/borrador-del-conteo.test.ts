import { beforeEach, describe, expect, it } from "vitest";

import {
  borrarBorrador,
  conBorrador,
  guardarBorrador,
  leerBorrador,
} from "./borrador-del-conteo";
import type { InsumoDelPedido, PedidoSugerido } from "@/types";

const insumo = (ref: string, modalidad: "MANUAL" | "KARDEX"): InsumoDelPedido =>
  ({
    productRef: ref,
    nombre: ref,
    unidad: "Kilo",
    modalidad,
    existencia: 0,
    necesitaSemana: 0,
    sugerido: 0,
    minimo: 2,
    maximo: 10,
  }) as unknown as InsumoDelPedido;

const pedido = {
  idalmacen: "7",
  fechaPedido: "2026-11-29",
  insumos: [insumo("sal", "MANUAL"), insumo("ajo", "MANUAL"), insumo("pollo", "KARDEX")],
} as unknown as PedidoSugerido;

const vacias = {
  sal: { cantidad: "", justificacion: "" },
  ajo: { cantidad: "", justificacion: "" },
  pollo: { cantidad: "", justificacion: "" },
};

describe("borrador del conteo (25 nov 2026)", () => {
  beforeEach(() => localStorage.clear());

  it("guarda solo lo contado y lo devuelve", () => {
    guardarBorrador("k", { ...vacias, sal: { cantidad: "", justificacion: "", contado: "1" } });
    expect(leerBorrador("k")).toEqual({ sal: "1" });
  });

  it("un conteo de más de un día ya no vuelve", () => {
    const ayer = Date.now() - 25 * 60 * 60 * 1000;
    guardarBorrador("k", { sal: { cantidad: "", justificacion: "", contado: "1" } }, ayer);
    expect(leerBorrador("k")).toEqual({});
  });

  it("sin conteos, o al borrarlo, no queda nada; lo dañado se ignora", () => {
    guardarBorrador("k", { sal: { cantidad: "", justificacion: "", contado: "1" } });
    guardarBorrador("k", vacias);
    expect(localStorage.getItem("k")).toBeNull();
    guardarBorrador("k", { sal: { cantidad: "", justificacion: "", contado: "1" } });
    borrarBorrador("k");
    expect(leerBorrador("k")).toEqual({});
    localStorage.setItem("k", "{no es json");
    expect(leerBorrador("k")).toEqual({});
  });

  it("al recuperar, lo contado entra solo en los manuales y lo pedido sigue a lo sugerido", () => {
    const r = conBorrador(pedido, vacias, { sal: "1", pollo: "3", otro: "9" });
    expect(r.recuperados).toBe(1);
    // Con 1 (bajo el mínimo de 2) se sugiere hasta el máximo de 10.
    expect(r.ediciones.sal).toMatchObject({ contado: "1", cantidad: "9" });
    expect(r.ediciones.ajo.contado).toBeUndefined();
    expect(r.ediciones.pollo.contado).toBeUndefined();
  });
});
