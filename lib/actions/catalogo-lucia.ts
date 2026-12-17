"use server";

import { revalidatePath } from "next/cache";

import {
  BackendError,
  confirmarLucia,
  crearConciliacionLucia,
  decidirConciliacionLucia,
  agregarVarianteLucia,
  getCandidatasDelGrupoLucia,
  getGruposDeVariantesLucia,
  getOperacionesDeVariantesLucia,
  getPropuestaDeVariantesLucia,
  repartirVariantesLucia,
  revisarAgregadoLucia,
  revisarRepartoLucia,
  revisarSeparacionLucia,
  separarVariantesLucia,
  getDetalleConciliacionLucia,
  getEventosConciliacionLucia,
  getPendientesConciliacionLucia,
  getRevisionCreacionConciliacionLucia,
  getRevisionReversionLucia,
  getRevisionTrasladoConciliacionLucia,
  getRevisionVinculoConciliacionLucia,
  getUnionesConciliacionLucia,
  trasladarConciliacionLucia,
  vincularConciliacionLucia,
  descartarLucia,
  getAusenciasLucia,
  getAusentesLucia,
  getDuplicadosLucia,
  getFilasLucia,
  getHistorialLucia,
  getIdentificacionLucia,
  definirEmpresaLucia,
  quitarEmpresaLucia,
  getImportacionLucia,
  getRevisionUnionLucia,
  noEsDuplicadoLucia,
  previsualizarLucia,
  revisarAusenciaLucia,
  unirDuplicadoLucia,
} from "@/lib/api";
import type {
  AusenciaLucia,
  AusenteLucia,
  DecisionesLucia,
  DuplicadosLucia,
  FilaLucia,
  HistorialLucia,
  ImportacionLucia,
  ModoLucia,
  PaginaLucia,
  RevisionUnionLucia,
  UnionLucia,
} from "@/lib/catalogo-lucia";
import { comoParametros, type FiltroIdentificacion, type PaginaIdentificacion } from "@/lib/identificacion-lucia";
import {
  HUELLA,
  parametrosDePendientes,
  type DetalleDePendiente,
  type FiltroDePendientes,
  type HechoDeConciliacion,
  type HistorialDeConciliacion,
  type OperacionConciliacion,
  type PaginaDePendientes,
  type RevisionDeCreacion,
  type RevisionDeReversion,
  type RevisionDeTraslado,
  type RevisionDeVinculo,
  type TipoDeConflicto,
  type UnionesHechas,
} from "@/lib/conciliacion-lucia";
import type {
  Agregado,
  CandidataDelGrupo,
  GrupoConEstado,
  HechoDeVariantes,
  HistorialDeVariantes,
  PropuestaDeSeparacion,
  Reparto,
  RevisionDeAgregado,
  RevisionDeReparto,
  RevisionDeSeparacion,
  Separacion,
} from "@/lib/variantes-lucia";

export type ResultadoLucia<T> = { ok: true; valor: T } | { ok: false; message: string };

const RUTA = "/admin/productos/lucia";

function fallo<T>(e: unknown, porDefecto: string): ResultadoLucia<T> {
  return { ok: false, message: e instanceof BackendError ? e.message : porDefecto };
}

/** Sube la exportacion oficial de Lucia y devuelve la vista previa. No cambia el catalogo. */
export async function previsualizarLuciaAction(
  businessId: string,
  datos: FormData,
): Promise<ResultadoLucia<ImportacionLucia>> {
  const archivo = datos.get("file");
  const empresa = String(datos.get("empresa") ?? "").trim();
  const modo: ModoLucia = datos.get("modo") === "CONCILIACION" ? "CONCILIACION" : "SINCRONIZACION";
  if (!(archivo instanceof File) || archivo.size === 0) {
    return { ok: false, message: "Elige la exportacion de productos de Lucia (.xlsx)." };
  }
  if (!/^\d{1,18}$/.test(empresa)) {
    return { ok: false, message: "Escribe el numero de la empresa en Lucia (el de The Body Shop es 4)." };
  }
  try {
    const valor = await previsualizarLucia(businessId, archivo, empresa, modo);
    revalidatePath(RUTA);
    return { ok: true, valor };
  } catch (e) {
    return fallo(e, "No se pudo leer el archivo de Lucia");
  }
}

