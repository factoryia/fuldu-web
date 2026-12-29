import type {
  AvisoDeFlota,
  AvisoDeMantenimiento,
  CategoriaDeDocumento,
  ClaseDeEquipo,
  ClienteDeTransporteInput,
  Conductor,
  ContratoInput,
  DocumentoDeFlota,
  DuenoDeDocumento,
  EquipoInput,
  ExigenciaDeServicio,
  FotoDeFlota,
  EstadoDePunto,
  ListaDeFlota,
  NivelDeCombustible,
  ResultadoDePreoperacional,
  TipoDeContrato,
  TipoDeDocumentoDeFlota,
  TipoDeMantenimiento,
  Vehiculo,
} from "@/types";

/** Como se llama y como se pinta cada cosa de la flota. Las reglas (que vence, que falta) son del backend. */

export const ESTADO_VEHICULO: Record<Vehiculo["estado"], string> = {
  DISPONIBLE: "Disponible",
  EN_SERVICIO: "En servicio",
  MANTENIMIENTO: "En mantenimiento",
  SUSPENDIDO: "Suspendido",
  RETIRADO: "Retirado",
};

export const ESTADO_CONDUCTOR: Record<Conductor["estado"], string> = {
  ACTIVO: "Activo",
  SUSPENDIDO: "Suspendido",
  INACTIVO: "Inactivo",
};

export const PROPIEDAD: Record<Vehiculo["propiedad"], string> = {
  PROPIO: "Propio",
  AFILIADO: "Afiliado",
  TERCERO: "De un tercero",
};

export const TIPO_DOCUMENTO: Record<Conductor["tipoDocumento"], string> = {
  CC: "Cédula de ciudadanía",
  CE: "Cédula de extranjería",
  PPT: "Permiso por protección temporal",
  PA: "Pasaporte",
};

export const USO: Record<Vehiculo["uso"], string> = { EMPRESA: "Empresa", PARTICULAR: "Particular" };

export const SERVICIO: Record<NonNullable<Vehiculo["servicio"]>, string> = {
  PUBLICO: "Público",
  PARTICULAR: "Particular",
  OFICIAL: "Oficial",
  DIPLOMATICO: "Diplomático",
};

export const FOTOS_DEL_VEHICULO: readonly { tipo: FotoDeFlota; label: string }[] = [
  { tipo: "FOTO_FRONTAL", label: "Frontal" },
  { tipo: "FOTO_TRASERA", label: "Trasera" },
  { tipo: "FOTO_IZQUIERDA", label: "Izquierda" },
  { tipo: "FOTO_DERECHA", label: "Derecha" },
  { tipo: "FOTO_INTERIOR", label: "Interior" },
  { tipo: "FOTO_PLACA", label: "Placa" },
];

export const esFoto = (d: Pick<DocumentoDeFlota, "tipo">) => d.tipo.startsWith("FOTO_");

export const CATEGORIA: Record<CategoriaDeDocumento, string> = {
  DOCUMENTOS_PERSONALES: "Documentos personales",
  AFILIACIONES: "Afiliaciones",
  CURSOS: "Cursos",
  EXAMENES: "Exámenes",
  CONTRATO: "Contrato",
  SEGURIDAD_SOCIAL: "Seguridad social",
  HOJA_DE_VIDA: "Hoja de vida",
  RESIDENCIA: "Residencia",
};

/** Donde va cada uno si no se dice otra cosa; el resto son documentos personales. */
export const CATEGORIA_DE_TIPO: Partial<Record<TipoDeDocumentoDeFlota, CategoriaDeDocumento>> = {
  EXAMEN_MEDICO: "EXAMENES",
  CURSO_SEGURIDAD_VIAL: "CURSOS",
  CURSO: "CURSOS",
  CARNE_CURSO: "CURSOS",
};

export const CATEGORIAS_DE_LICENCIA = ["A1", "A2", "B1", "B2", "B3", "C1", "C2", "C3"] as const;

export const esPoliza = (tipo: TipoDeDocumentoDeFlota) =>
  tipo === "POLIZA_CONTRACTUAL" || tipo === "POLIZA_EXTRACONTRACTUAL";

/** Lo que un vehiculo particular no necesita. La regla de los avisos es del backend; esto solo pinta "No aplica". */
export const soloDeEmpresa = (tipo: TipoDeDocumentoDeFlota) => tipo === "TARJETA_OPERACION" || esPoliza(tipo);

/** Los documentos de cada quien; `vence` es si el backend exige la fecha de vencimiento. */
export const DOCUMENTOS: Record<
  DuenoDeDocumento,
  readonly { tipo: TipoDeDocumentoDeFlota; label: string; vence: boolean }[]
