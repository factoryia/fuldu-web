/**
 * Lo que la pantalla de Inventario necesita saber sin preguntar al backend:
 * como se llaman las causas y que va a dejar una operacion antes de
 * confirmarla. Las reglas de verdad (bloqueos, la misma llave dos veces, el
 * stock que cambio entre medio) las vuelve a aplicar el backend.
 */
import type {
  EstructuraDelExcel,
  MapeoDeImportacion,
  NoRevertido,
  PapelDeColumna,
  PlanDeImportacion,
  TipoDeOperacion,
  TipoDeUbicacion,
} from "@/types";

/** Como se dice cada tipo de ubicacion (lo leen paginas de servidor y componentes). */
export const NOMBRE_DE_TIPO: Record<TipoDeUbicacion, string> = {
  STORE: "Tienda",
  WAREHOUSE: "Bodega",
  VIRTUAL: "Virtual",
};

export const CAUSAS_DE_ENTRADA: { causa: string; nombre: string }[] = [
  { causa: "PURCHASE", nombre: "Compra a un proveedor" },
  { causa: "CUSTOMER_RETURN", nombre: "Devolucion de un cliente" },
  { causa: "PRODUCTION", nombre: "Produccion propia" },
  { causa: "OTHER_IN", nombre: "Otra entrada" },
];

export const CAUSAS_DE_SALIDA: { causa: string; nombre: string }[] = [
  { causa: "SHRINKAGE", nombre: "Merma o perdida" },
  { causa: "DAMAGE", nombre: "Dano" },
  { causa: "WITHDRAWAL", nombre: "Retiro de la venta" },
  { causa: "INTERNAL_USE", nombre: "Uso interno" },
  { causa: "EXPIRED", nombre: "Vencido" },
  { causa: "OTHER_OUT", nombre: "Otra salida" },
];

export function nombreDeCausa(causa: string | null | undefined): string | null {
  if (!causa) return null;
  return [...CAUSAS_DE_ENTRADA, ...CAUSAS_DE_SALIDA].find((c) => c.causa === causa)?.nombre ?? causa;
}

export const NOMBRE_DE_OPERACION: Record<TipoDeOperacion, string> = {
  ENTRADA: "Entrada",
  SALIDA: "Salida",
  CONTEO: "Conteo",
};

/** El tope de una operacion, el mismo del backend (OperacionDeInventario.MAXIMO). */
export const MAXIMO_POR_OPERACION = 1_000_000;

/**
 * Lo que dejaria la operacion sobre lo que hay ahora, o por que no se puede.
 *
 * - Entrada y salida suman o restan a lo que haya: si entre medio se vende
 *   algo, el backend lo tiene en cuenta (no es "dejar en N").
 * - El conteo deja lo contado.
 * - Sin control de stock solo se puede contar: es como se empieza a llevar.
 */
export function resultadoEsperado(
  tipo: TipoDeOperacion,
  actual: number | null,
  cantidad: number | null,
): { despues: number | null; error: string | null } {
  if (cantidad == null || !Number.isFinite(cantidad)) return { despues: null, error: null };
  if (!Number.isInteger(cantidad)) return { despues: null, error: "La cantidad va en unidades enteras." };
  if (cantidad > MAXIMO_POR_OPERACION) {
    return { despues: null, error: `La cantidad no puede pasar de ${MAXIMO_POR_OPERACION.toLocaleString("es-CO")}.` };
  }
  if (tipo === "CONTEO") {
    if (cantidad < 0) return { despues: null, error: "La cantidad no puede ser negativa." };
    return { despues: cantidad, error: null };
  }
  if (cantidad <= 0) return { despues: null, error: "La cantidad tiene que ser mayor que cero." };
  if (actual == null) {
    return { despues: null, error: "Este producto no lleva control de stock: empieza con un conteo." };
  }
  if (tipo === "ENTRADA") return { despues: actual + cantidad, error: null };
  if (cantidad > actual) return { despues: null, error: `Solo hay ${actual}: la salida no puede ser mayor.` };
  return { despues: actual - cantidad, error: null };
}

// ---------------------------------------------------------------- importar existencias (Fase 3)

/** Lo que la persona eligio para una columna del Excel. */
export interface PapelElegido {
  papel: PapelDeColumna;
  /** Con LOCATION: una ubicacion existente... */
  ubicacionId?: string | null;
  /** ...o una nueva con este nombre (null = no es nueva). */
  nueva?: string | null;
  tipoNueva?: TipoDeUbicacion;
}

