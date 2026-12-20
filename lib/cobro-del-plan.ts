import type { PlanChargeStatus, PlanSubscription } from "@/types";

/**
 * Como se le cuenta al negocio (y al superadmin) en que va su mensualidad.
 *
 * Aparte de los componentes para poder probarlo sin pintar nada: es donde se
 * decide que una suscripcion "en mora" con fecha de suspension es una alerta y
 * no un detalle.
 */

export type Tono = "ok" | "aviso" | "error" | "neutro";

export interface EstadoDeSuscripcion {
  etiqueta: string;
  tono: Tono;
  /** Lineas para explicar que pasa y que sigue. */
  detalle: string[];
}

type Sub = Pick<
  PlanSubscription,
  | "status"
  | "nextChargeAt"
  | "nextRetryAt"
  | "suspendedAt"
  | "suspendsAt"
  | "lastChargeError"
  | "chargeInProgress"
  | "pendingPlanTitle"
  | "failedAttempts"
> & { provider?: PlanSubscription["provider"] };

export function fechaLarga(iso: string): string {
  return new Intl.DateTimeFormat("es-CO", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "America/Bogota",
  }).format(new Date(iso));
}

export function estadoDeSuscripcion(sub: Sub): EstadoDeSuscripcion {
  const detalle: string[] = [];

  if (sub.status === "CANCELLED") {
    return { etiqueta: "Cancelada", tono: "neutro", detalle };
  }

  if (sub.chargeInProgress) {
    detalle.push(
      "Hay un cobro en proceso. En unos minutos se confirma.",
    );
  }

  if (sub.status === "PAST_DUE") {
    if (sub.lastChargeError) detalle.push(`Motivo: ${sub.lastChargeError}`);
    if (sub.suspendedAt) {
      detalle.push(
        "Tu cuenta esta suspendida por falta de pago. Cambia la tarjeta: apenas se apruebe el cobro, se reactiva sola.",
      );
      return {
        etiqueta: "Suspendida por falta de pago",
        tono: "error",
        detalle,
      };
    }
    if (sub.nextRetryAt) {
      detalle.push(
        `Lo intentaremos otra vez el ${fechaLarga(sub.nextRetryAt)}.`,
      );
    } else {
      detalle.push("No haremos mas intentos automaticos con esta tarjeta.");
    }
    if (sub.suspendsAt) {
      detalle.push(
        `Si no se paga antes del ${fechaLarga(sub.suspendsAt)}, la cuenta se suspende.`,
      );
    }
    return { etiqueta: "Pago pendiente", tono: "aviso", detalle };
  }

  if (sub.status === "PENDING") {
    if (sub.provider === "MERCADOPAGO") {
      detalle.push(
        "Termina el pago en Mercado Pago. Apenas se apruebe, tu plan se activa solo.",
      );
      return { etiqueta: "Esperando tu pago en Mercado Pago", tono: "neutro", detalle };
    }
    return { etiqueta: "Esperando la tarjeta", tono: "neutro", detalle };
  }

  if (sub.nextChargeAt && !sub.chargeInProgress) {
    detalle.push(`Proximo cobro: ${fechaLarga(sub.nextChargeAt)}.`);
  }
  if (sub.pendingPlanTitle) {
    detalle.push(
      `Desde la proxima renovacion pasas al plan ${sub.pendingPlanTitle}.`,
    );
  }
  return { etiqueta: "Activa", tono: "ok", detalle };
}

export const ESTADO_DE_COBRO: Record<
  PlanChargeStatus,
  { etiqueta: string; tono: Tono }
> = {
  APPROVED: { etiqueta: "Pagado", tono: "ok" },
  PENDING: { etiqueta: "En proceso", tono: "neutro" },
  DECLINED: { etiqueta: "Rechazado", tono: "error" },
  VOIDED: { etiqueta: "Anulado", tono: "error" },
  ERROR: { etiqueta: "Error", tono: "error" },
};

/** "$99.000 COP" a partir de centavos. */
export function dinero(centavos: number, moneda = "COP"): string {
  const pesos = Math.round(centavos / 100);
  return `$${pesos.toLocaleString("es-CO")} ${moneda}`;
}
