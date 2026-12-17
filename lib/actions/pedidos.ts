"use server";

import { revalidatePath } from "next/cache";

import {
  BackendError,
  confirmOrderPayment,
  createPanelOrder,
  getOrder,
  getOrderPayment,
  getPaymentProofUrl,
  getPanelOrderCatalog,
  linkOrderCustomer,
  listCustomers,
  resolveOrderShortfall,
  setOrderShipping,
  setOrderStatus,
  quotePanelOrder,
  rejectPaymentProof,
  retryOrderNotice,
  getOrderNoticeTemplates,
  setOrderNoticeTemplate,
  removeOrderNoticeTemplate,
} from "@/lib/api";
import type { ConfirmOrderPaymentInput } from "@/lib/api";
import type { PanelCatalogPage, PanelQuote } from "@/lib/admin/pedido-del-panel";
import type { TransicionDePedido } from "@/lib/pedidos";
import type {
  Customer,
  Order,
  OrderCustomerNotice,
  OrderNoticeTemplate,
  OrderPayment,
  PaymentRejectionReason,
} from "@/types";

export type PedidoResult = { ok: true; pedido: Order } | { ok: false; message: string };

/**
 * Vincula a mano un pedido sin cliente a un cliente del registro (V295). El backend valida que pedido y cliente
 * sean del negocio, que el pedido no sea ya de otro cliente, y deja el rastro en la bitacora.
 */
export async function vincularClientePedidoAction(
  businessId: string,
  orderId: string,
  customerId: string,
  motivo: string | null,
): Promise<PedidoResult> {
  try {
    const pedido = await linkOrderCustomer(businessId, orderId, customerId, motivo?.trim() || null);
    revalidatePath("/admin/pedidos");
    revalidatePath("/admin/clientes");
    return { ok: true, pedido };
  } catch (e) {
    const message = e instanceof BackendError ? e.message : "No se pudo vincular el pedido";
    return { ok: false, message };
  }
}

export type BusquedaDeClientes = { ok: true; clientes: Customer[] } | { ok: false; message: string };

/** Clientes del registro que coinciden con el texto, para elegir a cual vincular un pedido. Solo lee. */
export async function buscarClientesParaVincularAction(businessId: string, texto: string): Promise<BusquedaDeClientes> {
  const q = texto.trim();
  if (q.length < 2) return { ok: true, clientes: [] };
  try {
    const pagina = await listCustomers(businessId, { q, page: 0, size: 8 });
    return { ok: true, clientes: pagina.items };
  } catch (e) {
    const message = e instanceof BackendError ? e.message : "No se pudieron buscar los clientes";
    return { ok: false, message };
  }
}

/**
 * Cambia el estado de un pedido desde el panel: entregar o cancelar. Confirmar un
 * pago va por {@link confirmarPagoAction}, con su evidencia (bloque 01 de pagos).
 */
export async function cambiarEstadoPedidoAction(
  businessId: string,
  orderId: string,
  status: TransicionDePedido,
): Promise<PedidoResult> {
  try {
    const pedido = await setOrderStatus(businessId, orderId, status);
    revalidatePath("/admin/pedidos");
    revalidatePath("/admin/finanzas");
    return { ok: true, pedido };
  } catch (e) {
    const message = e instanceof BackendError ? e.message : "No se pudo cambiar el estado del pedido";
    return { ok: false, message };
  }
}

/**
 * Regulariza el faltante de inventario de un producto de un pedido pagado:
 * despacharlo ahora (descuenta del stock) o cerrarlo sin despachar con una
 * nota. Ninguna de las dos devuelve plata: mezzi no hace reembolsos.
 */
export async function regularizarFaltanteAction(
  businessId: string,
  orderId: string,
  productId: string,
  accion: "FILL" | "WAIVE",
  nota: string | null,
): Promise<PedidoResult> {
  try {
    const pedido = await resolveOrderShortfall(businessId, orderId, productId, accion, nota?.trim() || null);
    revalidatePath("/admin/pedidos");
    revalidatePath("/admin/productos");
    return { ok: true, pedido };
  } catch (e) {
    const message = e instanceof BackendError ? e.message : "No se pudo regularizar el faltante";
    return { ok: false, message };
  }
}

/**
 * Fija el envio de un pedido del chat que quedo "por confirmar" (el municipio
 * no estaba en las tarifas) o lo corrige. El backend vuelve a sumar el total.
 */
