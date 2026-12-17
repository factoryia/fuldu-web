"use server";

import { revalidatePath } from "next/cache";

import {
  BackendError,
  borrarConexionSiigo,
  conectarSiigo,
  elegirEnSiigo,
  encenderSiigo,
  getOpcionesDeSiigo,
  getPedidoEnSiigo,
  reenviarPedidoASiigo,
  resolverPedidoEnSiigo,
  traerProductosDeSiigo,
  type EleccionDeSiigo,
} from "@/lib/api";
import type { ConexionSiigo, OpcionesDeSiigo, PedidoEnSiigo, ProductosDeSiigo } from "@/types";

export type SiigoResult<T> = { ok: true; valor: T } | { ok: false; message: string };

async function intentar<T>(hacer: () => Promise<T>, porDefecto: string): Promise<SiigoResult<T>> {
  try {
    return { ok: true, valor: await hacer() };
  } catch (e) {
    return { ok: false, message: e instanceof BackendError ? e.message : porDefecto };
  }
}

async function cambiar<T>(hacer: () => Promise<T>, porDefecto: string): Promise<SiigoResult<T>> {
  const r = await intentar(hacer, porDefecto);
  if (r.ok) revalidatePath("/ajustes/complementos/siigo");
  return r;
}

export async function conectarSiigoAction(
  businessId: string,
  username: string,
  accessKey: string,
): Promise<SiigoResult<ConexionSiigo>> {
  return cambiar(() => conectarSiigo(businessId, username, accessKey), "No se pudo conectar con Siigo");
}

export async function opcionesDeSiigoAction(businessId: string): Promise<SiigoResult<OpcionesDeSiigo>> {
  return intentar(() => getOpcionesDeSiigo(businessId), "No se pudo leer la cuenta de Siigo");
}

export async function elegirEnSiigoAction(
  businessId: string,
  eleccion: EleccionDeSiigo,
): Promise<SiigoResult<ConexionSiigo>> {
  return cambiar(() => elegirEnSiigo(businessId, eleccion), "No se pudo guardar");
}

export async function encenderSiigoAction(businessId: string, activo: boolean): Promise<SiigoResult<ConexionSiigo>> {
  return cambiar(() => encenderSiigo(businessId, activo), "No se pudo cambiar la conexion con Siigo");
}

export async function borrarSiigoAction(businessId: string): Promise<SiigoResult<null>> {
  return cambiar(async () => {
    await borrarConexionSiigo(businessId);
    return null;
  }, "No se pudo quitar la conexion con Siigo");
}

export async function traerProductosDeSiigoAction(
  businessId: string,
  conExistencias: boolean,
): Promise<SiigoResult<ProductosDeSiigo>> {
  return intentar(() => traerProductosDeSiigo(businessId, conExistencias), "No se pudieron traer los productos");
}

export async function pedidoEnSiigoAction(businessId: string, orderId: string): Promise<SiigoResult<PedidoEnSiigo>> {
  return intentar(() => getPedidoEnSiigo(businessId, orderId), "No se pudo consultar Siigo");
}

export async function reenviarASiigoAction(businessId: string, orderId: string): Promise<SiigoResult<PedidoEnSiigo>> {
  return intentar(() => reenviarPedidoASiigo(businessId, orderId), "No se pudo facturar en Siigo");
}

export async function resolverEnSiigoAction(
  businessId: string,
  orderId: string,
  created: boolean,
  number: string,
): Promise<SiigoResult<PedidoEnSiigo>> {
  return intentar(() => resolverPedidoEnSiigo(businessId, orderId, created, number), "No se pudo guardar");
}