export async function filasLuciaAction(
  businessId: string,
  importId: string,
  filtro: { clase?: string; resultado?: string; page?: number; size?: number },
): Promise<ResultadoLucia<PaginaLucia<FilaLucia>>> {
  try {
    return { ok: true, valor: await getFilasLucia(businessId, importId, filtro) };
  } catch (e) {
    return fallo(e, "No se pudieron cargar las filas");
  }
}

export async function importacionLuciaAction(
  businessId: string,
  importId: string,
): Promise<ResultadoLucia<ImportacionLucia>> {
  try {
    return { ok: true, valor: await getImportacionLucia(businessId, importId) };
  } catch (e) {
    return fallo(e, "No se pudo consultar la importacion");
  }
}

export async function confirmarLuciaAction(
  businessId: string,
  importId: string,
  decisiones: DecisionesLucia,
): Promise<ResultadoLucia<ImportacionLucia>> {
  try {
    const valor = await confirmarLucia(businessId, importId, decisiones);
    revalidatePath(RUTA);
    revalidatePath("/admin/productos");
    return { ok: true, valor };
  } catch (e) {
    return fallo(e, "No se pudo confirmar la sincronizacion");
  }
}

export async function descartarLuciaAction(businessId: string, importId: string): Promise<ResultadoLucia<null>> {
  try {
    await descartarLucia(businessId, importId);
    revalidatePath(RUTA);
    return { ok: true, valor: null };
  } catch (e) {
    return fallo(e, "No se pudo descartar la vista previa");
  }
}

export async function historialLuciaAction(businessId: string, page: number): Promise<ResultadoLucia<HistorialLucia>> {
  try {
    return { ok: true, valor: await getHistorialLucia(businessId, page) };
  } catch (e) {
    return fallo(e, "No se pudo cargar el historial");
  }
}

export async function ausenciasLuciaAction(
  businessId: string,
  estado: string | undefined,
  page: number,
): Promise<ResultadoLucia<PaginaLucia<AusenciaLucia>>> {
  try {
    return { ok: true, valor: await getAusenciasLucia(businessId, estado, page) };
  } catch (e) {
    return fallo(e, "No se pudieron cargar las novedades");
  }
}

export async function revisarAusenciaLuciaAction(
  businessId: string,
  ausenciaId: string,
  nota: string,
): Promise<ResultadoLucia<AusenciaLucia>> {
  try {
    const valor = await revisarAusenciaLucia(businessId, ausenciaId, nota.slice(0, 500));
    revalidatePath(RUTA);
    return { ok: true, valor };
  } catch (e) {
    return fallo(e, "No se pudo marcar como revisada");
  }
}

export async function duplicadosLuciaAction(
  businessId: string,
  page: number,
  size: number,
): Promise<ResultadoLucia<DuplicadosLucia>> {
  try {
    return { ok: true, valor: await getDuplicadosLucia(businessId, page, size) };
  } catch (e) {
    return fallo(e, "No se pudieron cargar los posibles duplicados");
  }
}

/** Lo que pasaria al unir el par (bloqueos, avisos, unidades que pasan). No cambia nada. */
export async function revisarUnionLuciaAction(
  businessId: string,
  creado: string,
  existente: string,
): Promise<ResultadoLucia<RevisionUnionLucia>> {
  try {
    return { ok: true, valor: await getRevisionUnionLucia(businessId, creado, existente) };
  } catch (e) {
    return fallo(e, "No se pudo revisar la union");
  }
}

/** Une con la huella de la revision que vio la persona: si algo cambio, el backend no une. */
export async function unirDuplicadoLuciaAction(
  businessId: string,
  creado: string,
  existente: string,
  huella: string,
): Promise<ResultadoLucia<UnionLucia>> {
  try {
    const valor = await unirDuplicadoLucia(businessId, creado, existente, huella);
    revalidatePath(RUTA);
    revalidatePath("/admin/productos");
    revalidatePath("/admin/inventario");
    return { ok: true, valor };
  } catch (e) {
    return fallo(e, "No se pudieron unir los productos");
  }
}

