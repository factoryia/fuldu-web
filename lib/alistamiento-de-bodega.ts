import { pideEnPresentacion } from "@/lib/consolidado-como-excel";
import { repartir } from "@/lib/pedido-de-abastecimiento";
import type { ConsolidadoDelPedido, PedidoDeAbastecimiento } from "@/types";

/**
 * La bodega alista lo que compras aprobo (mockup 4, 12 nov 2026): una fila por
 * insumo con lo que sale para cada sede, en la presentacion en que la bodega
 * lo guarda (bolsas, paquetes) cuando el maestro la tiene. Al registrar el
 * despacho todo vuelve a la unidad en que pidio la sede, que es la del pedido.
 */

export interface FilaDeAlistamiento {
  productRef: string;
  productName: string;
  /** La unidad del POS. */
  unit: string | null;
  seccion: string;
  unidadBodega: string | null;
  /** Cuantas unidades del POS trae una presentacion de bodega; null si el maestro no lo dice. */
  factor: number | null;
  /**
   * La sede ya lo pide en la presentacion de bodega (paquetes), no en la unidad
   * del POS: se alista el mismo numero y el factor solo sirve para el traslado.
   */
  enPresentacion: boolean;
  /** Lo aprobado para cada sede, en la unidad en que lo pidio. */
  porSede: { pedidoId: string; sede: string; aprobado: number }[];
}

export const SIN_SECCION = "Sin sección";

export const claveDeSalida = (pedidoId: string, productRef: string) =>
  `${pedidoId}:${productRef}`;

/** Las filas del alistamiento, en el orden del maestro. Lo aprobado en cero para todas las sedes no se alista. */
export function filasDeAlistamiento(
  pedidos: PedidoDeAbastecimiento[],
  maestro: ConsolidadoDelPedido | null,
): FilaDeAlistamiento[] {
  const delMaestro = new Map(
    (maestro?.insumos ?? []).map((i, orden) => [i.productRef, { i, orden }]),
  );
  const filas = new Map<string, FilaDeAlistamiento & { orden: number }>();
  for (const p of pedidos) {
    for (const l of p.lines) {
      let f = filas.get(l.productRef);
      if (!f) {
        const m = delMaestro.get(l.productRef);
        const factor = m?.i.factor && m.i.factor > 0 ? m.i.factor : null;
        f = {
          productRef: l.productRef,
          productName: l.productName,
          unit: l.unit,
          seccion: m?.i.seccion?.trim() || SIN_SECCION,
          unidadBodega: factor ? (m?.i.unidadBodega ?? null) : null,
          factor,
          enPresentacion: !!m && pideEnPresentacion(m.i),
          porSede: [],
          orden: m?.orden ?? Number.MAX_SAFE_INTEGER,
        };
        filas.set(l.productRef, f);
      }
      f.porSede.push({
        pedidoId: p.id,
        sede: p.sede,
        aprobado: l.approved ?? l.requested,
      });
    }
  }
  return [...filas.values()]
    .filter((f) => f.porSede.some((x) => x.aprobado > 0))
    .sort((a, b) => a.orden - b.orden)
    .map((f): FilaDeAlistamiento => ({
      productRef: f.productRef,
      productName: f.productName,
      unit: f.unit,
      seccion: f.seccion,
      unidadBodega: f.unidadBodega,
      factor: f.factor,
      enPresentacion: f.enPresentacion,
      porSede: f.porSede,
    }));
}

/** Cuantas unidades de las que pide la sede trae lo que la bodega alista; null = una por una. */
const factorDe = (f: FilaDeAlistamiento) =>
  f.factor && !f.enPresentacion ? f.factor : null;

/** De lo que pidio la sede a lo que la bodega alista: presentaciones enteras, hacia arriba. */
export const enPresentacion = (f: FilaDeAlistamiento, pedido: number) => {
  const factor = factorDe(f);
  return factor ? Math.ceil(pedido / factor - 1e-9) : pedido;
};

/**
 * De lo alistado a la unidad en que pidio la sede, que es en la que se guarda
 * el despacho: lo despachado se compara con lo aprobado, en la misma unidad.
 */
export const enUnidadDelPedido = (f: FilaDeAlistamiento, alistado: number) => {
  const factor = factorDe(f);
  return factor ? Math.round(alistado * factor * 100) / 100 : alistado;
};

/** "bolsa de 10 porciones", o la unidad del POS si el maestro no dice como se guarda. */
export function presentacionDe(f: FilaDeAlistamiento): string {
  const unidad = (f.unit ?? "").toLowerCase();
  // Lo que ya se pide en paquetes: el paquete, sin repetir la unidad de la sede.
  if (f.enPresentacion && f.unidadBodega)
    return `${f.unidadBodega.toLowerCase()} de ${String(f.factor).replace(".", ",")}`;
  if (f.factor && f.unidadBodega)
    return `${f.unidadBodega.toLowerCase()} de ${String(f.factor).replace(".", ",")} ${unidad}`.trim();
  return unidad;
}

export interface Salida {
  /** Lo que sale para cada sede, en el orden de porSede, en la presentacion de bodega. */
  porSede: number[];
  /** Lo pedido y lo que hay, en la misma presentacion; hay es null si no se sabe. */
  pedido: number;
  hay: number | null;
  /** La bodega no alcanza: hay que escribir lo que de verdad sale. */
  falta: boolean;
}

/**
 * Lo que sale de un insumo si nadie lo cambia: lo aprobado, o el reparto
 * (ABA-14) de lo que hay cuando la bodega no alcanza.
 */
export function salidaDe(
  f: FilaDeAlistamiento,
  enBodega: number | undefined,
): Salida {
  const pedidos = f.porSede.map((x) => enPresentacion(f, x.aprobado));
  const pedido = pedidos.reduce((t, x) => t + x, 0);
  if (enBodega === undefined)
    return { porSede: pedidos, pedido, hay: null, falta: false };
  const disponible = Math.max(0, enBodega);
  // Lo que hay en bodega viene del POS, en su unidad: aqui si cuenta el factor.
  const hay = f.factor
    ? Math.floor(disponible / f.factor + 1e-9)
    : disponible;
  const falta = pedido > hay;
  return {
    porSede: falta ? repartir(hay, pedidos) : pedidos,
    pedido,
    hay,
    falta,
  };
}

/** Lo que se le manda al servidor al registrar el despacho de un pedido, en la unidad en que pidio la sede. */
export function despachoDe(
  pedido: PedidoDeAbastecimiento,
  filas: FilaDeAlistamiento[],
  sale: (clave: string) => number,
): { productRef: string; dispatched: number }[] {
  const fila = new Map(filas.map((f) => [f.productRef, f]));
  return pedido.lines.map((l) => {
    const f = fila.get(l.productRef);
    return {
      productRef: l.productRef,
      // Lo que compras dejo en cero no se alista: sale cero.
      dispatched: f
        ? enUnidadDelPedido(f, sale(claveDeSalida(pedido.id, l.productRef)))
        : 0,
    };
  });
}
