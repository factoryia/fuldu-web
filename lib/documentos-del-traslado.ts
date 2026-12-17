import { pideEnPresentacion } from "@/lib/consolidado-como-excel";
import type {
  ConsolidadoDelPedido,
  EstadoDelTraslado,
  PedidoDeAbastecimiento,
  TrasladoDelPedido,
} from "@/types";

/**
 * El traslado al POS de un pedido (reunion del 11 nov 2026; TRA-01 a TRA-06).
 * Aqui va lo que se prueba sin pantalla: que lineas lleva el traslado, en la
 * unidad del POS, y la hoja que el auxiliar usa para digitarlo alla mientras
 * Mezzi no escriba en el POS.
 */

export const ESTADO_DEL_TRASLADO: Record<
  EstadoDelTraslado,
  { texto: string; tono: "neutral" | "warning" | "success" }
> = {
  POR_CREAR: { texto: "Por crear en el POS", tono: "warning" },
  GUARDADO: { texto: "Guardado en el POS", tono: "neutral" },
  ALISTADO: { texto: "Alistado, sin enviar", tono: "warning" },
  ENVIADO: { texto: "Enviado", tono: "success" },
};

export interface LineaDelTraslado {
  productRef: string;
  /** El codigo del insumo en el POS; null si el maestro todavia no lo tiene emparejado. */
  codigo: string | null;
  productName: string;
  /** La unidad del POS; null cuando la cantidad se convirtio desde paquetes y el maestro no la dice. */
  unit: string | null;
  /** En la unidad del POS: lo despachado si ya se registro; si no, lo aprobado. */
  cantidad: number;
}

/** Lo que el maestro dice de cada insumo: viene en el consolidado del dia. */
export type MaestroDelDia = Pick<ConsolidadoDelPedido, "insumos"> | null;

/**
 * Lo que lleva el traslado, en el orden del POS (por codigo; al final, por
 * nombre, lo que no tiene codigo). Lo que compras dejo en cero o no salio no
 * va: el POS no traslada ceros.
 */
export function lineasDelTraslado(
  pedido: PedidoDeAbastecimiento,
  maestro: MaestroDelDia = null,
): LineaDelTraslado[] {
  const delMaestro = new Map(
    (maestro?.insumos ?? []).map((i) => [i.productRef, i]),
  );
  return pedido.lines
    .map((l) => {
      const m = delMaestro.get(l.productRef);
      // Lo que la sede pide en paquetes se traslada en la unidad del POS: paquetes x factor.
      const enPaquetes = !!m && pideEnPresentacion(m);
      const pedida = l.dispatched ?? l.approved ?? l.requested;
      return {
        productRef: l.productRef,
        codigo: l.productRef.startsWith("m:") ? null : l.productRef,
        productName: l.productName,
        unit: enPaquetes ? null : l.unit,
        cantidad: enPaquetes
          ? Math.round(pedida * m.factor! * 100) / 100
          : pedida,
      };
    })
    .filter((l) => l.cantidad > 0)
    .sort((a, b) =>
      a.codigo && b.codigo
        ? a.codigo.localeCompare(b.codigo, "es", { numeric: true })
        : a.codigo
          ? -1
          : b.codigo
            ? 1
            : a.productName.localeCompare(b.productName, "es"),
    );
}

const celda = (x: string | number) => {
  const t = String(x);
  return /[";\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
};

/** La hoja para digitar el traslado en el POS: origen, destino, nombre y cada insumo con su cantidad. */
export function hojaParaDigitar(
  pedido: PedidoDeAbastecimiento,
  traslado: Pick<TrasladoDelPedido, "name" | "posNumber">,
  maestro: MaestroDelDia = null,
): string {
  const filas: (string | number)[][] = [
    ["Traslado", traslado.name],
    ["Número en el POS", traslado.posNumber ?? ""],
    ["Origen", "Bodega"],
    ["Destino", pedido.sedeName],
    ["Pedido del", pedido.orderDate],
    [],
    ["Código POS", "Insumo", "Cantidad", "Unidad"],
    ...lineasDelTraslado(pedido, maestro).map((l) => [
      l.codigo ?? "sin código",
      l.productName,
      String(l.cantidad).replace(".", ","),
      l.unit ?? "",
    ]),
  ];
  // Con BOM y punto y coma: asi lo abre Excel en espanol sin danar tildes ni columnas.
  return "﻿" + filas.map((f) => f.map(celda).join(";")).join("\r\n");
}

/** "Falta: la tirilla firmada por el conductor y la planilla de calidad." */
export function textoDeLoQueFalta(falta: string[]): string | null {
  if (falta.length === 0) return null;
  const lista =
    falta.length === 1
      ? falta[0]!
      : `${falta.slice(0, -1).join(", ")} y ${falta[falta.length - 1]}`;
  return `Falta ${lista}.`;
}