export async function noEsDuplicadoLuciaAction(businessId: string, creado: string): Promise<ResultadoLucia<null>> {
  try {
    await noEsDuplicadoLucia(businessId, creado);
    revalidatePath(RUTA);
    return { ok: true, valor: null };
  } catch (e) {
    return fallo(e, "No se pudo marcar como otro producto");
  }
}

export async function ausentesLuciaAction(businessId: string, importId: string): Promise<ResultadoLucia<AusenteLucia[]>> {
  try {
    return { ok: true, valor: await getAusentesLucia(businessId, importId) };
  } catch (e) {
    return fallo(e, "No se pudieron cargar los productos que no aparecen");
  }
}

/**
 * Define la empresa de Lucia del negocio para identificar su catalogo. No es la
 * conexion de facturacion y no cambia productos ni vinculos.
 */
export async function definirEmpresaLuciaAction(
  businessId: string,
  empresa: string,
): Promise<{ ok: true } | { ok: false; message: string }> {
  const limpia = empresa.trim();
  if (!/^\d{1,18}$/.test(limpia)) {
    return { ok: false, message: "Escribe el numero de la empresa en Lucia (el de The Body Shop es 4)." };
  }
  try {
    await definirEmpresaLucia(businessId, limpia);
    revalidatePath(RUTA);
    return { ok: true };
  } catch (e) {
    return fallo(e, "No se pudo definir la empresa");
  }
}

/** Quita la empresa definida: vuelve a valer la del catalogo. */
export async function quitarEmpresaLuciaAction(
  businessId: string,
): Promise<{ ok: true } | { ok: false; message: string }> {
  try {
    await quitarEmpresaLucia(businessId);
    revalidatePath(RUTA);
    return { ok: true };
  } catch (e) {
    return fallo(e, "No se pudo quitar la empresa");
  }
}

/** Una pagina del diagnostico de identificacion en Lucia (Fase 1). Solo lee. */
export async function identificacionLuciaAction(
  businessId: string,
  filtro: FiltroIdentificacion,
  page: number,
): Promise<ResultadoLucia<PaginaIdentificacion>> {
  try {
    return { ok: true, valor: await getIdentificacionLucia(businessId, comoParametros(filtro), Math.max(0, page)) };
  } catch (e) {
    return fallo(e, "No se pudo cargar el diagnostico");
  }
}

// ---------------------------------------------------------------- conciliacion con Lucia (Fase 2)
//
// Toda escritura lleva la huella de la vista previa del backend y una clave de
// idempotencia: si algo cambio desde la vista previa, el backend no hace nada
// (409) y lo dice; si se repite la misma clave, no se hace dos veces.

const EMPRESA = /^\d{1,18}$/;

function referenciaValida(empresa: string, luciaId: number): string | null {
  if (!EMPRESA.test(empresa) || !Number.isSafeInteger(luciaId) || luciaId < 0) return "Referencia de Lucia invalida.";
  return null;
}

function confirmacionValida(huella: string, clave: string, motivo: string | null): string | null {
  if (!HUELLA.test(huella)) return "Vuelve a revisar antes de confirmar.";
  if (!clave.trim() || clave.length > 100) return "Vuelve a revisar antes de confirmar.";
  if (motivo !== null && motivo.length > 1000) return "El motivo es muy largo (maximo 1000 caracteres).";
  return null;
}

function limpio(motivo: string | null | undefined): string | null {
  const m = (motivo ?? "").trim();
  return m ? m : null;
}

function cambiaElCatalogo() {
  revalidatePath(RUTA);
  revalidatePath("/admin/productos");
}

/** Una pagina de referencias pendientes de conciliar, con sus candidatos. Solo lee. */
export async function pendientesConciliacionLuciaAction(
  businessId: string,
  filtro: FiltroDePendientes,
  page: number,
  size = 25,
): Promise<ResultadoLucia<PaginaDePendientes>> {
  try {
    return {
      ok: true,
      valor: await getPendientesConciliacionLucia(businessId, parametrosDePendientes(filtro), Math.max(0, page), size),
    };
  } catch (e) {
    return fallo(e, "No se pudieron cargar las referencias pendientes");
  }
}

