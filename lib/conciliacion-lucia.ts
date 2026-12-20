/**
 * Conciliacion administrativa del catalogo con Lucia (Fase 2): los tipos que
 * devuelve el backend y lo que la pantalla decide con ellos. Quien decide si
 * algo se puede vincular, crear o trasladar es siempre el backend (con su vista
 * previa y su huella); aqui solo se muestra y se explica.
 *
 * Sin "use server" ni "use client": lo usan las dos orillas y las pruebas.
 */

import type { EstadoIdentificacion, OrigenReferencia } from "@/lib/identificacion-lucia";
import type { PaginaLucia } from "@/lib/catalogo-lucia";

export type EstadoDePendiente = "PENDIENTE" | "CONFLICTO_LUCIA";
export type OperacionConciliacion =
  | "VINCULAR"
  | "CREAR"
  | "TRASLADAR"
  | "PRODUCTO_DIFERENTE"
  | "DEJAR_PENDIENTE"
  | "CONFLICTO_LUCIA"
  | "REABRIR";
export type TipoDeConflicto = "CODIGO_VACIO" | "CODIGO_REPETIDO" | "INCONSISTENTE";
export type Coincidencia =
  | "EXACTA"
  | "PROBABLE"
  | "POSIBLE_VARIANTE"
  | "DIFERENTE"
  | "INSUFICIENTE"
  | "YA_VINCULADO"
  | "DESCARTADO";
export type Escritura = "HECHA" | "YA_HECHA" | "BLOQUEADA" | "CAMBIO";
export type SituacionDeStock =
  | "SIN_CODIGO"
  | "CODIGO_REPETIDO_EN_ARCHIVO"
  | "IDENTIFICABLE_HOY"
  | "RECUPERABLE_AL_VINCULAR"
  | "CODIGO_REPETIDO_EN_LUCIA"
  | "VARIOS_PRODUCTOS"
  | "PRODUCTO_REPETIDO"
  | "DESCONOCIDO";

/** Una referencia de Lucia tal como quedo en la ultima importacion aplicada que la trajo. */
export interface ReferenciaDeLucia {
  empresa: string;
  luciaId: number;
  codigo: string | null;
  codigoDeBarras: string | null;
  /** Si su codigo era unico en esa exportacion. */
  codigoUnico: boolean;
  nombre: string | null;
  marca: string | null;
  categoria: string | null;
  unidad: string | null;
  precioCentavos: number | null;
  importacion: string | null;
  fila: number;
  importadaEn: string | null;
  clase: string | null;
  resultado: string | null;
  motivos: string[];
}

export interface ProductoDeMezzi {
  id: string;
  sku: string;
  titulo: string;
  marca: string | null;
  categoria: string | null;
  precioCentavos: number;
  publicado: boolean;
  disponible: boolean;
  fotos: number;
  /** null = no lleva stock. */
  stock: number | null;
  enUbicaciones: number;
  historico: boolean;
}

export interface VinculoActual {
  id: string;
  empresa: string;
  luciaId: number;
  productId: string | null;
  metodo: string;
  codigo: string | null;
  codigoUnico: boolean;
  nombre: string | null;
  marca: string | null;
  /** Su id dejo de venir en la exportacion y la novedad sigue viva. */
  ausente: boolean;
}

export interface CandidatoDeLucia {
  productId: string;
  sku: string;
  titulo: string;
  marca: string | null;
  categoria: string | null;
  precioCentavos: number;
  disponible: boolean;
  publicado: boolean;
  vinculado: boolean;
  coincide: string[];
  difiere: string[];
}

export interface DiferenciaDeIdentidad {
  tipo: string;
  /** Lo que dice Lucia y el producto no. */
  delCreado: string[];
  /** Lo que dice el producto y Lucia no. */
  delExistente: string[];
}

export interface CandidatoEvaluado {
  candidato: CandidatoDeLucia;
  coincidencia: Coincidencia;
  razones: string[];
  diferencias: DiferenciaDeIdentidad[];
}

export interface PendienteConCandidatos {
  referencia: ReferenciaDeLucia;
  estado: EstadoDePendiente;
  conflicto: TipoDeConflicto | null;
  nota: string | null;
  decididaEn: string | null;
  candidatos: CandidatoEvaluado[];
}

export interface PaginaDePendientes {
  pendientes: PendienteConCandidatos[];
  total: number;
  pagina: number;
  tamano: number;
  conteo: Partial<Record<EstadoDePendiente, number>>;
  empresaDelNegocio: string | null;
  origenDeLaEmpresa: OrigenReferencia | null;
}

export interface EventoDeConciliacion {
  id: string;
  businessId: string;
  empresa: string;
  luciaId: number;
  codigo: string | null;
  importacion: string | null;
  fila: number | null;
  operacion: OperacionConciliacion;
  productId: string | null;
  productoAnterior: string | null;
  estadoAntes: string | null;
  estadoDespues: string | null;
  conflicto: TipoDeConflicto | null;
  motivo: string | null;
  huella: string | null;
  clave: string;
  usuario: string | null;
  cuando: string;
}

