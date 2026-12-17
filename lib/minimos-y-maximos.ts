import type { ProductoDeInventario } from "@/types";

/**
 * Minimos y maximos de inventario (Al Carbon, 21 de octubre de 2026).
 *
 * La regla de siempre: cuando lo que hay llega al minimo, se pide hasta el
 * maximo. Lo que hay es el saldo del kardex al cierre de la semana; si el
 * kardex no tiene ese producto, lo que dice el POS.
 */

export interface Limite {
  min: number | null;
  max: number | null;
  /** Si la sede pide este insumo (ABA-06); sin decir, si. */
  habilitado?: boolean;
  /** Si lo que hay se cuenta a mano en la sede (salsas, desechables; ABA-07). */
  contado?: boolean;
}

export type EstadoDeStock = "pedir" | "ok" | "sobra" | "sin-limites";

/** Lo que hay: el kardex manda; si no lo tiene, el POS. */
export function existencia(p: ProductoDeInventario): number | null {
  return p.kardex_saldo ?? p.existencia_pos;
}

export function evaluar(
  p: ProductoDeInventario,
  limite: Limite | undefined,
): { estado: EstadoDeStock; pedir: number } {
  const min = limite?.min ?? null;
  const max = limite?.max ?? null;
  if (min === null && max === null) return { estado: "sin-limites", pedir: 0 };
  const hay = Math.max(0, existencia(p) ?? 0);
  if (max !== null && hay > max) return { estado: "sobra", pedir: 0 };
  // Sin minimo, el maximo hace de los dos: se pide cuando no se llega a el.
  const umbral = min ?? max!;
  if (min !== null ? hay <= umbral : hay < umbral) {
    const hasta = max ?? min!;
    return { estado: "pedir", pedir: Math.max(0, Math.ceil(hasta - hay)) };
  }
  return { estado: "ok", pedir: 0 };
}

/**
 * Una propuesta desde el consumo, para quien no sabe por donde empezar: el
 * pedido es de domingo a domingo, asi que el maximo cubre la semana y media
 * (la semana y el colchon) y el minimo media semana (lo que hay que tener
 * cuando toca pedir). Siempre es una propuesta: se guarda solo si la aceptan.
 */
export function proponer(consumoSemanal: number | null): Limite | null {
  if (consumoSemanal === null || consumoSemanal <= 0) return null;
  return {
    min: Math.ceil(consumoSemanal * 0.5),
    max: Math.ceil(consumoSemanal * 1.5),
  };
}

// ---------------------------------------------------------------- CSV

const sinTildes = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

/** Excel en espanol guarda con ";"; otros con ",". Se mira el encabezado. */
function separador(linea: string): string {
  return (linea.match(/;/g)?.length ?? 0) >= (linea.match(/,/g)?.length ?? 0)
    ? ";"
    : ",";
}

function celdas(linea: string, sep: string): string[] {
  const out: string[] = [];
  let actual = "";
  let comillas = false;
  for (let i = 0; i < linea.length; i++) {
    const c = linea[i]!;
    if (c === '"') {
      if (comillas && linea[i + 1] === '"') {
        actual += '"';
        i++;
      } else comillas = !comillas;
    } else if (c === sep && !comillas) {
      out.push(actual);
      actual = "";
    } else actual += c;
  }
  out.push(actual);
  return out.map((v) => v.trim());
}

/** "1.500,5" o "1500.5" o "1500" → numero; vacio → null; otra cosa → NaN. */
export function numero(v: string | undefined): number | null {
  const t = (v ?? "").trim();
  if (t === "") return null;
  let limpio = t.replace(/\s/g, "");
  if (limpio.includes(",") && limpio.includes(".")) {
    limpio =
      limpio.lastIndexOf(",") > limpio.lastIndexOf(".")
        ? limpio.replace(/\./g, "").replace(",", ".")
        : limpio.replace(/,/g, "");
  } else if (limpio.includes(",")) {
    limpio = limpio.replace(",", ".");
  }
  return /^-?\d+(\.\d+)?$/.test(limpio) ? Number(limpio) : Number.NaN;
}

export interface FilaImportada {
  idproducto: number;
  producto: string;
  min: number | null;
  max: number | null;
}

export interface Importacion {
  filas: FilaImportada[];
  /** Filas que no se pudieron leer o no casan con un producto de la sede. */
  problemas: string[];
}