export async function fijarEnvioPedidoAction(
  businessId: string,
  orderId: string,
  shippingCents: number,
): Promise<PedidoResult> {
  try {
    const pedido = await setOrderShipping(businessId, orderId, shippingCents);
    revalidatePath("/admin/pedidos");
    return { ok: true, pedido };
  } catch (e) {
    const message = e instanceof BackendError ? e.message : "No se pudo guardar el envio del pedido";
    return { ok: false, message };
  }
}

// ---- Crear pedido desde el panel (Fase 3A). Todo pide POST_PEDIDOS en el backend. ----

export type CatalogoDelPanel = { ok: true; pagina: PanelCatalogPage } | { ok: false; message: string };

/** Productos publicados para armar el pedido. Solo lee. */
export async function catalogoParaPedidoAction(
  businessId: string,
  texto: string,
  pagina = 0,
): Promise<CatalogoDelPanel> {
  try {
    return { ok: true, pagina: await getPanelOrderCatalog(businessId, texto, pagina) };
  } catch (e) {
    return { ok: false, message: e instanceof BackendError ? e.message : "No se pudieron buscar los productos" };
  }
}

export type CotizacionDelPanel = { ok: true; cotizacion: PanelQuote } | { ok: false; message: string };

/** La cotizacion del servidor para ese cliente y ese carrito. No guarda nada. */
export async function cotizarPedidoDelPanelAction(
  businessId: string,
  customerId: string,
  items: { productId: string; quantity: number }[],
): Promise<CotizacionDelPanel> {
  try {
    return { ok: true, cotizacion: await quotePanelOrder(businessId, customerId, items) };
  } catch (e) {
    return { ok: false, message: e instanceof BackendError ? e.message : "No se pudo cotizar el pedido" };
  }
}

/**
 * El resultado de confirmar. Si cambio algo desde la cotizacion (409 TOTAL_CAMBIO) vuelve la cotizacion de ahora,
 * para ensenarla y pedir otra confirmacion. "incierto" es un corte sin respuesta: el pedido pudo crearse, y se
 * reintenta con la MISMA llave para no duplicarlo.
 */
export type CreacionDelPanel =
  | { ok: true; pedido: Order }
  | { ok: false; codigo: "TOTAL_CAMBIO"; message: string; cotizacion: PanelQuote | null }
  | { ok: false; codigo: "IDEMPOTENCY_KEY_REUSED" | "COTIZACION_INVALIDA" | "incierto" | "otro"; message: string };

export async function crearPedidoDelPanelAction(
  businessId: string,
  pedido: {
    customerId: string;
    items: { productId: string; quantity: number }[];
    quoteToken: string;
    idempotencyKey: string;
    shippingDestination: string | null;
    address: string | null;
    notes: string | null;
  },
): Promise<CreacionDelPanel> {
  try {
    const creado = await createPanelOrder(businessId, pedido);
    revalidatePath("/admin/pedidos");
    revalidatePath("/admin/clientes");
    return { ok: true, pedido: creado };
  } catch (e) {
    if (!(e instanceof BackendError)) {
      return { ok: false, codigo: "incierto", message: "No hubo respuesta. Reintenta: no se creara dos veces." };
    }
    if (e.code === "TOTAL_CAMBIO") {
      const cuerpo = e.cuerpo as { quote?: PanelQuote } | undefined;
      return { ok: false, codigo: "TOTAL_CAMBIO", message: e.message, cotizacion: cuerpo?.quote ?? null };
    }
    if (e.status === 503 || e.status === 502 || e.status === 504) {
      return { ok: false, codigo: "incierto", message: "No hubo respuesta. Reintenta: no se creara dos veces." };
    }
    if (e.code === "IDEMPOTENCY_KEY_REUSED" || e.code === "COTIZACION_INVALIDA") {
      return { ok: false, codigo: e.code, message: e.message };
    }
    return { ok: false, codigo: "otro", message: e.message };
  }
}

// ---- El pago del pedido (bloque 01 de pagos). Ver: GET_PEDIDOS; validar: CONFIRM_PAGO_PEDIDOS en el backend. ----

export type PagoResult =
  | { ok: true; pago: OrderPayment }
  /** `referenciaRepetida`: pedidos (P-0000) donde ya se uso esa referencia; se confirma solo con la revision anotada. */
  | { ok: false; message: string; referenciaRepetida?: string[] };

/** El pedido como quedo (tras confirmar su pago: estado, fecha de pago y faltantes). Solo lee. */
export async function pedidoAction(businessId: string, orderId: string): Promise<PedidoResult> {
  try {
    return { ok: true, pedido: await getOrder(businessId, orderId) };
  } catch (e) {
    return { ok: false, message: e instanceof BackendError ? e.message : "No se pudo leer el pedido" };
  }
}