export async function detalleConciliacionLuciaAction(
  businessId: string,
  empresa: string,
  luciaId: number,
): Promise<ResultadoLucia<DetalleDePendiente>> {
  const invalida = referenciaValida(empresa, luciaId);
  if (invalida) return { ok: false, message: invalida };
  try {
    return { ok: true, valor: await getDetalleConciliacionLucia(businessId, empresa, luciaId) };
  } catch (e) {
    return fallo(e, "No se pudo cargar la referencia");
  }
}

/** Lo que pasaria al vincular. No cambia nada. */
export async function revisarVinculoConciliacionLuciaAction(
  businessId: string,
  empresa: string,
  luciaId: number,
  producto: string,
): Promise<ResultadoLucia<RevisionDeVinculo>> {
  const invalida = referenciaValida(empresa, luciaId);
  if (invalida) return { ok: false, message: invalida };
  try {
    return { ok: true, valor: await getRevisionVinculoConciliacionLucia(businessId, empresa, luciaId, producto) };
  } catch (e) {
    return fallo(e, "No se pudo revisar el vinculo");
  }
}

export async function vincularConciliacionLuciaAction(
  businessId: string,
  empresa: string,
  luciaId: number,
  datos: { producto: string; huella: string; motivo?: string | null; clave: string },
): Promise<ResultadoLucia<HechoDeConciliacion>> {
  const motivo = limpio(datos.motivo);
  const invalida = referenciaValida(empresa, luciaId) ?? confirmacionValida(datos.huella, datos.clave, motivo);
  if (invalida) return { ok: false, message: invalida };
  try {
    const valor = await vincularConciliacionLucia(businessId, empresa, luciaId, {
      producto: datos.producto,
      huella: datos.huella,
      motivo,
      clave: datos.clave,
    });
    cambiaElCatalogo();
    return { ok: true, valor };
  } catch (e) {
    return fallo(e, "No se pudo vincular");
  }
}

/** Lo que pasaria al crear el producto desde la referencia. No cambia nada. */
export async function revisarCreacionConciliacionLuciaAction(
  businessId: string,
  empresa: string,
  luciaId: number,
): Promise<ResultadoLucia<RevisionDeCreacion>> {
  const invalida = referenciaValida(empresa, luciaId);
  if (invalida) return { ok: false, message: invalida };
  try {
    return { ok: true, valor: await getRevisionCreacionConciliacionLucia(businessId, empresa, luciaId) };
  } catch (e) {
    return fallo(e, "No se pudo revisar la creacion");
  }
}

export async function crearConciliacionLuciaAction(
  businessId: string,
  empresa: string,
  luciaId: number,
  datos: { huella: string; motivo?: string | null; clave: string },
): Promise<ResultadoLucia<HechoDeConciliacion>> {
  const motivo = limpio(datos.motivo);
  const invalida = referenciaValida(empresa, luciaId) ?? confirmacionValida(datos.huella, datos.clave, motivo);
  if (invalida) return { ok: false, message: invalida };
  try {
    const valor = await crearConciliacionLucia(businessId, empresa, luciaId, {
      huella: datos.huella,
      motivo,
      clave: datos.clave,
    });
    cambiaElCatalogo();
    return { ok: true, valor };
  } catch (e) {
    return fallo(e, "No se pudo crear el producto");
  }
}

