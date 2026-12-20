/**
 * El catalogo desde la exportacion oficial de Lucia (V241, The Body Shop): los
 * tipos que devuelve el backend y lo que la pantalla decide con ellos.
 *
 * Sin "use server" ni "use client": lo usan las dos orillas y las pruebas.
 */

export type ModoLucia = "CONCILIACION" | "SINCRONIZACION";
export type EstadoImportacionLucia = "PREVISTA" | "APLICANDO" | "APLICADA" | "DESCARTADA";
export type ClaseLucia =
  | "YA_VINCULADA"
  | "SEGURA_CODIGO"
  | "SEGURA_CODIGO_BARRAS"
  | "REVISION"
  | "SIN_COINCIDENCIA"
  | "VINCULO_SIN_PRODUCTO"
  | "ERROR";
export type ResultadoLucia =
  | "VINCULADA"
  | "ACTUALIZADA"
  | "SIN_CAMBIOS"
  | "CREADA"
  | "OMITIDA"
  | "OMITIDA_ADVERTENCIA"
  | "OMITIDA_CAMBIO"
  | "PENDIENTE_REVISION"
  | "NO_PROCESADA"
  | "FALLIDA";
export type EstadoAusenciaLucia = "ABIERTA" | "REVISADA" | "RESUELTA";

export interface DecisionesLucia {
  aprobarSeguras: boolean;
  noAprobar: number[];
  vincular: Record<number, string>;
  crearNuevos: boolean;
  noCrear: number[];
  crear: number[];
  aceptarAdvertencias: boolean;
  aceptar: number[];
}

export interface ImportacionLucia {
  id: string;
  businessId: string;
  empresa: string;
  modo: ModoLucia;
  estado: EstadoImportacionLucia;
  archivo: string | null;
  huella: string;
  creadaPor: string | null;
  creadaEn: string;
  confirmadaPor: string | null;
  confirmadaEn: string | null;
  reclamadaHasta: string | null;
  terminadaEn: string | null;
  filasLeidas: number;
  resumen: Record<string, number>;
  decisiones: DecisionesLucia | null;
  resultado: Record<string, number> | null;
  error: string | null;
}

export interface AvisoLucia {
  codigo: string;
  mensaje: string;
}

export interface FilaExportacionLucia {
  numero: number;
  id: number | null;
  codigo: string | null;
  codigoDeBarras: string | null;
  nombre: string | null;
  precioCentavos: number | null;
  costoCentavos: number | null;
  unidad: string | null;
  categoria: string | null;
  marca: string | null;
  paraVenta: boolean | null;
  estado: string | null;
  crudos: Record<string, string | null>;
  errores: AvisoLucia[];
  avisos: AvisoLucia[];
}

export interface CandidatoLucia {
  productId: string;
  sku: string;
  titulo: string;
  marca: string | null;
  categoria: string | null;
  precioCentavos: number;
  costoCentavos: number | null;
  disponible: boolean;
  publicado: boolean;
  vinculado: boolean;
  coincide: string[];
  difiere: string[];
}

export interface CambioLucia {
  campo: string;
  antes: string | null;
  despues: string;
}

export interface AdvertenciaLucia {
  codigo: string;
  mensaje: string;
  pideAceptar: boolean;
}

export interface FilaLucia {
  numero: number;
  luciaId: number | null;
  clase: ClaseLucia;
  propuesto: string | null;
  fila: FilaExportacionLucia;
  candidatos: CandidatoLucia[];
  motivos: string[];
  cambios: CambioLucia[];
  advertencias: AdvertenciaLucia[];
  skuNuevo: string | null;
  resultado: ResultadoLucia | null;
  detalle: string | null;
  productId: string | null;
  aplicadaEn: string | null;
}

export interface PaginaLucia<T> {
  elementos: T[];
  pagina: number;
  tamano: number;
  total: number;
}

export interface HistorialLucia {
  importaciones: PaginaLucia<ImportacionLucia>;
  usuarios: Record<string, string>;
}

