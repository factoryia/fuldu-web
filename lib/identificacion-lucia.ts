/**
 * Identificacion en Lucia (Fase 1): los tipos del diagnostico que devuelve el
 * backend y lo que la pantalla decide con ellos. El estado de cada producto lo
 * calcula el backend en cada lectura; aqui solo se muestra y se explica.
 *
 * Sin "use server" ni "use client": lo usan las dos orillas y las pruebas.
 */

export type EstadoIdentificacion =
  | "VALIDA"
  | "SIN_VINCULO"
  | "OTRA_EMPRESA"
  | "AUSENTE_EN_LUCIA"
  | "SIN_CODIGO"
  | "CODIGO_REPETIDO"
  | "EMPRESA_SIN_DEFINIR";

export type VentaIdentificacion = "SE_PUEDE_PEDIR" | "AGOTADO" | "NO_SE_OFRECE";
export type InventarioIdentificacion = "SIN_CONTROL" | "CON_UNIDADES" | "SIN_UNIDADES";
export type TipoIdentificacion = "COMERCIALES" | "HISTORICOS" | "TODOS";
/** De donde sale la empresa de Lucia del negocio (nunca de la facturacion). */
export type OrigenReferencia = "DEFINIDA" | "CATALOGO" | "SIN_CATALOGO" | "AMBIGUA";

export interface ResumenIdentificacion {
  empresaDeReferencia: string | null;
  origen: OrigenReferencia;
  empresasDelCatalogo: string[];
  empresaDefinida: string | null;
  empresaDefinidaEn: string | null;
  usaLucia: boolean;
  ultimaExportacion: string | null;
  datosViejos: boolean;
  calculadoEn: string;
  comerciales: number;
  validas: number;
  sinVinculo: number;
  sinCodigo: number;
  codigoRepetido: number;
  otraEmpresa: number;
  ausentes: number;
  empresaSinDefinir: number;
  publicados: number;
  publicadosSinIdentificacion: number;
  vendibles: number;
  vendiblesSinIdentificacion: number;
  conInventario: number;
  conInventarioSinIdentificacion: number;
  pendientesDeRevision: number;
  historicos: number;
}

export interface ExistenciaIdentificacion {
  ubicacion: string;
  cantidad: number;
}

export interface ProductoIdentificacion {
  productId: string;
  titulo: string;
  sku: string;
  codigoLucia: string | null;
  luciaId: number | null;
  empresaLucia: string | null;
  nombreEnLucia: string | null;
  estado: EstadoIdentificacion;
  motivo: string;
  historico: boolean;
  seQuedaId: string | null;
  publicado: boolean;
  disponible: boolean;
  venta: VentaIdentificacion;
  inventario: InventarioIdentificacion;
  stock: number | null;
  existencias: ExistenciaIdentificacion[];
  pideRevision: boolean;
  vinculadoEn: string | null;
  sincronizadoEn: string | null;
  actualizadoEn: string | null;
}

export interface PaginaIdentificacion {
  productos: ProductoIdentificacion[];
  total: number;
  pagina: number;
  tamano: number;
}

export type OperacionSombra = "COTIZACION" | "PEDIDO";

export interface DiaSombra {
  businessId: string;
  dia: string;
  operacion: OperacionSombra;
  evaluadas: number;
  seHabrianRechazado: number;
  /** De las que se habrian rechazado, las que llevaban un producto con un problema propio (no solo la empresa sin definir). */
  porElProducto: number;
  ultimaVez: string;
}

export interface ProductoEnSombra {
  productId: string;
  titulo: string | null;
  sku: string | null;
  operacion: OperacionSombra;
  veces: number;
  primeraVez: string;
  ultimaVez: string;
  estadoEntonces: EstadoIdentificacion;
  estadoHoy: EstadoIdentificacion | null;
}

export interface SombraIdentificacion {
  encendida: boolean;
  desde: string;
  dias: DiaSombra[];
  productos: ProductoEnSombra[];
}

/** Los filtros de la tabla; vacio o false = sin ese filtro. */
export interface FiltroIdentificacion {
  estado: EstadoIdentificacion | "";
  publicado: "" | "true" | "false";
  disponible: "" | "true" | "false";
  venta: VentaIdentificacion | "";
  inventario: InventarioIdentificacion | "";
  pendientes: boolean;
  tipo: TipoIdentificacion;
  q: string;
}

export const FILTRO_INICIAL: FiltroIdentificacion = {
  estado: "",
  publicado: "",
  disponible: "",
  venta: "",
  inventario: "",
  pendientes: false,
  tipo: "COMERCIALES",
  q: "",
};

export const ESTADOS_IDENTIFICACION: Record<EstadoIdentificacion, string> = {
  VALIDA: "Identificado",
  SIN_VINCULO: "Sin vinculo",
  OTRA_EMPRESA: "Otra empresa",
  AUSENTE_EN_LUCIA: "Ya no viene en Lucia",
  SIN_CODIGO: "Sin codigo",
  CODIGO_REPETIDO: "Codigo repetido",
  EMPRESA_SIN_DEFINIR: "Empresa sin definir",
};

