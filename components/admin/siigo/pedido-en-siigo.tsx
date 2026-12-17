"use client";

import { useEffect, useState, useTransition } from "react";
import { Receipt } from "lucide-react";

import { pedidoEnSiigoAction, reenviarASiigoAction, resolverEnSiigoAction } from "@/lib/actions/siigo";
import { toast } from "@/lib/toast";
import { AdminButton } from "@/components/admin/admin-button";
import { Input } from "@/components/ui/input";
import type { Order, PedidoEnSiigo } from "@/types";

/** La factura del pedido en Siigo. Sin Siigo conectado, o sin pagar, no se ve. */
export function PedidoEnSiigoSeccion({
  businessId,
  pedido,
  puedeMandar = true,
}: {
  businessId: string;
  pedido: Order;
  puedeMandar?: boolean;
}) {
  const pagado = pedido.status === "PAID" || pedido.status === "FULFILLED";
  const [estado, setEstado] = useState<PedidoEnSiigo | null>(null);
  const [numero, setNumero] = useState("");
  const [pendiente, startTransition] = useTransition();

  useEffect(() => {
    if (!pagado) return;
    let vigente = true;
    pedidoEnSiigoAction(businessId, pedido.id).then((r) => {
      if (vigente && r.ok) setEstado(r.valor);
    });
    return () => {
      vigente = false;
    };
  }, [businessId, pedido.id, pedido.status, pagado]);

  if (!pagado || !estado || (!estado.connected && !estado.status)) return null;

  function aplicar(accion: () => ReturnType<typeof reenviarASiigoAction>) {
    startTransition(async () => {
      const r = await accion();
      if (!r.ok) {
        toast.error(r.message);
        return;
      }
      setEstado(r.valor);
      if (r.valor.status === "FAILED" && r.valor.error) toast.error(r.valor.error);
    });
  }

  return (
    <section aria-label="Siigo" className="rounded-xl border border-border p-4">
      <h3 className="flex items-center gap-2 text-sm font-semibold">
        <Receipt className="size-4" aria-hidden /> Siigo
      </h3>
      {estado.status === "SENT" && <p className="mt-1 text-sm">Factura {estado.number ?? ""} en Siigo (borrador)</p>}
      {estado.status === "SENDING" && <p className="mt-1 text-sm text-muted-foreground">Facturando en Siigo...</p>}
      {estado.status === null && <p className="mt-1 text-sm text-muted-foreground">Todavia no tiene factura.</p>}
      {estado.status === "FAILED" && <p className="mt-1 text-sm text-destructive">No se facturo: {estado.error}</p>}
      {estado.status === "UNCERTAIN" && (
        <div className="mt-1 space-y-2">
          <p className="text-sm text-destructive">No se sabe si quedo: {estado.error}</p>
          <p className="text-xs text-muted-foreground">Mira en Siigo y marca lo que paso.</p>
          {puedeMandar && (
            <div className="flex flex-wrap items-center gap-2">
              <Input value={numero} onChange={(e) => setNumero(e.target.value)} placeholder="Numero (FV-1-23)" className="w-40" aria-label="Numero de la factura" />
              <AdminButton type="button" size="sm" variant="secondary" disabled={pendiente} onClick={() => aplicar(() => resolverEnSiigoAction(businessId, pedido.id, true, numero.trim()))}>
                Si quedo
              </AdminButton>
              <AdminButton type="button" size="sm" variant="ghost" disabled={pendiente} onClick={() => aplicar(() => resolverEnSiigoAction(businessId, pedido.id, false, ""))}>
                No quedo
              </AdminButton>
            </div>
          )}
        </div>
      )}
      {(estado.status === "FAILED" || estado.status === null) && estado.connected && puedeMandar && (
        <div className="mt-3 flex justify-end">
          <AdminButton type="button" size="sm" variant="secondary" loading={pendiente} onClick={() => aplicar(() => reenviarASiigoAction(businessId, pedido.id))}>
            {estado.status === null ? "Facturar en Siigo" : "Intentar de nuevo"}
          </AdminButton>
        </div>
      )}
    </section>
  );
}