export interface AusenciaLucia {
  id: string;
  luciaId: number;
  productId: string | null;
  estado: EstadoAusenciaLucia;
  primeraImportacion: string;
  primeraVez: string;
  ultimaImportacion: string;
  ultimaVez: string;
  veces: number;
  revisadaPor: string | null;
  revisadaEn: string | null;
  nota: string | null;
  resueltaEn: string | null;
  sku: string | null;
  titulo: string | null;
  luciaCodigo: string | null;
  luciaNombre: string | null;
}

export interface PanoramaLucia {
  empresaSugerida: string | null;
  empresasVinculadas: string[];
  vinculos: number;
  puedeCambiarCostos: boolean;
}

/** Un producto de mezzi en la revision de duplicados (V242). Sin costo. */
export interface ProductoDuplicadoLucia {
  id: string;
  sku: string;
  titulo: string;
  marca: string | null;
  categoria: string | null;
  precioCentavos: number;
  publicado: boolean;
  conFoto: boolean;
}

/** Un producto que creo la sincronizacion y los que ya estaban que se le parecen (similitud de 0 a 1). */
export interface SugerenciaDuplicadoLucia {
  creado: ProductoDuplicadoLucia;
  luciaId: number;
  luciaCodigo: string | null;
  parecidos: { producto: ProductoDuplicadoLucia; similitud: number }[];
}

export interface DuplicadosLucia {
  sugerencias: PaginaLucia<SugerenciaDuplicadoLucia>;
  muyParecidos: number;
  parecidos: number;
  creadosSinRevisar: number;
  /** Unir borra el creado: hace falta poder borrar productos. */
  puedeUnir: boolean;
}

/** Lo que hay de un producto en una ubicacion, en la revision de una union (H9). */
export interface ExistenciaUnionLucia {
  ubicacionId: string;
  ubicacion: string;
  cantidad: number;
  activa: boolean;
  enLinea: boolean;
}

/**
 * Uno de los dos productos de la union, con su inventario y su historia.
 * `stock` null = no lleva inventario.
 */
export interface LadoUnionLucia {
  id: string;
  sku: string;
  titulo: string;
  marca: string | null;
  stock: number | null;
  unidades: number;
  existencias: ExistenciaUnionLucia[];
  /** Su historia de inventario (movimientos). */
  movimientos: number;
  /** Las filas de importacion de Lucia que lo nombran. */
  filasDeImportacion: number;
  lineasDePedido: number;
}

/** Una foto con su enlace temporal (null si no se pudo firmar). */
export interface FotoUnionLucia {
  clave: string;
  url: string | null;
}

/** Una foto del creado: SE_AGREGA al que se queda, YA_ESTA (misma clave) o REPETIDA (mismo archivo). */
export interface FotoDelCreadoLucia extends FotoUnionLucia {
  destino: "SE_AGREGA" | "YA_ESTA" | "REPETIDA";
  igualA: string | null;
}

/**
 * La vista previa de "Es este" (UnionDeDuplicado en el backend): si se puede
 * unir sin perder ni duplicar inventario, fotos ni historia, por que no, y que
 * pasaria. El creado no se borra: queda como registro historico. La union tiene
 * que mandar de vuelta la `huella`: si algo cambio, no se une.
 */
export interface RevisionUnionLucia {
  caso: "SIN_UNIDADES" | "PASAN_UNIDADES" | "LOS_DOS_CON_UNIDADES" | "EL_OTRO_LLEVA_INVENTARIO" | "UNIDADES_SIN_TRASLADO";
  modoDeInventario: "SIN_UBICACIONES" | "ACTIVAS" | "DESDE_LUCIA" | "UBICACIONES_VIEJAS";
  sePuedeUnir: boolean;
  bloqueos: { motivo: string; mensaje: string }[];
  avisos: string[];
  /** `ubicacionId` null = el stock general (negocio sin ubicaciones). */
  traslado: { ubicacionId: string | null; ubicacion: string; unidades: number; enLinea: boolean }[];
  unidadesQuePasan: number;
  /** Las fotos antes y despues; las del creado se quedan tambien en su registro historico. */
  fotos: {
    delExistente: FotoUnionLucia[];
    delCreado: FotoDelCreadoLucia[];
    resultado: FotoUnionLucia[];
    seAgregan: number;
  };
  /** Lo que distingue a las otras variantes que tiene Lucia de este producto ("02", "30 ml"). */
  variantesEnLucia: string[];
  huella: string;
  creado: LadoUnionLucia;
  existente: LadoUnionLucia;
  puedeMoverInventario: boolean;
}

