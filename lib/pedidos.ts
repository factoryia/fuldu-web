import type { StatusTone } from "@/lib/admin/nav";
import type {
  Order,
  OrderCommercialCustomer,
  OrderCustomerLink,
  OrderPaymentMethod,
  OrderShortfall,
  OrderShortfallStatus,
  OrderStatus,
} from "@/types";

/**
 * Lo que se dice de un pedido, en el panel y en la pagina de gracias.
 *
 * Aqui no hay React: son las palabras y los colores de cada estado, para que
 * la lista, el detalle y la pagina publica cuenten lo mismo.
 */

export const ESTADOS_DE_PEDIDO: OrderStatus[] = ["PENDING", "PAID", "FULFILLED", "CANCELLED"];

export const ESTADO_PEDIDO_LABEL: Record<OrderStatus, string> = {
  PENDING: "Pendiente de pago",
  PAID: "Pagado",
  FULFILLED: "Entregado",
  CANCELLED: "Cancelado",
};

export const ESTADO_PEDIDO_TONO: Record<OrderStatus, StatusTone> = {
  PENDING: "pending",
  PAID: "paid",
  FULFILLED: "delivered",
  CANCELLED: "cancelled",
};

export const METODO_PAGO_LABEL: Record<OrderPaymentMethod, string> = {
  WOMPI: "Wompi",
  BOLD: "Bold",
  WHATSAPP: "WhatsApp",
};

/**
 * Los pasos que puede dar un pedido desde cada estado, en el orden de los botones. Confirmar el pago ya no es uno de
 * ellos (bloque 01 de pagos): va por la seccion Pago, con su evidencia y el permiso de validar pagos.
 */
export type TransicionDePedido = "FULFILLED" | "CANCELLED";

export const TRANSICION_LABEL: Record<TransicionDePedido, string> = {
  FULFILLED: "Marcar entregado",
  CANCELLED: "Cancelar",
};

/** Los faltantes que todavia piden intervencion (el pedido debe esas unidades). */
export function faltantesAbiertos(p: Order): OrderShortfall[] {
  return (p.shortfalls ?? []).filter((f) => f.status === "OPEN");
}

/** Cuantas unidades debe el pedido por falta de stock. */
export function unidadesFaltantes(p: Order): number {
  return faltantesAbiertos(p).reduce((suma, f) => suma + f.missing, 0);
}

export const ESTADO_FALTANTE_LABEL: Record<OrderShortfallStatus, string> = {
  OPEN: "Pendiente",
  FILLED: "Despachado",
  WAIVED: "Cerrado sin despachar",
  CANCELLED: "Pedido cancelado",
};

export function transicionesDe(status: OrderStatus): TransicionDePedido[] {
  switch (status) {
    case "PENDING":
      return ["CANCELLED"];
    case "PAID":
      return ["FULFILLED"];
    default:
      return [];
  }
}

/**
 * Lo que ve el cliente en la pagina de gracias.
 *
 * "Entregado" tambien cuenta como pagado: al cliente le importa si su pago
 * entro, no la logistica del negocio.
 */
export function textoDeEstadoPublico(status: OrderStatus): {
  titulo: string;
  detalle: string;
  tono: "ok" | "espera" | "cancelado";
} {
  switch (status) {
    case "PAID":
    case "FULFILLED":
      return {
        titulo: "Pagado",
        detalle: "Recibimos tu pago. El negocio ya tiene tu pedido.",
        tono: "ok",
      };
    case "CANCELLED":
      return {
        titulo: "Cancelado",
        detalle: "Este pedido fue cancelado. Si pagaste, escribe al negocio con tu numero de pedido.",
        tono: "cancelado",
      };
    default:
      return {
        titulo: "Pendiente de pago",
        detalle:
          "Aun no nos llega la confirmacion del pago. Si ya pagaste, puede tardar unos minutos; recarga esta pagina.",
        tono: "espera",
      };
  }
}