/** Una decision que no cambia vinculos ni productos. */
export async function decidirConciliacionLuciaAction(
  businessId: string,
  empresa: string,
  luciaId: number,
  datos: {
    operacion: OperacionConciliacion;
    producto?: string | null;
    conflicto?: TipoDeConflicto | null;
    motivo?: string | null;
    clave: string;
  },
): Promise<ResultadoLucia<HechoDeConciliacion>> {
  const motivo = limpio(datos.motivo);
  const invalida = referenciaValida(empresa, luciaId);
  if (invalida) return { ok: false, message: invalida };
  if (!datos.clave.trim() || datos.clave.length > 100) return { ok: false, message: "Vuelve a intentarlo." };
  if (motivo && motivo.length > 1000) return { ok: false, message: "El motivo es muy largo (maximo 1000 caracteres)." };
  if ((datos.operacion === "DEJAR_PENDIENTE" || datos.operacion === "CONFLICTO_LUCIA") && !motivo) {
    return { ok: false, message: "Escribe el motivo." };
  }
  if (datos.operacion === "CONFLICTO_LUCIA" && !datos.conflicto) {
    return { ok: false, message: "Elige que esta mal en Lucia." };
  }
  try {
    const valor = await decidirConciliacionLucia(businessId, empresa, luciaId, {
      operacion: datos.operacion,
      producto: datos.producto ?? null,
      conflicto: datos.conflicto ?? null,
      motivo,
      clave: datos.clave,
    });
    revalidatePath(RUTA);
    return { ok: true, valor };
  } catch (e) {
    return fallo(e, "No se pudo guardar la decision");
  }
}

/** Lo que pasaria al corregir el vinculo (destino por id o por SKU). No cambia nada. */
export async function revisarTrasladoConciliacionLuciaAction(
  businessId: string,
  empresa: string,
  luciaId: number,
  destino: { id?: string; sku?: string },
  mismoArticulo = false,
): Promise<ResultadoLucia<RevisionDeTraslado>> {
  const invalida = referenciaValida(empresa, luciaId);
  if (invalida) return { ok: false, message: invalida };
  const sku = destino.sku?.trim().slice(0, 100);
  if (!destino.id && !sku) return { ok: false, message: "Escribe el SKU del producto correcto." };
  try {
    return {
      ok: true,
      valor: await getRevisionTrasladoConciliacionLucia(businessId, empresa, luciaId, { id: destino.id, sku },
        mismoArticulo === true),
    };
  } catch (e) {
    return fallo(e, "No se pudo revisar la correccion");
  }
}

export async function trasladarConciliacionLuciaAction(
  businessId: string,
  empresa: string,
  luciaId: number,
  datos: { destino: string; huella: string; motivo: string; clave: string; mismoArticulo?: boolean },
): Promise<ResultadoLucia<HechoDeConciliacion>> {
  const motivo = limpio(datos.motivo);
  if (!motivo) return { ok: false, message: "Escribe por que se corrige el vinculo." };
  const invalida = referenciaValida(empresa, luciaId) ?? confirmacionValida(datos.huella, datos.clave, motivo);
  if (invalida) return { ok: false, message: invalida };
  try {
    const valor = await trasladarConciliacionLucia(businessId, empresa, luciaId, {
      destino: datos.destino,
      huella: datos.huella,
      motivo,
      clave: datos.clave,
      ...(datos.mismoArticulo === true ? { mismoArticulo: true } : {}),
    });
    cambiaElCatalogo();
    return { ok: true, valor };
  } catch (e) {
    return fallo(e, "No se pudo corregir el vinculo");
  }
}

export async function eventosConciliacionLuciaAction(
  businessId: string,
  page: number,
): Promise<ResultadoLucia<HistorialDeConciliacion>> {
  try {
    return { ok: true, valor: await getEventosConciliacionLucia(businessId, Math.max(0, page)) };
  } catch (e) {
    return fallo(e, "No se pudo cargar el historial de decisiones");
  }
}

export async function unionesLuciaAction(businessId: string, page: number): Promise<ResultadoLucia<UnionesHechas>> {
  try {
    return { ok: true, valor: await getUnionesConciliacionLucia(businessId, Math.max(0, page)) };
  } catch (e) {
    return fallo(e, "No se pudieron cargar las uniones");
  }
}

/** Si una union se podria deshacer y como. Nunca la deshace. */
export async function revisarReversionLuciaAction(
  businessId: string,
  unionId: string,
): Promise<ResultadoLucia<RevisionDeReversion>> {
  try {
    return { ok: true, valor: await getRevisionReversionLucia(businessId, unionId) };
  } catch (e) {
    return fallo(e, "No se pudo revisar la union");
  }
}