/** Como termino una union. `repetida`: ya estaban unidos y no se hizo nada ahora. */
export interface UnionLucia {
  repetida: boolean;
  unidadesQuePasaron: number;
  fotosAgregadas: number;
}

/** "Principal 6, Bodega 4" */
export function porUbicacion(traslado: RevisionUnionLucia["traslado"]): string {
  return traslado.map((p) => `${p.ubicacion} ${p.unidades.toLocaleString("es-CO")}`).join(", ");
}

/** Desde aqui casi siempre es el mismo producto (igual que DuplicadosDeLucia.MUY_PARECIDO). */
export const MUY_PARECIDO = 0.8;

/** "94 %" */
export function porcentaje(similitud: number): string {
  return `${Math.round(similitud * 100)} %`;
}

/** Como se llama cada clase en pantalla, y que tono lleva. */
export const CLASES: Record<ClaseLucia, { titulo: string; corto: string; tono: "success" | "warning" | "danger" | "neutral" }> = {
  YA_VINCULADA: { titulo: "Ya vinculados", corto: "Vinculado", tono: "neutral" },
  SEGURA_CODIGO: { titulo: "Coincidencia segura por codigo", corto: "Segura (codigo)", tono: "success" },
  SEGURA_CODIGO_BARRAS: {
    titulo: "Coincidencia segura por codigo de barras",
    corto: "Segura (codigo de barras)",
    tono: "success",
  },
  REVISION: { titulo: "Para revisar a mano", corto: "Revisar", tono: "warning" },
  SIN_COINCIDENCIA: { titulo: "Sin coincidencia", corto: "Sin coincidencia", tono: "neutral" },
  VINCULO_SIN_PRODUCTO: { titulo: "Vinculo sin producto", corto: "Borrado en fuldu", tono: "danger" },
  ERROR: { titulo: "Con errores", corto: "Error", tono: "danger" },
};

export const RESULTADOS: Record<ResultadoLucia, { texto: string; tono: "success" | "warning" | "danger" | "neutral" }> = {
  VINCULADA: { texto: "Vinculado", tono: "success" },
  ACTUALIZADA: { texto: "Actualizado", tono: "success" },
  SIN_CAMBIOS: { texto: "Sin cambios", tono: "neutral" },
  CREADA: { texto: "Creado", tono: "success" },
  OMITIDA: { texto: "Omitido", tono: "neutral" },
  OMITIDA_ADVERTENCIA: { texto: "Advertencia sin aceptar", tono: "warning" },
  OMITIDA_CAMBIO: { texto: "Cambio desde la vista previa", tono: "warning" },
  PENDIENTE_REVISION: { texto: "Pendiente de revision", tono: "warning" },
  NO_PROCESADA: { texto: "No procesado", tono: "danger" },
  FALLIDA: { texto: "Fallo", tono: "danger" },
};

export const ESTADOS: Record<EstadoImportacionLucia, string> = {
  PREVISTA: "Vista previa",
  APLICANDO: "Aplicando",
  APLICADA: "Aplicada",
  DESCARTADA: "Descartada",
};

/** Las pestanas de la vista previa, en orden: primero lo que pide una decision. */
export const ORDEN_DE_CLASES: ClaseLucia[] = [
  "SEGURA_CODIGO",
  "SEGURA_CODIGO_BARRAS",
  "REVISION",
  "SIN_COINCIDENCIA",
  "YA_VINCULADA",
  "VINCULO_SIN_PRODUCTO",
  "ERROR",
];

