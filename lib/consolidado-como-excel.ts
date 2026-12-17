import type { ConsolidadoDelPedido } from "@/types";

type Insumo = ConsolidadoDelPedido["insumos"][number];

/** Lo que va en las tres columnas del Excel para una cantidad pedida, con su unidad. */
export interface Columnas {
  compras: number;
  unidadCompras: string | null;
  bodega: number | null;
  trasladable: number;
}

const redondo = (n: number) => Math.round(n * 100) / 100;

/**
 * Si la sede pide este insumo ya en la presentacion en que se compra y se
 * guarda en bodega (paquetes), y no en la unidad del POS. Pasa con lo que no se
 * calcula del kardex: los minimos y maximos de lo manual y lo de frecuencia
 * estan en paquetes ("Cajas x 100: minimo 1, maximo 2"), y el Excel lo dice
 * con Compras = pedido y Trasladable = pedido x factor (V259). Lo de kardex
 * llega en la unidad del POS porque sale de lo que se vendio.
 */
export function pideEnPresentacion(
  i: Pick<Insumo, "modalidad" | "compraEnBodega" | "factor">,
): boolean {
  return (
    !!i.modalidad &&
    i.modalidad !== "KARDEX" &&
    i.compraEnBodega === true &&
    !!i.factor &&
    i.factor > 0
  );
}

/**
 * Como el Excel «21-09-26 Cosolidador» (V259). Lo que se calcula del kardex
 * llega en la unidad del POS, que es la trasladable: Bodega = trasladable /
 * factor, redondeado ARRIBA: la bodega no alista cuartos de paquete (Camilo,
 * 11 nov 2026). Compras = esos paquetes si se compra en la presentacion de
 * bodega (papas), o las unidades si se compra por unidad (solomito) o si no se
 * sabe. Sin factor, Compras muestra las unidades y Bodega va vacia.
 *
 * Lo que la sede pide ya en paquetes ({@link pideEnPresentacion}) va al reves:
 * Compras = Bodega = lo pedido, y Trasladable = lo pedido x factor.
 */
export function columnas(
  i: Pick<Insumo, "factor" | "compraEnBodega" | "unidadCompra" | "unit" | "modalidad">,
  pedido: number,
): Columnas {
  if (pideEnPresentacion(i)) {
    return {
      compras: redondo(pedido),
      unidadCompras: i.unidadCompra ?? i.unit,
      bodega: redondo(pedido),
      trasladable: redondo(pedido * i.factor!),
    };
  }
  const trasladable = pedido;
  const factor = i.factor && i.factor > 0 ? i.factor : null;
  const bodega = factor ? Math.ceil(trasladable / factor - 1e-9) : null;
  const enBodega = bodega !== null && i.compraEnBodega === true;
  return {
    compras: enBodega ? bodega : redondo(trasladable),
    unidadCompras: enBodega ? i.unidadCompra ?? null : i.compraEnBodega === false ? i.unidadCompra ?? i.unit : i.unit,
    bodega,
    trasladable: redondo(trasladable),
  };
}

/** El total de un insumo: la suma de lo que se alista para cada sede (paquetes enteros por sede). */
export function columnasDelTotal(
  i: Pick<Insumo, "factor" | "compraEnBodega" | "unidadCompra" | "unit" | "porSede" | "modalidad">,
  sedes?: Set<string>,
): Columnas {
  const partes = i.porSede.filter((x) => !sedes || sedes.has(x.sede)).map((x) => columnas(i, x.requested));
  const base = columnas(i, 0);
  return {
    compras: redondo(partes.reduce((t, c) => t + c.compras, 0)),
    unidadCompras: base.unidadCompras,
    bodega: base.bodega === null ? null : partes.reduce((t, c) => t + (c.bodega ?? 0), 0),
    trasladable: redondo(partes.reduce((t, c) => t + c.trasladable, 0)),
  };
}

/** Los insumos por seccion, en el orden en que llegan (el del maestro). */
export function porSeccion<T extends Pick<Insumo, "seccion">>(insumos: T[]): { seccion: string; insumos: T[] }[] {
  const grupos: { seccion: string; insumos: T[] }[] = [];
  for (const i of insumos) {
    const s = i.seccion?.trim() || "Sin sección en el maestro";
    const ultimo = grupos[grupos.length - 1];
    if (ultimo && ultimo.seccion === s) ultimo.insumos.push(i);
    else grupos.push({ seccion: s, insumos: [i] });
  }
  return grupos;
}

export const numeroCorto = (n: number | null) =>
  n === null ? "" : Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/0+$/, "").replace(".", ",");

const celda = (v: string) => (/[;"\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

/**
 * El consolidado en CSV con la forma del Excel: una fila con las sedes, otra
 * con Compras | unidad | Bodega | unidad | Trasladable por sede, y las
 * secciones como filas propias. Con punto y coma y BOM para que Excel lo abra
 * con tildes.
 */
export function aCsv(
  sedes: { sede: string; sedeName: string }[],
  insumos: Insumo[],
): string {
  const filas: string[][] = [];
  filas.push(["", ...sedes.flatMap((s) => [s.sedeName, "", "", "", ""]), "TOTAL", "", "", "", ""]);
  filas.push(["Insumo", ...[...sedes, { sede: "", sedeName: "" }].flatMap(() => ["Compras", "", "Bodega", "", "Trasladable"])]);
  for (const g of porSeccion(insumos)) {
    filas.push([g.seccion.toUpperCase()]);
    for (const i of g.insumos) {
      const por = new Map(i.porSede.map((x) => [x.sede, x.requested]));
      const bloque = (c: Columnas | null) =>
        c === null ? ["", "", "", "", ""]
          : [numeroCorto(c.compras), c.unidadCompras ?? "", numeroCorto(c.bodega),
            c.bodega === null ? "" : i.unidadBodega ?? "", numeroCorto(c.trasladable)];
      filas.push([i.productName,
        ...sedes.flatMap((s) => bloque(por.has(s.sede) ? columnas(i, por.get(s.sede)!) : null)),
        ...bloque(columnasDelTotal(i, new Set(sedes.map((s) => s.sede))))]);
    }
  }
  return "﻿" + filas.map((f) => f.map(celda).join(";")).join("\n");
}