// ---------------------------------------------------------------- variantes desde Lucia (Fase 2B)
//
// Separar y repartir llevan la huella de la vista previa del backend y una
// clave de idempotencia, como la conciliacion.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function gruposDeVariantesLuciaAction(businessId: string): Promise<ResultadoLucia<GrupoConEstado[]>> {
  try {
    return { ok: true, valor: await getGruposDeVariantesLucia(businessId) };
  } catch (e) {
    return fallo(e, "No se pudieron cargar los grupos de variantes");
  }
}

/** Las referencias de Lucia que parecen variantes del generico. Solo lee. */
export async function propuestaDeVariantesLuciaAction(
  businessId: string,
  generico: string,
): Promise<ResultadoLucia<PropuestaDeSeparacion>> {
  if (!UUID.test(generico)) return { ok: false, message: "Producto invalido." };
  try {
    return { ok: true, valor: await getPropuestaDeVariantesLucia(businessId, generico) };
  } catch (e) {
    return fallo(e, "No se pudieron cargar las variantes de Lucia");
  }
}

function separacionValida(s: Separacion): string | null {
  if (!UUID.test(s.generico)) return "Producto invalido.";
  if (s.variantes.length === 0) return "Elige al menos dos referencias de Lucia.";
  if (s.variantes.length > 30) return "Se separan hasta 30 variantes de una vez.";
  for (const v of s.variantes) {
    if (!EMPRESA.test(v.empresa) || !Number.isSafeInteger(v.luciaId) || v.luciaId <= 0) {
      return "Referencia de Lucia invalida.";
    }
    if (!v.valor.trim() || v.valor.length > 120) return `Escribe que distingue a la referencia ${v.luciaId}.`;
    if (v.accion === "ASOCIAR" && (!v.producto || !UUID.test(v.producto))) return "Elige el producto a asociar.";
  }
  return null;
}

/** Que pasaria al separar. No escribe nada. */
export async function revisarSeparacionLuciaAction(
  businessId: string,
  separacion: Separacion,
): Promise<ResultadoLucia<RevisionDeSeparacion>> {
  const invalida = separacionValida(separacion);
  if (invalida) return { ok: false, message: invalida };
  try {
    return { ok: true, valor: await revisarSeparacionLucia(businessId, separacion) };
  } catch (e) {
    return fallo(e, "No se pudo revisar la separacion");
  }
}

export async function separarVariantesLuciaAction(
  businessId: string,
  datos: { separacion: Separacion; huella: string; motivo?: string | null; clave: string },
): Promise<ResultadoLucia<HechoDeVariantes>> {
  const motivo = limpio(datos.motivo);
  const invalida = separacionValida(datos.separacion) ?? confirmacionValida(datos.huella, datos.clave, motivo);
  if (invalida) return { ok: false, message: invalida };
  try {
    const valor = await separarVariantesLucia(businessId, {
      separacion: datos.separacion,
      huella: datos.huella,
      motivo,
      clave: datos.clave,
    });
    cambiaElCatalogo();
    return { ok: true, valor };
  } catch (e) {
    return fallo(e, "No se pudo separar en variantes");
  }
}

/** Las referencias de Lucia que parecen otra variante del grupo. Solo lee. */
export async function candidatasDelGrupoLuciaAction(
  businessId: string,
  grupo: string,
): Promise<ResultadoLucia<CandidataDelGrupo[]>> {
  if (!grupo.trim() || grupo.length > 100) return { ok: false, message: "Grupo invalido." };
  try {
    return { ok: true, valor: await getCandidatasDelGrupoLucia(businessId, grupo) };
  } catch (e) {
    return fallo(e, "No se pudieron cargar las referencias de Lucia");
  }
}