/**
 * Lee la hoja de minimos y maximos. Columnas (cualquier orden, con o sin
 * tildes): idproducto o codigo o producto para encontrar el producto, y
 * minimo / maximo. Es la misma hoja que se descarga, asi que basta con
 * llenarla y subirla.
 */
export function leerCsv(
  textoCsv: string,
  productos: ProductoDeInventario[],
): Importacion {
  const lineas = textoCsv
    .replace(/^﻿/, "")
    .split(/\r?\n/)
    .filter((l) => l.trim() !== "");
  if (lineas.length < 2)
    return { filas: [], problemas: ["La hoja no tiene filas."] };
  const sep = separador(lineas[0]!);
  const enc = celdas(lineas[0]!, sep).map(sinTildes);
  const col = (...nombres: string[]) =>
    enc.findIndex((h) => nombres.includes(h));
  const cId = col("idproducto", "id");
  const cCodigo = col("codigo", "cod");
  const cNombre = col("producto", "nombre", "descripcion", "insumo");
  const cMin = col("minimo", "min", "stockmin");
  const cMax = col("maximo", "max", "stockmax");
  if (cMin < 0 && cMax < 0)
    return { filas: [], problemas: ["Falta la columna minimo o maximo."] };
  if (cId < 0 && cCodigo < 0 && cNombre < 0) {
    return {
      filas: [],
      problemas: [
        "Falta una columna para encontrar el producto: idproducto, codigo o producto.",
      ],
    };
  }

  const porId = new Map(productos.map((p) => [String(p.idproducto), p]));
  const porCodigo = new Map(
    productos.filter((p) => p.codigo).map((p) => [p.codigo!.trim(), p]),
  );
  const porNombre = new Map(productos.map((p) => [sinTildes(p.producto), p]));

  const filas: FilaImportada[] = [];
  const problemas: string[] = [];
  lineas.slice(1).forEach((linea, i) => {
    const v = celdas(linea, sep);
    const n = i + 2;
    const p =
      (cId >= 0 && porId.get(v[cId] ?? "")) ||
      (cCodigo >= 0 && porCodigo.get((v[cCodigo] ?? "").trim())) ||
      (cNombre >= 0 && porNombre.get(sinTildes(v[cNombre] ?? ""))) ||
      undefined;
    const quien = v[cNombre] || v[cCodigo] || v[cId] || `fila ${n}`;
    if (!p) {
      problemas.push(`Fila ${n}: no encontré "${quien}" en esta sede.`);
      return;
    }
    const min = cMin >= 0 ? numero(v[cMin]) : null;
    const max = cMax >= 0 ? numero(v[cMax]) : null;
    if (
      Number.isNaN(min) ||
      Number.isNaN(max) ||
      (min ?? 0) < 0 ||
      (max ?? 0) < 0
    ) {
      problemas.push(
        `Fila ${n} (${p.producto}): el mínimo o el máximo no es un número válido.`,
      );
      return;
    }
    if (min !== null && max !== null && max < min) {
      problemas.push(
        `Fila ${n} (${p.producto}): el máximo es menor que el mínimo.`,
      );
      return;
    }
    filas.push({ idproducto: p.idproducto, producto: p.producto, min, max });
  });
  return { filas, problemas };
}

const csvCampo = (v: string | number | null | undefined) => {
  const t = v === null || v === undefined ? "" : String(v);
  return /[;"\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
};

const decimal = (n: number | null | undefined) =>
  n === null || n === undefined ? "" : String(n).replace(".", ",");

/** La hoja para Excel (";" y BOM para que abra bien las tildes), con lo que hay hoy. */
export function aCsv(
  productos: ProductoDeInventario[],
  limites: Map<number, Limite>,
): string {
  const filas = [
    [
      "idproducto",
      "codigo",
      "producto",
      "unidad",
      "en_pos",
      "kardex",
      "consumo_semanal",
      "minimo",
      "maximo",
    ],
    ...productos.map((p) => {
      const l = limites.get(p.idproducto);
      return [
        p.idproducto,
        p.codigo,
        p.producto,
        p.unidad,
        decimal(p.existencia_pos),
        decimal(p.kardex_saldo),
        decimal(p.consumo_semanal),
        decimal(l?.min ?? null),
        decimal(l?.max ?? null),
      ];
    }),
  ];
  return (
    "﻿" + filas.map((f) => f.map(csvCampo).join(";")).join("\r\n") + "\r\n"
  );
}
