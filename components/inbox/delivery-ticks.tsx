import { AlertCircle, Check, CheckCheck } from "lucide-react";

import { cn } from "@/lib/utils";
import type { Message } from "@/types";

export type DeliveryStatus = NonNullable<Message["status"]>;

/**
 * Palomitas de entrega, al estilo WhatsApp.
 *
 * Uno solo = enviado; dos grises = entregado; dos azules = leido.
 *
 * El color usa la variable CSS directa: si solo se pone la clase Tailwind
 * `text-chat-tick` y el token no entra en el CSS generado, el icono hereda
 * un gris tan apagado que parece que no hay palomitas.
 */
export function DeliveryTicks({
  status,
  className,
}: {
  status: Message["status"] | undefined;
  /** Si no hay estado, se asume enviado (saliente que ya esta en el hilo). */
  className?: string;
}) {
  const efectivo = status ?? "SENT";
  const color =
    efectivo === "READ"
      ? "var(--chat-tick-read)"
      : efectivo === "FAILED"
        ? "var(--destructive)"
        : "var(--chat-tick)";

  const base = cn("size-3.5 shrink-0", className);

  switch (efectivo) {
    case "SENT":
      return (
        <Check
          className={base}
          strokeWidth={2.75}
          style={{ color }}
          aria-label="Enviado"
        />
      );
    case "DELIVERED":
      return (
        <CheckCheck
          className={base}
          strokeWidth={2.75}
          style={{ color }}
          aria-label="Entregado"
        />
      );
    case "READ":
      return (
        <CheckCheck
          className={base}
          strokeWidth={2.75}
          style={{ color }}
          aria-label="Leido"
        />
      );
    case "FAILED":
      return (
        <AlertCircle
          className={base}
          strokeWidth={2.75}
          style={{ color }}
          aria-label="No se entrego"
        />
      );
    default:
      return null;
  }
}