/** Lo que el negocio decide en la vista previa, antes de convertirlo en el cuerpo de la confirmacion. */
export interface SeleccionLucia {
  aprobarSeguras: boolean;
  noAprobar: Set<number>;
  /** Fila en revision -> producto elegido, o "CREAR" (solo en sincronizacion). */
  revision: Map<number, string>;
  crearNuevos: boolean;
  noCrear: Set<number>;
  aceptarTodas: boolean;
  aceptar: Set<number>;
}

export const CREAR = "CREAR";

/** Por defecto: las seguras aprobadas, los nuevos incluidos (si es sincronizacion) y nada aceptado. */
export function seleccionInicial(modo: ModoLucia): SeleccionLucia {
  return {
    aprobarSeguras: true,
    noAprobar: new Set(),
    revision: new Map(),
    crearNuevos: modo === "SINCRONIZACION",
    noCrear: new Set(),
    aceptarTodas: false,
    aceptar: new Set(),
  };
}

/** El cuerpo de POST .../confirm. En la conciliacion nunca se pide crear. */
export function decisionesDe(seleccion: SeleccionLucia, modo: ModoLucia): DecisionesLucia {
  const vincular: Record<number, string> = {};
  const crear: number[] = [];
  for (const [fila, eleccion] of seleccion.revision) {
    if (eleccion === CREAR) {
      if (modo === "SINCRONIZACION") crear.push(fila);
    } else {
      vincular[fila] = eleccion;
    }
  }
  return {
    aprobarSeguras: seleccion.aprobarSeguras,
    noAprobar: [...seleccion.noAprobar].sort((a, b) => a - b),
    vincular,
    crearNuevos: modo === "SINCRONIZACION" && seleccion.crearNuevos,
    noCrear: [...seleccion.noCrear].sort((a, b) => a - b),
    crear: crear.sort((a, b) => a - b),
    aceptarAdvertencias: seleccion.aceptarTodas,
    aceptar: [...seleccion.aceptar].sort((a, b) => a - b),
  };
}

/**
 * Un producto de mezzi elegido para dos filas: el backend lo rechaza (un
 * producto se vincula con uno solo); la pantalla lo dice antes.
 */
export function elegidosRepetidos(seleccion: SeleccionLucia): string[] {
  const vistos = new Map<string, number>();
  for (const eleccion of seleccion.revision.values()) {
    if (eleccion === CREAR) continue;
    vistos.set(eleccion, (vistos.get(eleccion) ?? 0) + 1);
  }
  return [...vistos.entries()].filter(([, n]) => n > 1).map(([id]) => id);
}

/** Si la fila tiene advertencias que hay que aceptar para aplicar sus datos. */
export function pideAceptar(fila: FilaLucia): boolean {
  return fila.advertencias.some((a) => a.pideAceptar);
}

/** Termino la aplicacion (bien o mal) y ya no hay que seguir preguntando. */
export function terminada(i: ImportacionLucia, ahora: number = Date.now()): boolean {
  if (i.estado !== "APLICANDO") return true;
  return interrumpida(i, ahora);
}

/** APLICANDO con el reclamo vencido: se corto y se puede retomar confirmando otra vez. */
export function interrumpida(i: ImportacionLucia, ahora: number = Date.now()): boolean {
  return i.estado === "APLICANDO" && i.reclamadaHasta !== null && Date.parse(i.reclamadaHasta) < ahora;
}

/** "Codigo de barras" y no "codigoDeBarras"; lo que llega del backend ya viene en palabras salvo algunas claves. */
export function nombreDelCampo(campo: string): string {
  return campo.charAt(0).toUpperCase() + campo.slice(1);
}

/** Cuantas filas de cada clase, en el orden de las pestanas, sin las vacias. */
export function pestanas(resumen: Record<string, number>): { clase: ClaseLucia; cuantas: number }[] {
  return ORDEN_DE_CLASES.map((clase) => ({ clase, cuantas: resumen[clase] ?? 0 })).filter((p) => p.cuantas > 0);
}

/** Un vinculado que no viene en el archivo, con su producto de mezzi como esta hoy. */
export interface AusenteLucia {
  luciaId: number;
  codigo: string | null;
  nombre: string | null;
  productId: string | null;
  sku: string | null;
  titulo: string | null;
}
