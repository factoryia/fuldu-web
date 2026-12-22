"use server";

import { revalidatePath } from "next/cache";

import {
  BackendError,
  borrarConexionLucia,
  crearClaveDeStockLucia,
  elegirSedeWebLucia,
  encenderLucia,
  getInformeDeStockLucia,
  getPedidoEnLucia,
  pedirInformeDeStockLucia,
  reenviarPedidoALucia,
  saveConexionLucia,
  type ConexionLuciaInput,
} from "@/lib/api";
import type {
  ClaveDeStockLucia,
  ConexionLucia,
  EstadoDelInformeDeStockLucia,
  PedidoEnLucia,
  StockDesdeLucia,
} from "@/types";

export type LuciaResult<T> = { ok: true; valor: T } | { ok: false; message: string };

function fallo<T>(e: unknown, porDefecto: string): LuciaResult<T> {
  return { ok: false, message: e instanceof BackendError ? e.message : porDefecto };
}

export async function guardarLuciaAction(
  businessId: string,
  datos: ConexionLuciaInput,
): Promise<LuciaResult<ConexionLucia>> {
  try {
    const valor = await saveConexionLucia(businessId, datos);
    revalidatePath("/admin/ajustes/facturacion");
    return { ok: true, valor };
  } catch (e) {
    return fallo(e, "No se pudo guardar la conexion con Lucia");
  }
}

export async function encenderLuciaAction(businessId: string, activo: boolean): Promise<LuciaResult<ConexionLucia>> {
  try {
    const valor = await encenderLucia(businessId, activo);
    revalidatePath("/admin/ajustes/facturacion");
    return { ok: true, valor };
  } catch (e) {
    return fallo(e, "No se pudo cambiar la conexion con Lucia");
  }
}

export async function borrarLuciaAction(businessId: string): Promise<LuciaResult<null>> {
  try {
    await borrarConexionLucia(businessId);
    revalidatePath("/admin/ajustes/facturacion");
    return { ok: true, valor: null };
  } catch (e) {
    return fallo(e, "No se pudo quitar la conexion con Lucia");
  }
}

export async function pedidoEnLuciaAction(businessId: string, orderId: string): Promise<LuciaResult<PedidoEnLucia>> {
  try {
    return { ok: true, valor: await getPedidoEnLucia(businessId, orderId) };
  } catch (e) {
    return fallo(e, "No se pudo consultar Lucia");
  }
}

export async function reenviarALuciaAction(businessId: string, orderId: string): Promise<LuciaResult<PedidoEnLucia>> {
  try {
    return { ok: true, valor: await reenviarPedidoALucia(businessId, orderId) };
  } catch (e) {
    return fallo(e, "No se pudo mandar el pedido a Lucia");
  }
}

/** Una clave nueva para que Lucia mande el stock. La anterior deja de servir. */
export async function crearClaveDeStockLuciaAction(businessId: string): Promise<LuciaResult<ClaveDeStockLucia>> {
  try {
    const valor = await crearClaveDeStockLucia(businessId);
    revalidatePath("/admin/productos/lucia");
    return { ok: true, valor };
  } catch (e) {
    return fallo(e, "No se pudo crear la clave");
  }
}

export async function elegirSedeWebLuciaAction(
  businessId: string,
  sedeWeb: string | null,
): Promise<LuciaResult<StockDesdeLucia>> {
  try {
    const valor = await elegirSedeWebLucia(businessId, sedeWeb);
    revalidatePath("/admin/productos/lucia");
    return { ok: true, valor };
  } catch (e) {
    return fallo(e, "No se pudo guardar la sede");
  }
}

/** Empieza el cruce del stock de mezzi contra Lucia. Solo lee: no cambia ningun producto. */
export async function pedirInformeDeStockLuciaAction(
  businessId: string,
): Promise<LuciaResult<EstadoDelInformeDeStockLucia>> {
  try {
    return { ok: true, valor: await pedirInformeDeStockLucia(businessId) };
  } catch (e) {
    return fallo(e, "No se pudo empezar la comparacion con Lucia");
  }
}

/** Como va el cruce (o el ultimo que se hizo). null = no se ha hecho ninguno. */
export async function consultarInformeDeStockLuciaAction(
  businessId: string,
): Promise<LuciaResult<EstadoDelInformeDeStockLucia | null>> {
  try {
    return { ok: true, valor: await getInformeDeStockLucia(businessId) };
  } catch (e) {
    return fallo(e, "No se pudo consultar la comparacion con Lucia");
  }
}
