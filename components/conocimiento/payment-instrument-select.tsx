"use client";

import { useState, useTransition } from "react";
import { Landmark } from "lucide-react";

import { setPaymentInstrumentAction } from "@/lib/actions/knowledge";
import { SelectNative } from "@/components/ui/select-native";
import type { KnowledgeDocument, PaymentInstrument } from "@/types";

/**
 * Si este documento sirve para pagar: un QR, una cuenta bancaria, un enlace o
 * instrucciones de pago.
 *
 * El caso que lo pidio: el QR de pagos de The Body Shop solo se reconocia por
 * su nombre ("QR y metodo de pagos"). Con un nombre generico ("Documento
 * oficial") el agente lo habria mandado a quien pedia el enlace de la tienda.
 * Marcado como de cobro, sale solo cuando el cliente quiere pagar y hay un
 * pedido que cobrar, se llame como se llame.
 *
 * Un documento sin clasificar no se presume informativo: si parece de pago, o
 * si el cliente esta pagando, se protege igual. Por eso se avisa cuando uno
 * que se puede enviar sigue sin clasificar.
 */
export function PaymentInstrumentSelect({
  businessId,
  document,
}: {
  businessId: string;
  document: KnowledgeDocument;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const actual: PaymentInstrument = document.paymentInstrument ?? "SIN_CLASIFICAR";

  function guardar(valor: PaymentInstrument) {
    startTransition(async () => {
      const r = await setPaymentInstrumentAction(businessId, document.id, valor);
      setError(r.ok ? null : r.message);
    });
  }

  const sinClasificar = actual === "SIN_CLASIFICAR";

  return (
    <span className="flex flex-wrap items-center gap-2">
      <label className="inline-flex items-center gap-1 text-xs text-muted-foreground">
        <Landmark className="size-3.5" aria-hidden />
        Para pagar
        <SelectNative
          aria-label={`Si ${document.title} sirve para pagar`}
          className="h-8 w-72 text-xs"
          value={actual}
          disabled={pending}
          onChange={(e) => guardar(e.target.value as PaymentInstrument)}
          title="Este documento contiene un QR, cuenta bancaria, enlace o instrucciones que permiten realizar un pago. Su envio estara sujeto a las reglas comerciales: solo sale cuando el cliente quiere pagar y hay un pedido que cobrar."
        >
          <option value="SIN_CLASIFICAR">Sin clasificar</option>
          <option value="GENERAL">Informativo: no sirve para pagar</option>
          <option value="COBRO">Sirve para pagar (QR, cuenta, enlace)</option>
        </SelectNative>
      </label>
      {sinClasificar && document.sendable && (
        <span className="text-[11px] text-amber-700 dark:text-amber-400">
          {document.looksLikePayment
            ? "Parece de pago: se protege como de cobro hasta que lo clasifiques"
            : "Clasificalo: si contiene datos para pagar, marcalo como de cobro"}
        </span>
      )}
      {actual === "COBRO" && (
        <span className="text-[11px] text-muted-foreground">
          Solo se envia cuando el cliente quiere pagar y hay un pedido que cobrar
        </span>
      )}
      {error && <span className="text-[11px] text-destructive">{error}</span>}
    </span>
  );
}