function agregadoValido(a: Agregado): string | null {
  if (!a.grupo.trim() || a.grupo.length > 100) return "Grupo invalido.";
  const v = a.variante;
  if (!EMPRESA.test(v.empresa) || !Number.isSafeInteger(v.luciaId) || v.luciaId <= 0) {
    return "Referencia de Lucia invalida.";
  }
  if (!v.valor.trim() || v.valor.length > 120) return "Escribe que distingue a la variante (el tono, la talla...).";
  if (v.tipo === "OTRO" && (!v.nombre || !v.nombre.trim() || v.nombre.length > 40)) {
    return "Escribe el nombre del atributo.";
  }
  if (v.producto !== null && !UUID.test(v.producto)) return "Producto invalido.";
  return null;
}

/** Que pasaria al agregar la variante al grupo. No escribe nada. */
export async function revisarAgregadoLuciaAction(
  businessId: string,
  agregado: Agregado,
): Promise<ResultadoLucia<RevisionDeAgregado>> {
  const invalido = agregadoValido(agregado);
  if (invalido) return { ok: false, message: invalido };
  try {
    return { ok: true, valor: await revisarAgregadoLucia(businessId, agregado) };
  } catch (e) {
    return fallo(e, "No se pudo revisar la variante");
  }
}

export async function agregarVarianteLuciaAction(
  businessId: string,
  datos: { agregado: Agregado; huella: string; motivo?: string | null; clave: string },
): Promise<ResultadoLucia<HechoDeVariantes>> {
  const motivo = limpio(datos.motivo);
  const invalida = agregadoValido(datos.agregado) ?? confirmacionValida(datos.huella, datos.clave, motivo);
  if (invalida) return { ok: false, message: invalida };
  try {
    const valor = await agregarVarianteLucia(businessId, {
      agregado: datos.agregado,
      huella: datos.huella,
      motivo,
      clave: datos.clave,
    });
    cambiaElCatalogo();
    return { ok: true, valor };
  } catch (e) {
    return fallo(e, "No se pudo agregar la variante");
  }
}

function repartoValido(generico: string, repartos: Reparto[]): string | null {
  if (!UUID.test(generico)) return "Producto invalido.";
  if (repartos.length === 0) return "Di cuantas unidades pasan a cada variante.";
  if (repartos.length > 200) return "Demasiados repartos de una vez.";
  for (const r of repartos) {
    if (!UUID.test(r.ubicacion) || !UUID.test(r.variante)) return "Reparto invalido.";
    if (!Number.isSafeInteger(r.unidades) || r.unidades <= 0) return "Cada reparto pasa al menos una unidad.";
  }
  return null;
}

/** Que pasaria al repartir unidades del generico. No mueve nada. */
export async function revisarRepartoLuciaAction(
  businessId: string,
  generico: string,
  repartos: Reparto[],
): Promise<ResultadoLucia<RevisionDeReparto>> {
  const invalido = repartoValido(generico, repartos);
  if (invalido) return { ok: false, message: invalido };
  try {
    return { ok: true, valor: await revisarRepartoLucia(businessId, generico, repartos) };
  } catch (e) {
    return fallo(e, "No se pudo revisar el reparto");
  }
}

export async function repartirVariantesLuciaAction(
  businessId: string,
  datos: { generico: string; repartos: Reparto[]; huella: string; motivo?: string | null; clave: string },
): Promise<ResultadoLucia<HechoDeVariantes>> {
  const motivo = limpio(datos.motivo);
  const invalida = repartoValido(datos.generico, datos.repartos) ?? confirmacionValida(datos.huella, datos.clave, motivo);
  if (invalida) return { ok: false, message: invalida };
  try {
    const valor = await repartirVariantesLucia(businessId, {
      reparto: { generico: datos.generico, repartos: datos.repartos },
      huella: datos.huella,
      motivo,
      clave: datos.clave,
    });
    cambiaElCatalogo();
    revalidatePath("/admin/inventario");
    return { ok: true, valor };
  } catch (e) {
    return fallo(e, "No se pudieron repartir las unidades");
  }
}

export async function operacionesDeVariantesLuciaAction(
  businessId: string,
  page: number,
): Promise<ResultadoLucia<HistorialDeVariantes>> {
  try {
    return { ok: true, valor: await getOperacionesDeVariantesLucia(businessId, Math.max(0, page)) };
  } catch (e) {
    return fallo(e, "No se pudo cargar el historial de variantes");
  }
}