/** En que va el pago de un pedido: comprobantes, confirmacion, total por aceptar y avisos. Solo lee. */
export async function pagoDelPedidoAction(businessId: string, orderId: string): Promise<PagoResult> {
  try {
    return { ok: true, pago: await getOrderPayment(businessId, orderId) };
  } catch (e) {
    return { ok: false, message: e instanceof BackendError ? e.message : "No se pudo leer el pago del pedido" };
  }
}

/**
 * Confirma el pago con su evidencia. El backend comprueba el total, descuenta el inventario una sola vez, manda la
 * venta a Lucia si esta conectada y le avisa al cliente.
 */
export async function confirmarPagoAction(
  businessId: string,
  orderId: string,
  datos: ConfirmOrderPaymentInput,
): Promise<PagoResult> {
  try {
    const pago = await confirmOrderPayment(businessId, orderId, datos);
    revalidatePath("/admin/pedidos");
    revalidatePath("/admin/finanzas");
    return { ok: true, pago };
  } catch (e) {
    if (e instanceof BackendError && e.status === 409 && e.code === "reference_reused") {
      const cuerpo = e.cuerpo as { orders?: unknown } | undefined;
      const pedidos = Array.isArray(cuerpo?.orders) ? cuerpo.orders.filter((p) => typeof p === "string") : [];
      return { ok: false, message: e.message, referenciaRepetida: pedidos };
    }
    return { ok: false, message: e instanceof BackendError ? e.message : "No se pudo confirmar el pago" };
  }
}

/** Rechaza un comprobante: el pedido sigue pendiente y al cliente se le explica sin la nota interna. */
export async function rechazarComprobanteAction(
  businessId: string,
  orderId: string,
  proofId: string,
  motivo: PaymentRejectionReason,
  nota: string | null,
): Promise<PagoResult> {
  try {
    const pago = await rejectPaymentProof(businessId, orderId, proofId, motivo, nota?.trim() || null);
    revalidatePath("/admin/pedidos");
    return { ok: true, pago };
  } catch (e) {
    return { ok: false, message: e instanceof BackendError ? e.message : "No se pudo rechazar el comprobante" };
  }
}

/** Reintenta un aviso al cliente que no salio. Solo el mensaje: el pago, el inventario y Lucia no se tocan. */
export async function reintentarAvisoAction(
  businessId: string,
  orderId: string,
  evento: OrderCustomerNotice["event"],
): Promise<PagoResult> {
  try {
    const pago = await retryOrderNotice(businessId, orderId, evento);
    revalidatePath("/admin/pedidos");
    return { ok: true, pago };
  } catch (e) {
    return { ok: false, message: e instanceof BackendError ? e.message : "No se pudo reenviar el aviso" };
  }
}

export type PlantillasDeAvisosResult =
  | { ok: true; plantillas: OrderNoticeTemplate[] }
  | { ok: false; message: string };

/** Las plantillas de WhatsApp de cada aviso del pedido, con las que se pueden elegir. Solo lee. */
export async function plantillasDeAvisosAction(businessId: string): Promise<PlantillasDeAvisosResult> {
  try {
    return { ok: true, plantillas: await getOrderNoticeTemplates(businessId) };
  } catch (e) {
    return { ok: false, message: e instanceof BackendError ? e.message : "No se pudieron leer las plantillas" };
  }
}

/** Elige (o quita, con nombre null) la plantilla de un aviso. El backend valida aprobada, utilidad y parametros. */
export async function elegirPlantillaDeAvisoAction(
  businessId: string,
  evento: OrderCustomerNotice["event"],
  nombre: string | null,
  idioma: string | null,
): Promise<PlantillasDeAvisosResult> {
  try {
    const plantillas = nombre
      ? await setOrderNoticeTemplate(businessId, evento, nombre, idioma)
      : await removeOrderNoticeTemplate(businessId, evento);
    return { ok: true, plantillas };
  } catch (e) {
    return { ok: false, message: e instanceof BackendError ? e.message : "No se pudo guardar la plantilla" };
  }
}

export type EnlaceResult = { ok: true; url: string } | { ok: false; message: string };

/** Un enlace firmado y corto para abrir el archivo del comprobante. */
export async function enlaceDelComprobanteAction(
  businessId: string,
  orderId: string,
  proofId: string,
): Promise<EnlaceResult> {
  try {
    return { ok: true, url: (await getPaymentProofUrl(businessId, orderId, proofId)).url };
  } catch (e) {
    return { ok: false, message: e instanceof BackendError ? e.message : "No se pudo abrir el comprobante" };
  }
}
