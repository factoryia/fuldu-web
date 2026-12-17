"use server";

import { revalidatePath } from "next/cache";

import {
  BackendError,
  acceptOrderDispatch,
  confirmOrderShipment,
  decideOrderDispatch,
  getLuciaLocationLinks,
  getOrderDispatch,
  recalculateOrderDispatch,
  registerOrderDelivery,
  registerOrderReturn,
  resolveOrderLucia,
  retryOrderDispatchLucia,
  saveLuciaLocationLinks,
  setDispatchOperation,
  setOrderPaymentTiming,
  startOrderPreparation,
} from "@/lib/api";
import type {
  DecisionDeDespacho,
  DespachoDelPedido,
  ModalidadDePago,
  VinculosConLucia,
} from "@/lib/admin/despacho-del-pedido";
import type { DispatchStatus } from "@/lib/admin/reglas-de-despacho";

export type DespachoResult =
  | { ok: true; despacho: DespachoDelPedido }
  | { ok: false; message: string; status?: number; code?: string };

function fallo(e: unknown, porDefecto: string): { ok: false; message: string; status?: number; code?: string } {
  if (e instanceof BackendError) return { ok: false, message: e.message, status: e.status, code: e.code };
  return { ok: false, message: porDefecto };
}

async function con(f: () => Promise<DespachoDelPedido>, porDefecto: string, escribe = true): Promise<DespachoResult> {
  try {
    const despacho = await f();
    if (escribe) revalidatePath("/admin/pedidos");
    return { ok: true, despacho };
  } catch (e) {
    return fallo(e, porDefecto);
  }
}

/** Lee la asignacion y el despacho del pedido (recomienda si hace falta). */
export async function despachoDelPedidoAction(businessId: string, orderId: string): Promise<DespachoResult> {
  return con(() => getOrderDispatch(businessId, orderId), "No se pudo leer la asignacion del pedido", false);
}

export async function recalcularDespachoAction(businessId: string, orderId: string): Promise<DespachoResult> {
  return con(() => recalculateOrderDispatch(businessId, orderId), "No se pudo recalcular la recomendacion");
}

export async function aceptarDespachoAction(businessId: string, orderId: string, version: number): Promise<DespachoResult> {
  return con(() => acceptOrderDispatch(businessId, orderId, version), "No se pudo aceptar la recomendacion");
}

export async function decidirDespachoAction(
  businessId: string,
  orderId: string,
  decision: DecisionDeDespacho,
): Promise<DespachoResult> {
  return con(() => decideOrderDispatch(businessId, orderId, decision), "No se pudo guardar la asignacion");
}

export async function modalidadDePagoAction(
  businessId: string,
  orderId: string,
  modalidad: ModalidadDePago,
): Promise<DespachoResult> {
  return con(() => setOrderPaymentTiming(businessId, orderId, modalidad), "No se pudo cambiar la modalidad de pago");
}

export async function iniciarPreparacionAction(
  businessId: string,
  orderId: string,
  version: number,
): Promise<DespachoResult> {
  return con(() => startOrderPreparation(businessId, orderId, version), "No se pudo iniciar la preparacion");
}

export async function confirmarDespachoAction(
  businessId: string,
  orderId: string,
  version: number,
): Promise<DespachoResult> {
  return con(() => confirmOrderShipment(businessId, orderId, version), "No se pudo confirmar el despacho");
}

export async function registrarEntregaAction(
  businessId: string,
  orderId: string,
  version: number,
): Promise<DespachoResult> {
  return con(() => registerOrderDelivery(businessId, orderId, version), "No se pudo registrar la entrega");
}

/** Se reviso en Lucia: entro (o se registro a mano alla) o no entro. Queda en la bitacora con la nota. */
export async function resolverLuciaAction(
  businessId: string,
  orderId: string,
  entro: boolean,
  consecutivo: number | null,
  nota: string,
): Promise<DespachoResult> {
  return con(
    () => resolveOrderLucia(businessId, orderId, { registered: entro, consecutive: consecutivo, note: nota }),
    "No se pudo guardar la resolucion de Lucia",
  );
}

export async function registrarDevolucionAction(businessId: string, orderId: string): Promise<DespachoResult> {
  return con(() => registerOrderReturn(businessId, orderId), "No se pudo registrar la devolucion");
}

export async function reintentarLuciaDelDespachoAction(businessId: string, orderId: string): Promise<DespachoResult> {
  return con(() => retryOrderDispatchLucia(businessId, orderId), "No se pudo reintentar el registro en Lucia");
}

export type VinculosResult = { ok: true; vinculos: VinculosConLucia } | { ok: false; message: string };

export async function vinculosConLuciaAction(businessId: string): Promise<VinculosResult> {
  try {
    return { ok: true, vinculos: await getLuciaLocationLinks(businessId) };
  } catch (e) {
    return { ok: false, message: e instanceof BackendError ? e.message : "No se pudieron leer los vinculos" };
  }
}

export async function guardarVinculosConLuciaAction(
  businessId: string,
  sucursales: Record<string, number | null>,
): Promise<VinculosResult> {
  try {
    const vinculos = await saveLuciaLocationLinks(businessId, sucursales);
    revalidatePath("/admin/inventario/despacho");
    return { ok: true, vinculos };
  } catch (e) {
    return { ok: false, message: e instanceof BackendError ? e.message : "No se pudieron guardar los vinculos" };
  }
}

export type OperacionResult = { ok: true; estado: DispatchStatus } | { ok: false; message: string };

/** Enciende o apaga el motor en los pedidos reales. */
export async function operarMotorAction(businessId: string, encender: boolean): Promise<OperacionResult> {
  try {
    const estado = await setDispatchOperation(businessId, encender);
    revalidatePath("/admin/inventario/despacho");
    revalidatePath("/admin/pedidos");
    return { ok: true, estado };
  } catch (e) {
    return { ok: false, message: e instanceof BackendError ? e.message : "No se pudo cambiar el motor" };
  }
}
