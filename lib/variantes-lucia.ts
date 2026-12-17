/**
 * Variantes comerciales desde Lucia (Fase 2B): los tipos que devuelve el
 * backend y lo que la pantalla arma con ellos. Cada variante es un producto
 * vendible (su SKU, precio, fotos, stock y vinculo de Lucia) agrupado por su
 * item_group_id: el mismo modelo de variantes que ya usa la tienda (V202).
 * Quien decide si se puede separar o repartir es siempre el backend, con su
 * vista previa y su huella.
 *
 * Sin "use server" ni "use client": lo usan las dos orillas y las pruebas.
 */

import type {
  BloqueoDeConciliacion,
  CandidatoEvaluado,
  EstadoDePendiente,
  ProductoDeMezzi,
  ReferenciaDeLucia,
  VinculoActual,
} from "@/lib/conciliacion-lucia";
import type { PaginaLucia } from "@/lib/catalogo-lucia";
import type { EstadoIdentificacion } from "@/lib/identificacion-lucia";

export type TipoDeAtributo = "TONO" | "TAMANO" | "TALLA" | "COLOR" | "PRESENTACION" | "CAPACIDAD" | "OTRO";
export type DestinoDelGenerico = "RETIRAR" | "COMO_VARIANTE";
export type AccionDeVariante = "CREAR" | "ASOCIAR";

export interface AtributoDeProducto {
  nombre: string;
  valor: string;
}

export interface ExistenciaDeVariante {
  ubicacion: string;
  nombre: string;
  unidades: number;
}

export interface VariantePropuesta {
  referencia: ReferenciaDeLucia;
  tipo: TipoDeAtributo;
  valor: string;
  distingue: string[];
  /** null si la referencia ya tiene vinculo. */
  estado: EstadoDePendiente | null;
  filasDeStock: number;
  /** Un producto de mezzi que ya es esa referencia: se asocia en vez de crear otro. */
  asociable: CandidatoEvaluado | null;
}

export interface PropuestaDeSeparacion {
  generico: ProductoDeMezzi | null;
  grupo: string | null;
  vinculo: VinculoActual | null;
  existencias: ExistenciaDeVariante[];
  variantes: VariantePropuesta[];
}

export interface VariantePedida {
  empresa: string;
  luciaId: number;
  accion: AccionDeVariante;
  producto: string | null;
  tipo: TipoDeAtributo;
  nombre: string | null;
  valor: string;
}

export interface Separacion {
  generico: string;
  destino: DestinoDelGenerico;
  varianteDelGenerico: number | null;
  publicar: boolean;
  variantes: VariantePedida[];
}

export interface VarianteRevisada {
  luciaId: number;
  codigo: string | null;
  accion: AccionDeVariante;
  productId: string | null;
  sku: string | null;
  titulo: string | null;
  precioCentavos: number | null;
  atributo: AtributoDeProducto;
  estado: EstadoIdentificacion | null;
  /** Si queda a la venta: una nueva solo si se pidio y su identificacion en Lucia es valida. */
  publicada: boolean;
  avisos: string[];
}

export interface RevisionDeSeparacion {
  generico: ProductoDeMezzi | null;
  destino: DestinoDelGenerico;
  grupo: string | null;
  publicar: boolean;
  variantes: VarianteRevisada[];
  bloqueos: BloqueoDeConciliacion[];
  avisos: string[];
  intacto: string[];
  unidadesDelGenerico: number;
  existenciasDelGenerico: ExistenciaDeVariante[];
  huella: string;
}

export interface Reparto {
  ubicacion: string;
  variante: string;
  unidades: number;
}

export interface RevisionDeReparto {
  generico: ProductoDeMezzi | null;
  grupo: string | null;
  repartos: Reparto[];
  quedanEnElGenerico: ExistenciaDeVariante[];
  pasan: number;
  bloqueos: BloqueoDeConciliacion[];
  avisos: string[];
  huella: string;
}

export interface OperacionDeVariantes {
  id: string;
  businessId: string;
  tipo: "SEPARAR" | "AGREGAR" | "REPARTIR";
  /** El generico separado o repartido; en AGREGAR, la variante agregada. */
  generico: string;
  grupo: string;
  resumen: string[];
  motivo: string | null;
  huella: string;
  clave: string;
  usuario: string | null;
  cuando: string;
}

export interface HechoDeVariantes {
  escritura: "HECHA" | "YA_HECHA" | "BLOQUEADA" | "CAMBIO";
  operacion: OperacionDeVariantes;
}

export interface HistorialDeVariantes {
  operaciones: PaginaLucia<OperacionDeVariantes>;
  usuarios: Record<string, string>;
}

/** Una referencia de Lucia sin vinculo que parece otra variante del grupo: solo una sugerencia. */
export interface CandidataDelGrupo {
  referencia: ReferenciaDeLucia;
  tipo: TipoDeAtributo;
  valor: string;
  distingue: string[];
  estado: EstadoDePendiente | null;
  /** Un producto fuera del grupo que ya es esa referencia: se asocia en vez de crear otro. */
  asociable: CandidatoEvaluado | null;
}

/** Agregar una variante a un grupo que ya existe. */
export interface Agregado {
  grupo: string;
  variante: VariantePedida;
  publicar: boolean;
}