export interface FilaDeStockRechazada {
  fila: number;
  codigo: string | null;
  nombre: string | null;
  ubicacion: string | null;
  estado: string;
  motivo: string | null;
}

export interface DetalleDePendiente {
  referencia: ReferenciaDeLucia;
  /** null si ya no esta pendiente (tiene vinculo). */
  estado: EstadoDePendiente | null;
  conflicto: TipoDeConflicto | null;
  nota: string | null;
  vinculo: VinculoActual | null;
  productoVinculado: ProductoDeMezzi | null;
  candidatos: CandidatoEvaluado[];
  historial: EventoDeConciliacion[];
  filasDeStock: FilaDeStockRechazada[];
  usuarios: Record<string, string>;
}

export interface BloqueoDeConciliacion {
  codigo: string;
  mensaje: string;
}

export interface RevisionDeVinculo {
  operacion: OperacionConciliacion;
  referencia: ReferenciaDeLucia | null;
  producto: ProductoDeMezzi | null;
  evaluacion: CandidatoEvaluado | null;
  bloqueos: BloqueoDeConciliacion[];
  avisos: string[];
  intacto: string[];
  estadoResultante: EstadoIdentificacion | null;
  huella: string;
}

export interface RevisionDeCreacion {
  referencia: ReferenciaDeLucia | null;
  sku: string | null;
  bloqueos: BloqueoDeConciliacion[];
  avisos: string[];
  estadoResultante: EstadoIdentificacion | null;
  huella: string;
}

export interface RevisionDeTraslado {
  vinculo: VinculoActual | null;
  origen: ProductoDeMezzi | null;
  destino: ProductoDeMezzi | null;
  evaluacion: CandidatoEvaluado | null;
  bloqueos: BloqueoDeConciliacion[];
  avisos: string[];
  intacto: string[];
  estadoAntes: EstadoIdentificacion | null;
  estadoDespues: EstadoIdentificacion | null;
  huella: string;
}

export interface HechoDeConciliacion {
  escritura: Escritura;
  evento: EventoDeConciliacion;
}

export interface HistorialDeConciliacion {
  eventos: PaginaLucia<EventoDeConciliacion>;
  usuarios: Record<string, string>;
}

export interface UnionRegistrada {
  id: string;
  vinculoId: string;
  empresa: string;
  luciaId: number;
  creadoId: string;
  creadoSku: string | null;
  creadoTitulo: string | null;
  skuHistorico: string | null;
  quedaId: string;
  quedaSku: string | null;
  quedaTitulo: string | null;
  modoDeInventario: string | null;
  unidadesMovidas: number;
  fotosAgregadas: number;
  operacionDeInventario: string | null;
  usuario: string | null;
  cuando: string;
}

export interface UnionesHechas {
  uniones: PaginaLucia<UnionRegistrada>;
  usuarios: Record<string, string>;
}

export interface RevisionDeReversion {
  union: UnionRegistrada;
  /** Siempre false: una union no se revierte sola. */
  sePuedeRevertir: boolean;
  /** Si a mano seria poco riesgo (nada paso despues). */
  sencilla: boolean;
  razones: string[];
  procedimiento: string[];
}

export interface VarianteDeLucia {
  referencia: ReferenciaDeLucia;
  distingue: string[];
  /** null si ya esta vinculada. */
  estado: EstadoDePendiente | null;
  filasDeStock: number;
}

export interface GrupoDeVariantes {
  producto: ProductoDeMezzi;
  vinculo: VinculoActual | null;
  vinculadoAUnaVariante: boolean;
  referencias: VarianteDeLucia[];
}

export interface FilaDeStockClasificada {
  fila: FilaDeStockRechazada;
  situacion: SituacionDeStock;
  referencia: number | null;
  nombreEnLucia: string | null;
}

export interface InformeDeStock {
  importacion: string | null;
  archivo: string | null;
  aplicadaEn: string | null;
  filasRechazadas: number;
  celdasRechazadas: number;
  conteo: Partial<Record<SituacionDeStock, number>>;
  filas: FilaDeStockClasificada[];
}

export interface FiltroDePendientes {
  estado: "" | EstadoDePendiente;
  q: string;
}

export const FILTRO_DE_PENDIENTES: FiltroDePendientes = { estado: "", q: "" };

export type Tono = "success" | "warning" | "danger" | "neutral";

export const COINCIDENCIAS: Record<Coincidencia, { texto: string; tono: Tono }> = {
  EXACTA: { texto: "Coincidencia exacta", tono: "success" },
  PROBABLE: { texto: "Probable", tono: "warning" },
  POSIBLE_VARIANTE: { texto: "Posible variante", tono: "warning" },
  DIFERENTE: { texto: "Producto diferente", tono: "danger" },
  INSUFICIENTE: { texto: "Datos insuficientes", tono: "neutral" },
  YA_VINCULADO: { texto: "Ya vinculado a otra referencia", tono: "neutral" },
  DESCARTADO: { texto: "Marcado como otro producto", tono: "neutral" },
};

