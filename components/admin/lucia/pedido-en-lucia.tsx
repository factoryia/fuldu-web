"use client";

import { useEffect, useState, useTransition } from "react";
import { Receipt } from "lucide-react";

import { pedidoEnLuciaAction, reenviarALuciaAction } from "@/lib/actions/lucia";
import { ResolucionDeLucia } from "@/components/admin/lucia/resolucion-de-lucia";
import { emailDateTime } from "@/lib/format";
import { toast } from "@/lib/toast";
import { AdminButton } from "@/components/admin/admin-button";
import type { Order, PedidoEnLucia } from "@/types";

/** El estado del pedido en Lucia. Sin Lucia conectada, o sin pagar, no se ve. */
export function PedidoEnLuciaSeccion({
  businessId,
  pedido,
  puedeMandar = true,
}: {
  businessId: string;
  pedido: Order;
  /** POST_FACTURACION_TIENDA: sin el se ve el estado, pero no el boton (permisos v2). */
  puedeMandar?: boolean;
}) {
  const pagado = pedido.status === "PAID" || pedido.status === "FULFILLED";
  const [estado, setEstado] = useState<PedidoEnLucia | null>(null);
  const [pendiente, startTransition] = useTransition();

  useEffect(() => {
    if (!pagado) return;
    let vigente = true;
    pedidoEnLuciaAction(businessId, pedido.id).then((r) => {
      if (vigente && r.ok) setEstado(r.valor);
    });
    return () => {
      vigente = false;
    };
  }, [businessId, pedido.id, pedido.status, pagado]);

  if (!pagado || !estado || (!estado.connected && !estado.status)) return null;

  function reenviar() {
    startTransition(async () => {
      const r = await reenviarALuciaAction(businessId, pedido.id);
      if (!r.ok) {
        toast.error(r.message);
        return;
      }
      setEstado(r.valor);
      if (r.valor.status === "SENT") toast.success("Pedido registrado en Lucia");
      else toast.error(r.valor.error ?? "Lucia no acepto el pedido");
    });
  }

  function releer() {
    pedidoEnLuciaAction(businessId, pedido.id).then((r) => r.ok && setEstado(r.valor));
  }

  const tipo = estado.documentType === "sale" ? "Venta" : "Pedido";
  return (
    <section aria-label="Lucia" className="rounded-xl border border-border p-4">
      <h3 className="flex items-center gap-2 text-sm font-semibold">
        <Receipt className="size-4" aria-hidden /> Lucia
      </h3>
      {estado.status === "SENT" && (
        <p className="mt-1 text-sm">
          {tipo} {estado.consecutive ?? ""} en Lucia
          {estado.updatedAt && <span className="text-muted-foreground"> · {emailDateTime(estado.updatedAt)}</span>}
        </p>
      )}
      {estado.status === "SENDING" && <p className="mt-1 text-sm text-muted-foreground">Mandandolo a Lucia...</p>}
      {estado.status === null && (
        <p className="mt-1 text-sm text-muted-foreground">Todavia no se ha mandado a Lucia.</p>
      )}
      {estado.status === "FAILED" && (
        <div className="mt-1 space-y-2">
          <p className="text-sm text-destructive">No entro a Lucia: {estado.error}</p>
          <p className="text-xs text-muted-foreground">
            Corrige lo que dice (por ejemplo el codigo del producto) y reenvialo. Si el error fue de conexion, revisa
            primero en Lucia que no haya entrado.
          </p>
        </div>
      )}
      {estado.status === "UNCERTAIN" && (
        <div className="mt-1 space-y-1">
          <p className="text-sm text-destructive">No se sabe si entro a Lucia: {estado.error}</p>
          <p className="text-xs text-muted-foreground">
            No se reenvia solo para no duplicar la venta. Revisalo en Lucia y resuelvelo aqui.
          </p>
          {puedeMandar && <ResolucionDeLucia businessId={businessId} orderId={pedido.id} onResuelto={releer} />}
        </div>
      )}
      {(estado.status === "FAILED" || estado.status === null) && estado.connected && puedeMandar && (
        <div className="mt-3 flex justify-end">
          <AdminButton type="button" size="sm" variant="secondary" loading={pendiente} onClick={reenviar}>
            {estado.status === null ? "Mandar a Lucia" : "Reenviar a Lucia"}
          </AdminButton>
        </div>
      )}
    </section>
  );
}
