import type { AjusteDeLinea } from "@/lib/api";
import { repartir } from "@/lib/pedido-de-abastecimiento";
import type {
  ConsolidadoDelPedido,
  LineaDelPedido,
  PedidoDeAbastecimiento,
} from "@/types";

/**
 * Compras aprueba por despacho (mockup 3, 12 nov 2026): elige las sedes que
 * salen juntas, decide lo que se salio de lo normal y aprueba todo de una vez.
 * Aqui va lo que se puede probar sin pantalla: que es una alerta, que se le
 * manda al servidor por cada sede y como queda el consolidado con lo decidido.
 */

export type MotivoDeAlerta =
  | "fuera-de-fecha"
  | "maximo"
  | "sugerido"
  | "minimo"
  | "habitual";

export interface AlertaPorDecidir {
  /** pedido + insumo: identifica la linea entre todas las sedes. */
  clave: string;
  pedidoId: string;
  sede: string;
  sedeName: string;
  productRef: string;
  productName: string;
  unit: string | null;
  motivo: MotivoDeAlerta;
  requested: number;
  /** Contra que se compara lo pedido: el maximo, lo sugerido, el minimo o lo que suele pedir. */
  referencia: number;
  /** La cantidad que compras puede dejar de un toque; null si no hay una distinta de lo pedido. */
  alternativa: number | null;
  usual: number | null;
  justification: string | null;
  /** ABA-18: el dia en que le tocaba, si es de frecuencia y se pidio antes. */
  nextDelivery: string | null;
}

/** Lo que compras aprueba de una linea cuando no es lo que pidio la sede. */
export interface Decision {
  cantidad: number;
  nota?: string | null;
}

export type Decisiones = Record<string, Decision>;

export const claveDe = (pedidoId: string, productRef: string) =>
  `${pedidoId}:${productRef}`;

function motivoDe(l: LineaDelPedido): MotivoDeAlerta | null {
  if (l.offSchedule) return "fuera-de-fecha";
  if (l.exceedsMax) return "maximo";
  if (l.belowMinimum) return "minimo";
  if (l.exceedsSuggested) return "sugerido";
  if (l.usualAlert) return "habitual";
  return null;
}

/**
 * Las lineas de un pedido que compras tiene que mirar: las mismas que el
 * servidor ya marca (pasa del maximo, queda bajo el minimo, se aleja de lo
 * sugerido o de lo que la sede suele pedir). No se inventa ninguna regla.
 */
export function alertasDe(pedido: PedidoDeAbastecimiento): AlertaPorDecidir[] {
  return pedido.lines.flatMap((l) => {
    const motivo = motivoDe(l);
    if (!motivo) return [];
    const usual = l.usual === null ? null : Math.round(l.usual);
    const referencia =
      motivo === "maximo"
        ? (l.maxAllowed ?? l.suggested)
        : motivo === "minimo"
          ? (l.minimum ?? l.suggested)
          : motivo === "habitual"
            ? (usual ?? l.suggested)
            : l.suggested;
    const candidata =
      motivo === "fuera-de-fecha"
        ? 0
        : motivo === "maximo"
        ? (l.maxAllowed ?? l.suggested)
        : motivo === "habitual"
          ? (usual ?? l.suggested)
          : l.suggested;
    return [
      {
        clave: claveDe(pedido.id, l.productRef),
        pedidoId: pedido.id,
        sede: pedido.sede,
        sedeName: pedido.sedeName,
        productRef: l.productRef,
        productName: l.productName,
        unit: l.unit,
        motivo,
        requested: l.requested,
        referencia,
        alternativa: candidata !== l.requested ? candidata : null,
        usual,
        justification: l.justification?.trim() || null,
        nextDelivery: l.nextDelivery ?? null,
      },
    ];
  });
}

const n = (x: number) =>
  Number.isInteger(x) ? String(x) : x.toFixed(2).replace(/0+$/, "").replace(".", ",");

const diaLargo = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString("es-CO", {
    weekday: "long",
    day: "numeric",
    month: "short",
  });

/** "Unicentro · Solomito: pide 50, sugerido 20". */
export function tituloDeLaAlerta(a: AlertaPorDecidir): string {
  if (a.motivo === "fuera-de-fecha")
    return `${a.sedeName} · ${a.productName} fuera de su fecha`;
  const contra =
    a.motivo === "maximo"
      ? `máximo ${n(a.referencia)}`
      : a.motivo === "minimo"
        ? `queda bajo su mínimo de ${n(a.referencia)}`
        : a.motivo === "habitual"
          ? `suele pedir ${n(a.referencia)}`
          : `sugerido ${n(a.referencia)}`;
  return `${a.sedeName} · ${a.productName}: pide ${n(a.requested)}, ${contra}`;
}