export interface RevisionDeAgregado {
  grupo: string | null;
  /** La variante de la que la nueva toma la ficha. */
  modelo: ProductoDeMezzi | null;
  publicar: boolean;
  variante: VarianteRevisada;
  /** Los nombres de atributo con que el grupo distingue sus variantes. */
  nombres: string[];
  miembros: number;
  bloqueos: BloqueoDeConciliacion[];
  avisos: string[];
  intacto: string[];
  huella: string;
}

export interface MiembroConEstado {
  producto: ProductoDeMezzi;
  atributos: AtributoDeProducto[];
  vinculo: VinculoActual | null;
  estado: EstadoIdentificacion;
  existencias: ExistenciaDeVariante[];
  unidades: number;
  seOfrece: boolean;
}

export interface GrupoConEstado {
  grupo: string;
  variantes: MiembroConEstado[];
  /** Los genericos separados en este grupo, con las unidades que les quedan. */
  genericos: MiembroConEstado[];
  sinIdentificacion: number;
  unidadesPendientes: number;
}

export const TIPOS_DE_ATRIBUTO: Record<TipoDeAtributo, string> = {
  TONO: "Tono",
  COLOR: "Color",
  TALLA: "Talla",
  TAMANO: "Tamano",
  CAPACIDAD: "Capacidad",
  PRESENTACION: "Presentacion",
  OTRO: "Otro",
};

/** "02 Porcelain · 30 ml", como lo dice el agente: primero tono o color, despues la medida. */
export function etiquetaDeVariante(atributos: AtributoDeProducto[], titulo: string): string {
  const sin = (s: string) =>
    s
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .trim();
  const valor = (nombre: string) => atributos.find((a) => sin(a.nombre) === nombre)?.valor?.trim();
  const partes = ["tono", "color", "talla", "tamano", "capacidad", "presentacion"]
    .map(valor)
    .filter((v): v is string => !!v);
  return partes.length > 0 ? partes.join(" · ") : titulo;
}

/** "Principal 3 · Bodega 2"; vacio si no hay unidades. */
export function existenciasEnLinea(existencias: ExistenciaDeVariante[]): string {
  return existencias
    .filter((e) => e.unidades > 0)
    .map((e) => `${e.nombre} ${e.unidades.toLocaleString("es-CO")}`)
    .join(" · ");
}

/**
 * Lo que se le pide al backend, desde lo que eligio quien administra. Las
 * referencias que no se incluyen no van; la que es el generico se asocia a el.
 */
export function separacionDesde(
  generico: string,
  lineas: {
    empresa: string;
    luciaId: number;
    incluir: boolean;
    accion: AccionDeVariante;
    producto: string | null;
    tipo: TipoDeAtributo;
    nombre: string;
    valor: string;
  }[],
  destino: DestinoDelGenerico,
  varianteDelGenerico: number | null,
  publicar: boolean,
): Separacion {
  const variantes: VariantePedida[] = lineas
    .filter((l) => l.incluir)
    .map((l) => {
      const esElGenerico = destino === "COMO_VARIANTE" && l.luciaId === varianteDelGenerico;
      return {
        empresa: l.empresa,
        luciaId: l.luciaId,
        accion: esElGenerico ? "ASOCIAR" : l.accion,
        producto: esElGenerico ? generico : l.accion === "ASOCIAR" ? l.producto : null,
        tipo: l.tipo,
        nombre: l.tipo === "OTRO" ? l.nombre.trim() || null : null,
        valor: l.valor.trim(),
      };
    });
  return {
    generico,
    destino,
    varianteDelGenerico: destino === "COMO_VARIANTE" ? varianteDelGenerico : null,
    publicar,
    variantes,
  };
}

/**
 * El agregado que se le pide al backend. Asociar sin producto: el backend usa
 * el que ya esta vinculado con la referencia.
 */
export function agregadoDesde(
  grupo: string,
  linea: {
    empresa: string;
    luciaId: number;
    accion: AccionDeVariante;
    producto: string | null;
    tipo: TipoDeAtributo;
    nombre: string;
    valor: string;
  },
  publicar: boolean,
): Agregado {
  return {
    grupo,
    variante: {
      empresa: linea.empresa.trim(),
      luciaId: linea.luciaId,
      accion: linea.accion,
      producto: linea.accion === "ASOCIAR" ? linea.producto : null,
      tipo: linea.tipo,
      nombre: linea.tipo === "OTRO" ? linea.nombre.trim() || null : null,
      valor: linea.valor.trim(),
    },
    publicar: linea.accion === "CREAR" ? publicar : false,
  };
}

/** Los repartos con unidades, desde la matriz ubicacion x variante de la pantalla. */
export function repartosDesde(cantidades: Record<string, string>): Reparto[] {
  const r: Reparto[] = [];
  for (const [clave, texto] of Object.entries(cantidades)) {
    const n = Number.parseInt(texto, 10);
    if (!Number.isFinite(n) || n <= 0) continue;
    const [ubicacion, variante] = clave.split("|");
    if (ubicacion && variante) r.push({ ubicacion, variante, unidades: n });
  }
  return r;
}
