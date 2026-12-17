/**
 * Importar kits y combos desde el reporte "Listado de Combos/Kits" de Lucia
 * (V307): lo que devuelve el backend y como se muestra.
 */

export interface ProductoBreveKit {
  id: string;
  titulo: string | null;
  sku: string | null;
}

export interface CandidatoKit {
  luciaId: number;
  productoId: string | null;
  codigo: string | null;
  barras: string | null;
  nombre: string | null;
  producto: ProductoBreveKit | null;
}

export interface IdentificacionKit {
  producto: ProductoBreveKit | null;
  luciaId: number | null;
  /** CODIGO_Y_BARRAS | CODIGO_Y_NOMBRE | MANUAL | PENDIENTE */
  metodo: string;
  detalle: string | null;
  resuelta: boolean;
  /** Un dato util (codigo de barras, nombre) contradice al candidato. */
  contradice: boolean;
  candidatos: CandidatoKit[];
}

export interface ComponenteKitImportado {
  posicion: number;
  fila: number;
  codigo: string | null;
  barras: string | null;
  nombre: string | null;
  cantidad: number | null;
  error: string | null;
  identificacion: IdentificacionKit;
}

export interface KitImportado {
  posicion: number;
  fila: number;
  codigo: string | null;
  barras: string | null;
  nombre: string | null;
  tipo: "KIT" | "COMBO";
  precio: string | null;
  estadoReportado: string | null;
  /** NUEVO | SIN_CAMBIOS | CAMBIA | INCOMPLETO | SIN_COMPONENTES | KIT_NO_EXISTE | KIT_AMBIGUO | ERROR */
  clase: string;
  estadoNuevo: string;
  kit: IdentificacionKit;
  componentes: ComponenteKitImportado[];
  cambios: string[];
  avisos: string[];
  /** Al aplicar: CREADO | ACTUALIZADO | SIN_CAMBIOS | PENDIENTE | OMITIDO | FALLIDO */
  resultado: string | null;
  detalleDelResultado: string | null;
}

export interface ImportacionKits {
  id: string;
  empresa: string;
  /** PREVISTA | APLICADA | DESCARTADA */
  estado: string;
  archivo: string | null;
  creadaEn: string;
  confirmadaEn: string | null;
  terminadaEn: string | null;
  kits: number;
  resumen: Record<string, number>;
  resultado: Record<string, unknown>;
  error: string | null;
  avisos: string[];
  filas: KitImportado[];
}

/** Las elecciones a mano: por kit (posicion) y por componente ("kit:componente"), el id de Lucia. */
export interface EleccionesKits {
  kits: Record<string, number>;
  componentes: Record<string, number>;
}

export const CLASE_KIT: Record<string, { label: string; ayuda: string }> = {
  NUEVO: { label: "Nuevo kit", ayuda: "Se reconoce como kit por primera vez, con su composicion completa." },
  SIN_CAMBIOS: { label: "Sin cambios", ayuda: "Ya era kit y su composicion es la misma." },
  CAMBIA: { label: "Cambia", ayuda: "Ya era kit y su composicion cambia." },
  INCOMPLETO: { label: "Incompleto", ayuda: "Tiene componentes sin vincular: no se vende hasta resolverlos." },
  SIN_COMPONENTES: { label: "Sin componentes", ayuda: "Lucia no le da componentes: queda como kit no vendible." },
  KIT_NO_EXISTE: {
    label: "No existe en Mezzi",
    ayuda: "Ningun producto vinculado es este kit: sincroniza antes el catalogo general de Lucia.",
  },
  KIT_AMBIGUO: { label: "Elegir el kit", ayuda: "No se sabe con seguridad que producto es: eligelo a mano." },
  ERROR: { label: "Con error", ayuda: "El reporte trae un dato invalido (una cantidad): no se aplica." },
};

export const METODO_KIT: Record<string, string> = {
  CODIGO_Y_BARRAS: "Codigo y codigo de barras",
  CODIGO_Y_NOMBRE: "Codigo y nombre",
  MANUAL: "Elegido a mano",
  PENDIENTE: "Sin vincular",
};

export const RESULTADO_KIT: Record<string, string> = {
  CREADO: "Kit creado",
  ACTUALIZADO: "Composicion actualizada",
  SIN_CAMBIOS: "Sin cambios",
  PENDIENTE: "Se conservo la anterior (pendiente de conciliar)",
  OMITIDO: "No se aplico",
  FALLIDO: "Fallo",
};

/** La llave de un componente en las elecciones. */
export function llaveDeComponente(kit: number, componente: number) {
  return `${kit}:${componente}`;
}
