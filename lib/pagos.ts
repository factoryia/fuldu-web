import type { StatusTone } from "@/lib/admin/nav";
import type {
  ManualPaymentMethod,
  OrderCustomerNotice,
  OrderPaymentReview,
  PaymentProofStatus,
  PaymentRejectionReason,
} from "@/types";

/**
 * Textos y cuentas del pago de un pedido en el panel (bloque 01 de pagos). Recibir un comprobante no es confirmar el
 * pago: lo confirma una persona con permiso de validar pagos, con evidencia.
 */

export const ESTADO_DEL_PAGO_LABEL: Record<OrderPaymentReview, string> = {
  PENDIENTE_DE_PAGO: "Pendiente de pago",
  EN_VALIDACION: "Comprobante por validar",
  COMPROBANTE_RECHAZADO: "Comprobante rechazado",
  CONFIRMADO: "Pago confirmado",
  SIN_COBRO: "Sin cobro",
};

export const ESTADO_DEL_PAGO_TONO: Record<OrderPaymentReview, StatusTone> = {
  PENDIENTE_DE_PAGO: "neutral",
  EN_VALIDACION: "pending",
  COMPROBANTE_RECHAZADO: "cancelled",
  CONFIRMADO: "paid",
  SIN_COBRO: "neutral",
};

export const ESTADO_DEL_COMPROBANTE_LABEL: Record<PaymentProofStatus, string> = {
  POR_ACLARAR: "Por aclarar con el cliente",
  PENDIENTE: "Por validar",
  APROBADO: "Aprobado",
  RECHAZADO: "Rechazado",
  DESCARTADO: "No era un comprobante",
};

export const MOTIVO_DE_RECHAZO_LABEL: Record<PaymentRejectionReason, string> = {
  IMPORTE_INCORRECTO: "Importe incorrecto",
  ILEGIBLE: "Comprobante ilegible",
  TRANSFERENCIA_NO_IDENTIFICADA: "Transferencia no identificada",
  DESTINATARIO_INCORRECTO: "Destinatario incorrecto",
  OTRA_TRANSACCION: "Corresponde a otra transaccion",
  OTRO: "Otro motivo",
};

export const MEDIO_DE_PAGO_LABEL: Record<ManualPaymentMethod, string> = {
  TRANSFERENCIA: "Transferencia",
  QR: "Codigo QR",
  BRE_B: "Bre-B (llave)",
  CONSIGNACION: "Consignacion",
  DATAFONO: "Datafono",
  EFECTIVO: "Efectivo",
  OTRO: "Otro",
};

export const AVISO_LABEL: Record<OrderCustomerNotice["event"], string> = {
  PAGO_CONFIRMADO: "Pago confirmado",
  COMPROBANTE_RECHAZADO: "Comprobante rechazado",
  ENVIO_FIJADO: "Valor del envio y nuevo total",
  PEDIDO_CANCELADO: "Pedido cancelado",
};

export const ESTADO_DEL_AVISO_LABEL: Record<OrderCustomerNotice["status"], string> = {
  EN_CURSO: "Enviando",
  ENVIADO: "Enviado",
  FALLIDO: "No se pudo enviar",
  SIN_CANAL: "Sin chat para avisar",
};

/** Lo que dice la justificacion sin comprobante como minimo (igual que el backend). */
export const MINIMO_DE_LA_JUSTIFICACION = 15;

/**
 * Pesos escritos a mano a centavos: "85.000", "85000", "$ 85.000". Sin tope de un millon (un pedido mayorista puede
 * pasarlo). Null si no es un valor valido.
 */
export function centavosDelPago(texto: string): number | null {
  const limpio = texto.replace(/[\s$]/g, "").replace(/COP/i, "");
  if (!/^\d{1,3}([.,]\d{3})*$|^\d+$/.test(limpio)) return null;
  const pesos = Number(limpio.replace(/[.,]/g, ""));
  if (!Number.isSafeInteger(pesos) || pesos <= 0 || pesos > 1_000_000_000) return null;
  return pesos * 100;
}

/** Lo que le falta a la confirmacion para poder enviarse; null si esta completa. Igual que exige el backend. */
export function faltaParaConfirmar(f: {
  totalCents: number;
  recibidoCents: number | null;
  conComprobante: boolean;
  referencia: string;
  justificacion: string;
  verificado: boolean;
}): string | null {
  if (f.recibidoCents == null) return "Escribe el valor que recibiste.";
  if (f.recibidoCents !== f.totalCents) {
    return "El valor recibido no coincide con el total del pedido: no se puede confirmar como pagado.";
  }
  if (!f.conComprobante) {
    if (!f.referencia.trim()) return "Sin comprobante, escribe la referencia de la transaccion.";
    if (f.justificacion.trim().length < MINIMO_DE_LA_JUSTIFICACION) {
      return "Sin comprobante, explica como verificaste el pago (donde lo viste, la fecha y la hora).";
    }
  }
  if (!f.verificado) return "Confirma que verificaste que el dinero llego a la cuenta del negocio.";
  return null;
}
