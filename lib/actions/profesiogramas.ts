"use server";

import { revalidatePath } from "next/cache";

import {
  agregarCelularDeProfesiogramas,
  BackendError,
  buscarEmpresasConProfesiograma,
  confirmarConsultaDeProfesiograma,
  consultarProfesiograma,
  escalarConsultaDeProfesiograma,
  guardarFuenteDeProfesiogramas,
  procesarVersionDeProfesiograma,
  quitarCelularDeProfesiogramas,
  rechazarVersionDeProfesiograma,
  sincronizarProfesiogramas,
  subirProfesiograma,
  validarVersionDeProfesiograma,
  type FuenteDeProfesiogramasInput,
} from "@/lib/api";
import type {
  CelularDeProfesiogramas,
  DocumentoDeProfesiograma,
  FuenteDeProfesiogramas,
  RespuestaDeProfesiograma,
  VersionDeProfesiograma,
} from "@/types";

export type ResultadoProf<T> = { ok: true; valor: T } | { ok: false; message: string };

const RUTA = "/profesiogramas";

function fallo<T>(e: unknown, porDefecto: string): ResultadoProf<T> {
  return { ok: false, message: e instanceof BackendError ? e.message : porDefecto };
}

export async function buscarEmpresasAction(businessId: string, q: string): Promise<ResultadoProf<DocumentoDeProfesiograma[]>> {
  try {
    return { ok: true, valor: await buscarEmpresasConProfesiograma(businessId, q) };
  } catch (e) {
    return fallo(e, "No se pudieron buscar las empresas");
  }
}

export async function consultarProfesiogramaAction(
  businessId: string,
  datos: { documentoId: string; cargo: string; tipo: string; ordenRef?: string },
): Promise<ResultadoProf<RespuestaDeProfesiograma>> {
  try {
    return { ok: true, valor: await consultarProfesiograma(businessId, datos) };
  } catch (e) {
    return fallo(e, "No se pudo consultar el profesiograma");
  }
}

export async function confirmarConsultaAction(businessId: string, consultaId: string): Promise<ResultadoProf<true>> {
  try {
    await confirmarConsultaDeProfesiograma(businessId, consultaId);
    return { ok: true, valor: true };
  } catch (e) {
    return fallo(e, "No se pudo confirmar");
  }
}

export async function escalarConsultaAction(businessId: string, consultaId: string, motivo: string): Promise<ResultadoProf<true>> {
  try {
    await escalarConsultaDeProfesiograma(businessId, consultaId, motivo);
    return { ok: true, valor: true };
  } catch (e) {
    return fallo(e, "No se pudo escalar");
  }
}

export async function guardarFuenteAction(
  businessId: string,
  datos: FuenteDeProfesiogramasInput,
): Promise<ResultadoProf<FuenteDeProfesiogramas>> {
  try {
    const valor = await guardarFuenteDeProfesiogramas(businessId, datos);
    revalidatePath(RUTA);
    return { ok: true, valor };
  } catch (e) {
    return fallo(e, "No se pudo guardar la conexión con la intranet");
  }
}

export async function sincronizarAction(businessId: string): Promise<ResultadoProf<string>> {
  try {
    const r = await sincronizarProfesiogramas(businessId);
    revalidatePath(RUTA);
    if (r.resultado === "FAILED") return { ok: false, message: r.detalles[0] ?? "La intranet no respondió." };
    return {
      ok: true,
      valor: `${r.documentos} documentos: ${r.nuevos} nuevos, ${r.cambiados} cambiados, ${r.inactivados} ya no están`
        + (r.errores ? `, ${r.errores} con error` : ""),
    };
  } catch (e) {
    return fallo(e, "No se pudo sincronizar");
  }
}

export async function agregarCelularAction(
  businessId: string,
  telefono: string,
  nombre: string,
): Promise<ResultadoProf<CelularDeProfesiogramas[]>> {
  try {
    const valor = await agregarCelularDeProfesiogramas(businessId, telefono, nombre.trim() || null);
    revalidatePath(RUTA);
    return { ok: true, valor };
  } catch (e) {
    return fallo(e, "No se pudo agregar el celular");
  }
}

export async function quitarCelularAction(businessId: string, id: string): Promise<ResultadoProf<CelularDeProfesiogramas[]>> {
  try {
    const valor = await quitarCelularDeProfesiogramas(businessId, id);
    revalidatePath(RUTA);
    return { ok: true, valor };
  } catch (e) {
    return fallo(e, "No se pudo quitar el celular");
  }
}

export async function subirProfesiogramaAction(businessId: string, datos: FormData): Promise<ResultadoProf<VersionDeProfesiograma>> {
  const archivo = datos.get("file");
  const empresa = String(datos.get("empresa") ?? "").trim();
  if (!(archivo instanceof File) || archivo.size === 0) return { ok: false, message: "Elige el archivo." };
  if (!empresa) return { ok: false, message: "Escribe la empresa." };
  try {
    const valor = await subirProfesiograma(businessId, archivo, empresa);
    revalidatePath(RUTA);
    return { ok: true, valor };
  } catch (e) {
    return fallo(e, "No se pudo subir el profesiograma");
  }
}

export async function procesarVersionAction(businessId: string, versionId: string): Promise<ResultadoProf<VersionDeProfesiograma>> {
  try {
    const valor = await procesarVersionDeProfesiograma(businessId, versionId);
    revalidatePath(RUTA);
    revalidatePath(`${RUTA}/versiones/${versionId}`);
    return { ok: true, valor };
  } catch (e) {
    return fallo(e, "No se pudo leer la versión");
  }
}

export async function validarVersionAction(businessId: string, versionId: string): Promise<ResultadoProf<VersionDeProfesiograma>> {
  try {
    const valor = await validarVersionDeProfesiograma(businessId, versionId);
    revalidatePath(RUTA);
    revalidatePath(`${RUTA}/versiones/${versionId}`);
    return { ok: true, valor };
  } catch (e) {
    return fallo(e, "No se pudo validar");
  }
}

export async function rechazarVersionAction(businessId: string, versionId: string, motivo: string): Promise<ResultadoProf<VersionDeProfesiograma>> {
  try {
    const valor = await rechazarVersionDeProfesiograma(businessId, versionId, motivo);
    revalidatePath(RUTA);
    revalidatePath(`${RUTA}/versiones/${versionId}`);
    return { ok: true, valor };
  } catch (e) {
    return fallo(e, "No se pudo rechazar");
  }
}