/** Lo que significa cada estado, en una frase, para quien no conoce la regla. */
export const EXPLICACIONES: Record<EstadoIdentificacion, string> = {
  VALIDA: "Tiene vinculo con Lucia, un codigo y ese codigo es unico: Lucia sabe cual es.",
  SIN_VINCULO: "Este producto todavia no esta vinculado con Lucia. Su SKU no cuenta como codigo de Lucia.",
  OTRA_EMPRESA: "El vinculo corresponde a una empresa diferente de la empresa de Lucia del negocio.",
  AUSENTE_EN_LUCIA: "Su id dejo de venir en la exportacion de Lucia: revisalo en Novedades.",
  SIN_CODIGO: "Lucia no proporciona un codigo para esta referencia.",
  CODIGO_REPETIDO: "Este codigo aparece asociado a diferentes productos en Lucia.",
  EMPRESA_SIN_DEFINIR: "El catalogo trae varias empresas de Lucia y ninguna esta definida como la del negocio.",
};

export const VENTAS: Record<VentaIdentificacion, string> = {
  SE_PUEDE_PEDIR: "Se puede pedir",
  AGOTADO: "Agotado",
  NO_SE_OFRECE: "No se ofrece",
};

export const INVENTARIOS: Record<InventarioIdentificacion, string> = {
  SIN_CONTROL: "Sin control de stock",
  CON_UNIDADES: "Con unidades",
  SIN_UNIDADES: "Sin unidades",
};

export type TonoEstado = "success" | "warning" | "danger" | "neutral";

export function tono(estado: EstadoIdentificacion): TonoEstado {
  switch (estado) {
    case "VALIDA":
      return "success";
    case "CODIGO_REPETIDO":
    case "OTRA_EMPRESA":
      return "danger";
    case "EMPRESA_SIN_DEFINIR":
      return "neutral";
    default:
      return "warning";
  }
}

/** Un porcentaje legible ("12,4 %"); "-" si no hay base. */
export function porcentaje(parte: number, total: number): string {
  if (!total) return "-";
  const p = (parte / total) * 100;
  const redondeado = p > 0 && p < 0.1 ? "<0,1" : p.toLocaleString("es-CO", { maximumFractionDigits: 1 });
  return `${redondeado} %`;
}

/** Los filtros como parametros del backend (y de la descarga), sin los vacios. */
export function comoParametros(filtro: FiltroIdentificacion): URLSearchParams {
  const p = new URLSearchParams();
  if (filtro.estado) p.append("estado", filtro.estado);
  if (filtro.publicado) p.set("publicado", filtro.publicado);
  if (filtro.disponible) p.set("disponible", filtro.disponible);
  if (filtro.venta) p.set("venta", filtro.venta);
  if (filtro.inventario) p.set("inventario", filtro.inventario);
  if (filtro.pendientes) p.set("pendientes", "true");
  if (filtro.tipo !== "COMERCIALES") p.set("tipo", filtro.tipo);
  const q = filtro.q.trim();
  if (q) p.set("q", q.slice(0, 100));
  return p;
}

const ESTADOS = new Set(Object.keys(ESTADOS_IDENTIFICACION));
const VENTAS_VALIDAS = new Set(Object.keys(VENTAS));
const INVENTARIOS_VALIDOS = new Set(Object.keys(INVENTARIOS));
const TIPOS = new Set(["COMERCIALES", "HISTORICOS", "TODOS"]);
const SI_NO = new Set(["true", "false"]);

/**
 * Los filtros que llegan en una URL, solo los que existen: lo demas se descarta
 * y nunca se reenvia al backend tal cual.
 */
export function desdeParametros(p: URLSearchParams): FiltroIdentificacion {
  const valor = (k: string, validos: Set<string>) => {
    const v = p.get(k) ?? "";
    return validos.has(v) ? v : "";
  };
  return {
    estado: valor("estado", ESTADOS) as FiltroIdentificacion["estado"],
    publicado: valor("publicado", SI_NO) as FiltroIdentificacion["publicado"],
    disponible: valor("disponible", SI_NO) as FiltroIdentificacion["disponible"],
    venta: valor("venta", VENTAS_VALIDAS) as FiltroIdentificacion["venta"],
    inventario: valor("inventario", INVENTARIOS_VALIDOS) as FiltroIdentificacion["inventario"],
    pendientes: p.get("pendientes") === "true",
    tipo: (TIPOS.has(p.get("tipo") ?? "") ? p.get("tipo") : "COMERCIALES") as TipoIdentificacion,
    q: (p.get("q") ?? "").trim().slice(0, 100),
  };
}

/** Las existencias de un producto en una linea ("Principal 3 · Bodega 4"). */
export function existenciasEnLinea(existencias: ExistenciaIdentificacion[]): string {
  return existencias.map((e) => `${e.ubicacion} ${e.cantidad.toLocaleString("es-CO")}`).join(" · ");
}
