"use server";

import { revalidatePath } from "next/cache";

import {
  BackendError,
  conectarTienda,
  desconectarTienda,
  guardarCatalogoMetaDeLaTienda,
  saveCatalogoDeMeta,
  sincronizarTienda,
} from "@/lib/api";
import type { SincronizacionDeTienda } from "@/types";

const RUTA = "/ajustes/complementos/tienda";

export interface TiendaConectadaState {
  error?: string;
  savedAt?: number;
  /** Lo escrito, para no obligar a reteclearlo cuando la tienda rechaza. */
  baseUrl?: string;
}

export interface SincronizarState {
  error?: string;
  resultado?: SincronizacionDeTienda;
}

export interface CatalogoMetaState {
  error?: string;
  savedAt?: number;
}

/**
 * Conecta la tienda online del negocio.
 *
 * El backend prueba las credenciales antes de guardar, asi que un error aqui
 * significa que la tienda las rechazo y que no quedo nada guardado. El mensaje
 * sale tal cual porque dice exactamente que revisar -la clave, los permisos o
 * la direccion- y un generico dejaria al dueno probando a ciegas.
 *
 * Vive aparte de `tienda.ts`, que es el editor de la tienda PUBLICA de mezzi:
 * se llaman parecido y no tienen nada que ver. Aquella pinta el escaparate que
 * publicamos nosotros; esta conecta la tienda que el negocio ya tenia.
 */
export async function conectarTiendaAction(
  businessId: string,
  _prev: TiendaConectadaState,
  formData: FormData,
): Promise<TiendaConectadaState> {
  const baseUrl = String(formData.get("baseUrl") ?? "").trim();
  const consumerKey = String(formData.get("consumerKey") ?? "").trim();
  const consumerSecret = String(formData.get("consumerSecret") ?? "").trim();

  if (!baseUrl || !consumerKey || !consumerSecret) {
    return { error: "Faltan la direccion de la tienda, la clave o el secreto.", baseUrl };
  }

  try {
    await conectarTienda(businessId, {
      provider: "WOOCOMMERCE",
      baseUrl,
      consumerKey,
      consumerSecret,
    });
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message, baseUrl };
    return { error: "No se pudo conectar la tienda. Intenta de nuevo.", baseUrl };
  }

  revalidatePath(RUTA);
  return { savedAt: Date.now() };
}

export async function desconectarTiendaAction(
  businessId: string,
  _prev: TiendaConectadaState,
): Promise<TiendaConectadaState> {
  try {
    await desconectarTienda(businessId);
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo desconectar. Intenta de nuevo." };
  }

  revalidatePath(RUTA);
  return { savedAt: Date.now() };
}

/**
 * Trae el catalogo entero de la tienda externa y lo guarda en el catalogo de
 * mezzi (con foto). El dueno lo pide a mano; no hay sincronizacion automatica.
 */
export async function sincronizarTiendaAction(
  businessId: string,
  _prev: SincronizarState,
): Promise<SincronizarState> {
  try {
    const resultado = await sincronizarTienda(businessId);
    revalidatePath(RUTA);
    return { resultado };
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo sincronizar el catalogo. Intenta de nuevo." };
  }
}

/** Guarda el Catalog ID de Meta, solo para tenerlo a la vista. */
export async function guardarCatalogoMetaAction(
  businessId: string,
  _prev: CatalogoMetaState,
  formData: FormData,
): Promise<CatalogoMetaState> {
  const metaCatalogId = String(formData.get("metaCatalogId") ?? "").trim();

  try {
    await guardarCatalogoMetaDeLaTienda(businessId, metaCatalogId);
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo guardar. Intenta de nuevo." };
  }

  revalidatePath(RUTA);
  return { savedAt: Date.now() };
}

export type CatalogoDeMetaState = { error?: string; guardadoAt?: number; catalogId?: string | null };

/** El catalogo de Meta del negocio con catalogo propio (The Body Shop, 23 oct 2026). */
export async function guardarCatalogoDeMetaAction(
  businessId: string,
  _prev: CatalogoDeMetaState,
  formData: FormData,
): Promise<CatalogoDeMetaState> {
  const catalogId = String(formData.get("catalogId") ?? "").trim();
  try {
    const r = await saveCatalogoDeMeta(businessId, catalogId);
    revalidatePath("/ajustes/complementos/tienda");
    revalidatePath("/admin/ajustes/enlace");
    return { guardadoAt: Date.now(), catalogId: r.catalogId };
  } catch (e) {
    return { error: e instanceof BackendError ? e.message : "No se pudo guardar el catálogo." };
  }
}