> = {
  VEHICULO: [
    { tipo: "SOAT", label: "SOAT", vence: true },
    { tipo: "REVISION_TECNICOMECANICA", label: "Revisión técnico-mecánica", vence: true },
    { tipo: "TARJETA_OPERACION", label: "Tarjeta de operación", vence: true },
    { tipo: "POLIZA_CONTRACTUAL", label: "Póliza contractual", vence: true },
    { tipo: "POLIZA_EXTRACONTRACTUAL", label: "Póliza extracontractual", vence: true },
    { tipo: "LICENCIA_TRANSITO", label: "Licencia de tránsito", vence: false },
    { tipo: "CERTIFICADO_GPS", label: "Certificado del GPS", vence: false },
    { tipo: "SOPORTE_COMBUSTIBLE", label: "Soporte de combustible", vence: false },
    { tipo: "OTRO", label: "Otro", vence: false },
  ],
  CONDUCTOR: [
    { tipo: "LICENCIA_CONDUCCION", label: "Licencia de conducción", vence: true },
    { tipo: "EXAMEN_MEDICO", label: "Examen médico", vence: true },
    { tipo: "CURSO_SEGURIDAD_VIAL", label: "Curso de seguridad vial", vence: false },
    { tipo: "CEDULA", label: "Documento de identidad", vence: false },
    { tipo: "CURSO", label: "Otro curso", vence: false },
    { tipo: "CARNE_CURSO", label: "Carné de un curso", vence: false },
    { tipo: "OTRO", label: "Otro", vence: false },
  ],
};

/** Los que tienen una luz propia en la ficha. Los del GPS, el combustible y los cursos se ven en su seccion. */
export const enElSemaforo = (tipo: TipoDeDocumentoDeFlota) =>
  !["OTRO", "CERTIFICADO_GPS", "SOPORTE_COMBUSTIBLE", "CURSO", "CARNE_CURSO"].includes(tipo);

/** Su etiqueta sola no dice que es: el backend exige el nombre. */
export const pideNombre = (tipo: TipoDeDocumentoDeFlota) => tipo === "OTRO" || tipo === "CURSO" || tipo === "CARNE_CURSO";

/** El nombre con el que se guardo: la etiqueta de un carne es "Carné de" y el curso. */
export const nombreDe = (d: Pick<DocumentoDeFlota, "tipo" | "etiqueta">) =>
  d.tipo === "CARNE_CURSO" ? d.etiqueta.replace(/^Carné de /, "") : pideNombre(d.tipo) ? d.etiqueta : "";

/** La misma fecha, tantos meses despues; el 31 cae en el ultimo dia si ese mes no lo tiene. */
export function masMeses(iso: string, meses: number): string {
  const [a, m, d] = iso.split("-").map(Number);
  const ultimo = new Date(Date.UTC(a, m - 1 + meses + 1, 0)).getUTCDate();
  return new Date(Date.UTC(a, m - 1 + meses, Math.min(d, ultimo))).toISOString().slice(0, 10);
}

export const LISTA_DE_FLOTA: Record<ListaDeFlota, string> = {
  CURSO: "Cursos",
  GPS: "Tipos de GPS",
  COMBUSTIBLE: "Medios de combustible",
};

export const TIENE: Record<EquipoInput["tiene"], string> = { SI: "Sí", NO: "No", NO_APLICA: "No aplica" };

export const ESTADO_EQUIPO: Record<EquipoInput["estado"], string> = {
  ACTIVO: "Activo",
  INACTIVO: "Inactivo",
  EN_REVISION: "En revisión",
  SUSPENDIDO: "Suspendido",
  PERDIDO: "Perdido",
  EN_TRAMITE: "En trámite",
};

export const ESTADOS_DE_EQUIPO: Record<ClaseDeEquipo, readonly EquipoInput["estado"][]> = {
  GPS: ["ACTIVO", "INACTIVO", "EN_REVISION"],
  COMBUSTIBLE: ["ACTIVO", "SUSPENDIDO", "PERDIDO", "EN_TRAMITE"],
};

export const COMBUSTIBLE: Record<NonNullable<EquipoInput["combustible"]>, string> = {
  CORRIENTE: "Corriente",
  DIESEL: "Diésel",
  GNV: "Gas natural (GNV)",
  ELECTRICO: "Eléctrico",
  MIXTO: "Mixto",
};