/** Las coincidencias con las que tiene sentido ofrecer "Vincular" (el backend igual revisa). */
export function vinculable(c: Coincidencia): boolean {
  return c === "EXACTA" || c === "PROBABLE";
}

export const OPERACIONES: Record<OperacionConciliacion, string> = {
  VINCULAR: "Vinculada",
  CREAR: "Producto creado",
  TRASLADAR: "Vinculo corregido",
  PRODUCTO_DIFERENTE: "Es otro producto",
  DEJAR_PENDIENTE: "Dejada pendiente",
  CONFLICTO_LUCIA: "Conflicto en Lucia",
  REABRIR: "Reabierta",
};

export const CONFLICTOS: Record<TipoDeConflicto, string> = {
  CODIGO_VACIO: "Codigo vacio en Lucia",
  CODIGO_REPETIDO: "Codigo repetido en Lucia",
  INCONSISTENTE: "Datos inconsistentes en Lucia",
};

export const SITUACIONES: Record<SituacionDeStock, { texto: string; explicacion: string }> = {
  IDENTIFICABLE_HOY: {
    texto: "Identificable hoy",
    explicacion: "Su codigo ya llega a un solo producto: se podria cargar en una nueva importacion de stock.",
  },
  RECUPERABLE_AL_VINCULAR: {
    texto: "Se recupera al vincular",
    explicacion: "Su codigo es de una referencia pendiente con codigo unico: al resolverla aqui, la fila se puede cargar.",
  },
  CODIGO_REPETIDO_EN_LUCIA: {
    texto: "Codigo repetido en Lucia",
    explicacion: "Su codigo es de una referencia pendiente, pero Lucia lo repite: se corrige en Lucia.",
  },
  SIN_CODIGO: {
    texto: "Sin codigo",
    explicacion: "La fila no trae codigo: solo se recupera eligiendo el producto a mano.",
  },
  CODIGO_REPETIDO_EN_ARCHIVO: {
    texto: "Codigo repetido en el archivo",
    explicacion: "El mismo codigo esta en varias filas del archivo: no se sabe de que producto es cada una.",
  },
  VARIOS_PRODUCTOS: {
    texto: "Llega a varios productos",
    explicacion: "El codigo llega a varios productos de fuldu: hay un conflicto que resolver primero.",
  },
  PRODUCTO_REPETIDO: {
    texto: "Producto repetido",
    explicacion: "Dos filas llegaban al mismo producto.",
  },
  DESCONOCIDO: {
    texto: "Codigo desconocido",
    explicacion: "Ni fuldu ni las referencias pendientes de Lucia tienen ese codigo: se corrige fuera de fuldu.",
  },
};

/**
 * Donde se corrige el codigo de una referencia: si Lucia no da codigo o lo
 * repite, solo Lucia puede arreglarlo (mezzi no inventa ni elige codigos); si
 * lo da unico, se resuelve en mezzi vinculando o creando.
 */
export function dondeSeCorrige(r: Pick<ReferenciaDeLucia, "codigo" | "codigoUnico">): "LUCIA" | "MEZZI" {
  return !r.codigo || !r.codigo.trim() || !r.codigoUnico ? "LUCIA" : "MEZZI";
}

/** El conflicto que corresponde a la referencia, para proponerlo al marcarla. */
export function conflictoSugerido(r: Pick<ReferenciaDeLucia, "codigo" | "codigoUnico">): TipoDeConflicto {
  if (!r.codigo || !r.codigo.trim()) return "CODIGO_VACIO";
  if (!r.codigoUnico) return "CODIGO_REPETIDO";
  return "INCONSISTENTE";
}

/**
 * La clave de idempotencia de una confirmacion. Se crea al abrir la vista
 * previa y se reusa si se reintenta: dos clics no hacen dos cambios.
 */
export function nuevaClave(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return `c-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

export const HUELLA = /^[0-9a-f]{64}$/;

/** Las situaciones del stock rechazado que se recuperan resolviendo aqui o con una nueva carga. */
export function recuperables(conteo: InformeDeStock["conteo"]): number {
  return (conteo.IDENTIFICABLE_HOY ?? 0) + (conteo.RECUPERABLE_AL_VINCULAR ?? 0);
}

/** Lo que piden corregir en Lucia o fuera de mezzi. */
export function externas(conteo: InformeDeStock["conteo"]): number {
  return (conteo.CODIGO_REPETIDO_EN_LUCIA ?? 0) + (conteo.DESCONOCIDO ?? 0);
}

/** Los filtros como parametros del backend, sin los vacios. */
export function parametrosDePendientes(f: FiltroDePendientes): URLSearchParams {
  const p = new URLSearchParams();
  if (f.estado) p.set("estado", f.estado);
  const q = f.q.trim();
  if (q) p.set("q", q.slice(0, 100));
  return p;
}