/** Mas recientes primero, aunque el servidor ya lo haga: la pantalla no depende de eso. */
export function ordenarPedidos(pedidos: Order[]): Order[] {
  return [...pedidos].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/** Filtro por estado y texto (numero, cliente, telefono, correo). */
export function filtrarPedidos(
  pedidos: Order[],
  filtro: { status?: OrderStatus | ""; q?: string },
): Order[] {
  const q = (filtro.q ?? "").trim().toLowerCase();
  return pedidos.filter((p) => {
    if (filtro.status && p.status !== filtro.status) return false;
    if (!q) return true;
    const campos = [
      p.numeroLegible,
      String(p.number),
      p.customer.name,
      p.customer.phone,
      p.customer.email ?? "",
      p.providerReference ?? "",
    ];
    return campos.some((c) => c.toLowerCase().includes(q));
  });
}

/**
 * De donde llego el pedido, con el origen guardado (V220): la tienda de mezzi, un sitio con IA o el chat donde lo
 * registro el agente. Sin origen guardado (los de antes), "Sin registrar": no se adivina.
 */
export function origenDelPedido(pedido: Pick<Order, "conversationId" | "sourceChannel" | "origin">): string {
  if (!pedido.conversationId) {
    if (pedido.origin === "SITE") return "Sitio web";
    if (pedido.origin === "STORE") return "Tienda";
    if (pedido.origin === "CHAT") return "Chat con el agente";
    if (pedido.origin === "PANEL") return "Panel administrativo";
    return "Sin registrar";
  }
  switch (pedido.sourceChannel) {
    case "META":
    case "YCLOUD":
    case "TWILIO":
      return "Chat de WhatsApp con el agente";
    case "INSTAGRAM":
      return "Chat de Instagram con el agente";
    case "FACEBOOK":
      return "Chat de Messenger con el agente";
    default:
      return "Chat con el agente";
  }
}

/** Como se verifico que el pedido es de su cliente comercial (V295), dicho para el equipo. */
export const VINCULO_LABEL: Record<OrderCustomerLink, string> = {
  CHANNEL: "Verificado por WhatsApp: el pedido lo hizo el numero del cliente",
  PANEL: "Elegido por el equipo al registrar el pedido",
  SESSION: "El cliente compro con su cuenta",
  MANUAL_LINK: "Vinculado a mano por el equipo",
};

/**
 * El tipo con que compro, si se sabe. Un vinculo a mano nunca lo trae (no hay evidencia de cual tenia), y los
 * demas solo si el cliente tenia tipo en ese momento.
 */
export function tipoAlComprar(cliente: OrderCommercialCustomer): string {
  if (cliente.typeNameAtPurchase) return cliente.typeNameAtPurchase;
  return cliente.link === "MANUAL_LINK" ? "No se sabe (se vinculo despues)" : "Sin tipo";
}

/** Lo que se ahorro el cliente: la suma de los descuentos de las lineas. */
export function descuentoDe(pedido: Pick<Order, "items">): number {
  return pedido.items.reduce((s, i) => s + (i.lineDiscountCents ?? 0), 0);
}

/**
 * Como se paga. Uno registrado desde el panel no tiene pasarela: lo confirma el
 * equipo, como los del chat, y no "por WhatsApp" aunque se guarde igual.
 */
export function pagoDelPedido(pedido: Pick<Order, "paymentMethod" | "origin">): string {
  if (pedido.origin === "PANEL" && pedido.paymentMethod === "WHATSAPP") return "Lo confirma el equipo";
  return METODO_PAGO_LABEL[pedido.paymentMethod];
}

/** Si el envio tiene destino y todavia no tiene valor: lo fija un asesor. */
export function envioPorConfirmar(pedido: Pick<Order, "shippingDestination" | "shippingCents">): boolean {
  return Boolean(pedido.shippingDestination) && (pedido.shippingCents ?? null) === null;
}

/** Cantidad total de unidades de un pedido: "3 productos". */
export function unidadesDe(pedido: Pick<Order, "items">): number {
  return pedido.items.reduce((s, i) => s + i.quantity, 0);
}