/** "10 ene 2027". La fecha viene sin hora: se lee en UTC para que no se corra un dia. */
export function fechaCorta(iso: string): string {
  return new Intl.DateTimeFormat("es-CO", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${iso}T00:00:00Z`));
}

/** "Venció hace 3 días", "Vence hoy", "Vence en 1 día", "Falta". */
export function cuando(aviso: Pick<AvisoDeFlota, "dias">): string {
  if (aviso.dias == null) return "Falta";
  const n = Math.abs(aviso.dias);
  const plazo = `${n} ${n === 1 ? "día" : "días"}`;
  if (aviso.dias < 0) return `Venció hace ${plazo}`;
  return aviso.dias === 0 ? "Vence hoy" : `Vence en ${plazo}`;
}

/** Los avisos o los documentos de cada ficha, en el orden en que llegan. */
export function agruparPorDueno<T extends { duenoId: string }>(cosas: readonly T[]): Map<string, T[]> {
  const mapa = new Map<string, T[]>();
  for (const c of cosas) {
    const suyas = mapa.get(c.duenoId);
    if (suyas) suyas.push(c);
    else mapa.set(c.duenoId, [c]);
  }
  return mapa;
}

/**
 * Los documentos que ya tienen uno que vence mas tarde: el SOAT del ano pasado
 * se conserva, pero no se cuenta como vencido.
 */
export function reemplazados(documentos: readonly DocumentoDeFlota[]): Set<string> {
  const viejos = new Set<string>();
  const vigente = new Map<string, DocumentoDeFlota>();
  for (const d of documentos) {
    if (!d.vence) continue;
    const clave = d.etiqueta.toLowerCase();
    const otro = vigente.get(clave);
    if (!otro) vigente.set(clave, d);
    else if (d.vence > otro.vence!) {
      viejos.add(otro.id);
      vigente.set(clave, d);
    } else viejos.add(d.id);
  }
  return viejos;
}

/** Hoy en Colombia, como lo escribe el backend: 2026-12-26. */
export function hoyEnColombia(ahora = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota" }).format(ahora);
}

/** Un numero con sus puntos: 48.200. */
export const miles = (n: number) => new Intl.NumberFormat("es-CO").format(n);

export interface Vigencia {
  nivel: "AL_DIA" | "POR_VENCER" | "VENCIDO" | "FALTA" | "SIN_CARGAR" | "SIN_FECHA" | "NO_APLICA";
  /** El que manda: de varios iguales, el que vence mas tarde. */
  documento: DocumentoDeFlota | null;
  dias: number | null;
}

/** Como esta un documento de una ficha. Los 30 dias son los mismos con los que avisa el backend. */
export function vigencia(
  documentos: readonly DocumentoDeFlota[],
  tipo: TipoDeDocumentoDeFlota,
  hoy: string,
  uso: Vehiculo["uso"] = "EMPRESA",
): Vigencia {
  if (uso === "PARTICULAR" && soloDeEmpresa(tipo)) return { nivel: "NO_APLICA", documento: null, dias: null };
  let documento: DocumentoDeFlota | null = null;
  for (const d of documentos) {
    if (d.tipo === tipo && (!documento || (d.vence ?? "") > (documento.vence ?? ""))) documento = d;
  }
  // Los dos sin los que no se puede salir: el backend avisa si no estan.
  if (!documento) {
    return { nivel: tipo === "SOAT" || tipo === "LICENCIA_CONDUCCION" ? "FALTA" : "SIN_CARGAR", documento, dias: null };
  }
  if (!documento.vence) return { nivel: "SIN_FECHA", documento, dias: null };
  const dias = Math.round((Date.parse(documento.vence) - Date.parse(hoy)) / 86_400_000);
  return { nivel: dias < 0 ? "VENCIDO" : dias <= 30 ? "POR_VENCER" : "AL_DIA", documento, dias };
}

/** El del otro lado de la asignacion: el conductor de un vehiculo o el vehiculo de un conductor. */
export interface Asignable {
  id: string;
  nombre: string;
  detalle: string;
  /** Activo: se puede asignar. Los demas solo ponen el nombre en la historia. */
  activo: boolean;
}

export function vehiculoAsignable(v: Vehiculo): Asignable {
  return { id: v.id, nombre: v.placa, detalle: [v.marca, v.linea].filter(Boolean).join(" "), activo: v.estado !== "RETIRADO" };
}

export function conductorAsignable(c: Conductor): Asignable {
  return {
    id: c.id,
    nombre: `${c.nombres} ${c.apellidos}`,
    detalle: `${c.tipoDocumento} ${c.documento}${c.estado === "ACTIVO" ? "" : ` · ${ESTADO_CONDUCTOR[c.estado]}`}`,
    activo: c.estado === "ACTIVO",
  };
}

export const MANTENIMIENTO: Record<TipoDeMantenimiento, string> = {
  REVISION_PREVENTIVA: "Revisión preventiva",
  CAMBIO_ACEITE: "Cambio de aceite",
  FILTROS: "Filtros",
  LLANTAS: "Llantas",
  FRENOS: "Frenos",
  SUSPENSION: "Suspensión",
  REFRIGERANTE: "Refrigerante",
  ALINEACION: "Alineación",
  REVISION_TECNICOMECANICA: "Revisión técnico-mecánica",
  OTRO: "Otro",
};

export const pesos = (n: number) => `$${miles(n)}`;

/** "Pasado por 3 días", "En 200 km", "Hoy". Con fecha y kilometraje, los dos. */
export function cuandoToca(a: Pick<AvisoDeMantenimiento, "dias" | "kilometros">): string {
  const partes: string[] = [];
  const decir = (n: number, unidad: string) => (n < 0 ? `Pasado por ${unidad}` : `En ${unidad}`);
  if (a.dias != null) {
    const n = Math.abs(a.dias);
    partes.push(a.dias === 0 ? "Hoy" : decir(a.dias, `${n} ${n === 1 ? "día" : "días"}`));
  }
  if (a.kilometros != null) {
    partes.push(a.kilometros === 0 ? "Ya cumplió el kilometraje" : decir(a.kilometros, `${miles(Math.abs(a.kilometros))} km`));
  }
  return partes.join(" · ");
}

export const RESULTADO: Record<ResultadoDePreoperacional, { label: string; variant: "success" | "warning" | "danger" }> = {
  APTO: { label: "Apto", variant: "success" },
  APTO_CON_OBSERVACIONES: { label: "Apto con observaciones", variant: "warning" },
  NO_APTO: { label: "No apto", variant: "danger" },
};

export const NIVEL_COMBUSTIBLE: Record<NivelDeCombustible, string> = {
  VACIO: "Vacío",
  CUARTO: "1/4",
  MEDIO: "1/2",
  TRES_CUARTOS: "3/4",
  LLENO: "Lleno",
};

export const ESTADO_PUNTO: Record<EstadoDePunto, string> = { BUENO: "Bueno", MALO: "Malo", NO_APLICA: "No aplica" };

/** "26 dic, 7:05 a. m.", en Colombia aunque el servidor este en otra zona. */
export function fechaYHora(instante: string): string {
  return new Intl.DateTimeFormat("es-CO", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "America/Bogota",
  }).format(new Date(instante));
}

/** Abre WhatsApp con el mensaje escrito; si el contacto no es un telefono, sin destinatario. */
export function whatsappCon(texto: string, contacto: string | null): string {
  const n = (contacto ?? "").replace(/\D/g, "");
  const numero = n.length === 10 ? `57${n}` : n.length > 10 && n.length <= 15 ? n : "";
  return `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;
}

export const DOCUMENTO_DE_CLIENTE: Record<ClienteDeTransporteInput["tipoDocumento"], string> = {
  NIT: "NIT",
  CEDULA: "Cédula",
  PASAPORTE: "Pasaporte",
};

export const PERSONA: Record<ClienteDeTransporteInput["persona"], string> = { JURIDICA: "Jurídica", NATURAL: "Natural" };

export const TIPO_CONTRATO: Record<TipoDeContrato, string> = {
  EMPRESARIAL: "Empresarial",
  ESCOLAR: "Escolar",
  GRUPO_ESPECIFICO: "Grupo específico",
  TURISMO: "Turismo",
  OCASIONAL: "Ocasional",
};

export const ESTADO_CONTRATO: Record<
  ContratoInput["estado"],
  { label: string; variant: "success" | "neutral" | "danger" }
> = {
  ACTIVO: { label: "Activo", variant: "success" },
  INACTIVO: { label: "Inactivo", variant: "neutral" },
  COMPLETADO: { label: "Completado", variant: "neutral" },
  VENCIDO: { label: "Vencido", variant: "danger" },
};

export const EXIGE: Record<ExigenciaDeServicio, string> = {
  GPS: "GPS activo (cualquiera)",
  GPS_ESPECIFICO: "GPS de un tipo específico",
  COMBUSTIBLE: "Tag de combustible activo",
  CURSO: "Curso (cualquiera)",
  CURSO_ESPECIFICO: "Curso específico",
};

/** De que lista sale lo especifico. */
export const LISTA_DE_EXIGENCIA: Partial<Record<ExigenciaDeServicio, ListaDeFlota>> = {
  GPS_ESPECIFICO: "GPS",
  CURSO_ESPECIFICO: "CURSO",
};

/** Lo escrito en un formulario; un campo vacio es null. */
export function camposDe(formulario: HTMLFormElement): (campo: string) => string | null {
  const datos = new FormData(formulario);
  return (campo) => String(datos.get(campo) ?? "").trim() || null;
}