/** "Suele pedir 22. Razón de la sede: evento el sábado." */
export function detalleDeLaAlerta(a: AlertaPorDecidir): string {
  const partes: string[] = [];
  if (a.motivo === "fuera-de-fecha" && a.nextDelivery)
    partes.push(`Le toca el ${diaLargo(a.nextDelivery)}.`);
  if (a.usual !== null && a.motivo !== "habitual" && a.motivo !== "fuera-de-fecha")
    partes.push(`Suele pedir ${n(a.usual)}.`);
  partes.push(
    a.justification
      ? `Razón de la sede: ${a.justification}`
      : "La sede no escribió una razón.",
  );
  return partes.join(" ");
}

/** Lo que se le manda al servidor al aprobar un pedido: solo las lineas que cambian. */
export function ajustesDe(
  pedido: PedidoDeAbastecimiento,
  decisiones: Decisiones,
): AjusteDeLinea[] {
  return pedido.lines.flatMap((l) => {
    const d = decisiones[claveDe(pedido.id, l.productRef)];
    if (!d || d.cantidad === l.requested) return [];
    return [
      {
        productRef: l.productRef,
        approved: d.cantidad,
        note: d.nota?.trim() || null,
      },
    ];
  });
}

type Insumo = ConsolidadoDelPedido["insumos"][number];

/**
 * El consolidado de las sedes elegidas, con lo que compras ya decidio en lugar
 * de lo que pidio la sede. Quita los insumos que nadie pide.
 */
export function consolidadoDelDespacho(
  consolidado: ConsolidadoDelPedido,
  elegidas: Set<string>,
  decisiones: Decisiones,
): Insumo[] {
  const pedidoDe = new Map(consolidado.sedes.map((s) => [s.sede, s.pedidoId]));
  return consolidado.insumos.flatMap((i) => {
    // Lo que compras dejo en cero se sigue viendo: es una decision, no un insumo que nadie pidio.
    let decidido = false;
    const porSede = i.porSede
      .filter((x) => elegidas.has(x.sede))
      .map((x) => {
        const d = decisiones[claveDe(pedidoDe.get(x.sede) ?? "", i.productRef)];
        if (!d) return x;
        decidido = true;
        return { ...x, requested: d.cantidad };
      });
    const total = porSede.reduce((t, x) => t + x.requested, 0);
    return total > 0 || decidido ? [{ ...i, porSede, total }] : [];
  });
}

export interface Reparto {
  productRef: string;
  productName: string;
  /** Lo que le toca a cada sede que todavia se puede ajustar. */
  partes: { sede: string; sedeName: string; pedidoId: string; cantidad: number }[];
}

/**
 * Cuando la bodega no alcanza (ABA-14): cuanto le toca a cada sede. Lo de las
 * sedes ya aprobadas o despachadas no se toca: se reparte lo que queda entre
 * las que estan por aprobar. Null si alcanza o si no hay a quien ajustar.
 */
export function repartoDe(
  insumo: Insumo,
  enBodega: number | undefined,
  porAprobar: Map<string, string>,
): Reparto | null {
  if (enBodega === undefined) return null;
  const hay = Math.max(0, enBodega);
  if (insumo.total <= hay) return null;
  const ajustables = insumo.porSede.filter(
    (x) => porAprobar.has(x.sede) && x.requested > 0,
  );
  if (ajustables.length === 0) return null;
  const fijo = insumo.porSede
    .filter((x) => !porAprobar.has(x.sede))
    .reduce((t, x) => t + x.requested, 0);
  const cantidades = repartir(
    Math.max(0, hay - fijo),
    ajustables.map((x) => x.requested),
  );
  return {
    productRef: insumo.productRef,
    productName: insumo.productName,
    partes: ajustables.map((x, k) => ({
      sede: x.sede,
      sedeName: x.sedeName,
      pedidoId: porAprobar.get(x.sede)!,
      cantidad: cantidades[k] ?? 0,
    })),
  };
}

/** "Florida 24 y Unicentro 40". */
export function textoDelReparto(r: Reparto): string {
  const partes = r.partes.map((p) => `${p.sedeName} ${n(p.cantidad)}`);
  return partes.length <= 1
    ? partes.join("")
    : `${partes.slice(0, -1).join(", ")} y ${partes[partes.length - 1]}`;
}