/** Lo que propone el backend (lo de la ultima vez, o por el titulo) como punto de partida. */
export function papelesIniciales(e: EstructuraDelExcel): Record<number, PapelElegido> {
  const r: Record<number, PapelElegido> = {};
  for (const c of e.columnas) {
    r[c.indice] = { papel: c.papelSugerido, ubicacionId: c.ubicacionSugerida, nueva: null, tipoNueva: "STORE" };
  }
  return r;
}

/** El mapeo que entiende el backend, a partir de lo elegido. */
export function mapeoDesde(
  papeles: Record<number, PapelElegido>,
  foto: string,
  incluirRecientes: boolean,
  asignaciones: Record<number, string | null>,
  soloPublicados = false,
): MapeoDeImportacion {
  const entradas = Object.entries(papeles).map(([i, p]) => [Number(i), p] as const);
  const de = (papel: PapelDeColumna) => entradas.find(([, p]) => p.papel === papel)?.[0] ?? null;
  return {
    codeColumn: de("CODE") ?? -1,
    barcodeColumn: de("BARCODE"),
    nameColumn: de("NAME"),
    destinations: entradas
      .filter(([, p]) => p.papel === "LOCATION" || p.papel === "GENERAL")
      .map(([i, p]) =>
        p.papel === "GENERAL"
          ? { column: i }
          : p.ubicacionId
            ? { column: i, locationId: p.ubicacionId }
            : { column: i, newLocation: (p.nueva ?? "").trim(), newLocationKind: p.tipoNueva ?? "STORE" },
      ),
    snapshotAt: foto,
    includeRecent: incluirRecientes,
    assignments: Object.entries(asignaciones).map(([row, productId]) => ({ row: Number(row), productId })),
    onlyPublished: soloPublicados,
  };
}

/** Colombia no tiene horario de verano: siempre UTC-5. */
const BOGOTA_MS = -5 * 60 * 60 * 1000;

/** "2026-10-29T19:06:28Z" -> "2026-10-29T14:06" (lo que muestra un datetime-local, en hora de Colombia). */
export function aFechaLocal(iso: string): string {
  const d = new Date(new Date(iso).getTime() + BOGOTA_MS);
  return d.toISOString().slice(0, 16);
}

/** "2026-10-29T14:06" (hora de Colombia) -> "2026-10-29T14:06:00-05:00"; vacio si no hay fecha. */
export function deFechaLocal(local: string): string {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(local)) return "";
  return `${local}:00-05:00`;
}

/** Un campo de CSV: entre comillas, y sin que Excel lo lea como formula (= + - @ al inicio). */
export function campoCsv(v: string | number | null | undefined): string {
  let s = v == null ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replaceAll('"', '""')}"`;
}

/** Las filas y celdas que no entran, para revisarlas en Excel antes de importar. */
export function csvDeProblemas(plan: PlanDeImportacion): string {
  const lineas = ["fila,codigo,nombre,ubicacion,estado,motivo"];
  for (const f of plan.filas) {
    if (f.estado === "RECHAZADA" || f.estado === "OMITIDA") {
      lineas.push([f.numero, campoCsv(f.codigo), campoCsv(f.nombre), campoCsv(""), campoCsv(f.estado), campoCsv(f.mensaje)].join(","));
    }
    for (const c of f.celdas) {
      if (c.estado === "RECHAZADA" || c.estado === "RECIENTE") {
        lineas.push(
          [f.numero, campoCsv(f.codigo), campoCsv(f.nombre), campoCsv(c.ubicacion), campoCsv(c.estado), campoCsv(c.mensaje)].join(","),
        );
      }
    }
  }
  return lineas.join("\n") + "\n";
}

/** Descarga un texto como archivo (con BOM, para que Excel lea bien las tildes). */
/** Lo que una reversion dejo como estaba, para revisarlo en Excel. */
export function csvDeNoRevertidos(lista: NoRevertido[]): string {
  const lineas = ["sku,producto,ubicacion,motivo"];
  for (const n of lista) {
    lineas.push([campoCsv(n.sku), campoCsv(n.producto), campoCsv(n.ubicacion ?? "Todo el producto"), campoCsv(n.motivo)].join(","));
  }
  return lineas.join("\n");
}

export function descargarTexto(nombre: string, texto: string) {
  const blob = new Blob(["\ufeff" + texto], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nombre;
  a.click();
  URL.revokeObjectURL(url);
}

/** Una llave nueva por operacion: la misma se reenvia si hay que reintentar. */
export function nuevaLlave(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `op-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}
