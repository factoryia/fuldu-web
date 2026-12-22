import type { RecepcionDeProveedor } from "@/types";

/**
 * La compra a proveedor para digitar en el POS (spec recepcion-de-proveedor.md,
 * REC-13). Mientras Mezzi no escriba en el POS, el auxiliar digita la compra
 * alla con esta hoja y registra aqui el numero de la entrada (REC-14), igual
 * que en los traslados (TRA-01 a TRA-06).
 */

export interface LineaDeLaCompra {
  /** El codigo del insumo en el POS; null cuando el maestro lo empareja por nombre. */
  codigo: string | null;
  insumo: string;
  /** En la unidad del POS. */
  cantidad: number;
  unidad: string | null;
  /** El costo de una unidad del POS. */
  costoUnitario: number | null;
  /** Lo que vale la linea en la factura: cantidad de la factura por su precio. */
  total: number | null;
}

/**
 * El prefijo y el numero de la factura, como los pide el POS por separado:
 * "FE-1234" -> FE y 1234; "SETP990000123" -> SETP y 990000123. Sin letras al
 * principio, todo es numero.
 */
export function prefijoYNumero(factura: string | null): { prefijo: string; numero: string } {
  const t = (factura ?? "").trim();
  const m = /^([A-Za-zÑñ]+)[\s\-_./#]*(\d[\s\S]*)$/.exec(t);
  return m ? { prefijo: m[1]!.toUpperCase(), numero: m[2]!.trim() } : { prefijo: "", numero: t };
}

/** Lo que entra a la compra del POS, en el orden de la factura. Una linea sin cantidad en el POS no va. */
export function lineasDeLaCompra(r: RecepcionDeProveedor): LineaDeLaCompra[] {
  return [...r.lines]
    .sort((a, b) => a.position - b.position)
    .filter((l) => l.posQuantity != null && l.posQuantity > 0)
    .map((l) => ({
      codigo: l.posCode,
      insumo: l.itemName ?? l.readDescription ?? "(sin insumo)",
      cantidad: l.posQuantity!,
      unidad: l.posUnit,
      costoUnitario: l.posUnitCost,
      total:
        l.quantity != null && l.unitPrice != null
          ? Math.round(l.quantity * l.unitPrice * 100) / 100
          : null,
    }));
}

/** El total de la factura: la suma de sus lineas. */
export function totalDeLaCompra(lineas: LineaDeLaCompra[]): number {
  return Math.round(lineas.reduce((s, l) => s + (l.total ?? 0), 0) * 100) / 100;
}

/** "2026-12-09" -> "09/12/2026"; un instante, en la fecha de Colombia. */
export function fechaParaElPos(valor: string | null): string {
  if (!valor) return "";
  const soloFecha = /^(\d{4})-(\d{2})-(\d{2})$/.exec(valor);
  if (soloFecha) return `${soloFecha[3]}/${soloFecha[2]}/${soloFecha[1]}`;
  const partes = new Intl.DateTimeFormat("es-CO", {
    timeZone: "America/Bogota",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).formatToParts(new Date(valor));
  const de = (t: string) => partes.find((p) => p.type === t)?.value ?? "";
  return `${de("day")}/${de("month")}/${de("year")}`;
}

const cifra = (n: number | null) => (n == null ? "" : String(n).replace(".", ","));

const celda = (x: string | number) => {
  const t = String(x);
  return /[";\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
};

/**
 * La hoja para digitar la compra en el POS (REC-13): proveedor (tercero),
 * prefijo y numero de la factura, fechas de factura y de ingreso, sede
 * (almacen) y cada insumo con su codigo, cantidad en la unidad del POS y costo
 * unitario. Las notas credito se descuentan cuando existan (REC-09 a REC-11).
 */
export function hojaDeLaCompra(r: RecepcionDeProveedor): string {
  const { prefijo, numero } = prefijoYNumero(r.invoiceNumber);
  const lineas = lineasDeLaCompra(r);
  const filas: (string | number)[][] = [
    ["Compra a proveedor"],
    ["Proveedor", r.supplier?.name ?? r.readSupplier ?? ""],
    ["NIT", r.supplier?.nit ?? r.readNit ?? ""],
    ["Tercero en el POS", r.supplier?.posCode ?? "sin código: búscalo por NIT"],
    ["Prefijo de la factura", prefijo],
    ["Número de la factura", numero],
    ["Fecha de la factura", fechaParaElPos(r.invoiceDate)],
    ["Fecha de ingreso", fechaParaElPos(r.receivedAt)],
    ["Sede (almacén)", `${r.sede} ${r.sedeName}`],
    ["Notas crédito", "ninguna"],
    [],
    ["Código POS", "Insumo", "Cantidad", "Unidad", "Costo unitario", "Total"],
    ...lineas.map((l) => [
      l.codigo ?? "por nombre",
      l.insumo,
      cifra(l.cantidad),
      l.unidad ?? "",
      cifra(l.costoUnitario),
      cifra(l.total),
    ]),
    [],
    ["", "Total de la factura", "", "", "", cifra(totalDeLaCompra(lineas))],
  ];
  // Con BOM y punto y coma: asi lo abre Excel en espanol sin danar tildes ni columnas.
  return "\uFEFF" + filas.map((f) => f.map(celda).join(";")).join("\r\n");
}

/** compra-FC-1020-fruver-la-cosecha.csv */
export function nombreDeLaHoja(r: RecepcionDeProveedor): string {
  const limpio = (t: string) =>
    t
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-+|-+$)/g, "");
  const partes = ["compra", limpio(r.invoiceNumber ?? "sin-numero"), limpio(r.supplier?.name ?? "")].filter(Boolean);
  return `${partes.join("-")}.csv`;
}
