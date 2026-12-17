"use client";

import { useState, useTransition } from "react";

import { resolverLuciaAction } from "@/lib/actions/despacho-del-pedido";
import { toast } from "@/lib/toast";
import { AdminButton } from "@/components/admin/admin-button";
import { Input } from "@/components/ui/input";

/**
 * Resolucion administrativa de un pedido en Lucia cuyo resultado no se sabe (timeout despues de mandar), que fallo o
 * que no se pudo mandar solo (varias sucursales, ubicacion sin vincular). Lucia no tiene consulta por referencia ni
 * llave de idempotencia: alguien revisa alla y dice que encontro. "Entro" lo deja registrado y no se vuelve a mandar;
 * "No entro" permite reintentarlo. Todo queda en la bitacora con la nota.
 */
export function ResolucionDeLucia({
  businessId,
  orderId,
  onResuelto,
}: {
  businessId: string;
  orderId: string;
  onResuelto: () => void;
}) {
  const [nota, setNota] = useState("");
  const [consecutivo, setConsecutivo] = useState("");
  const [ocupado, iniciar] = useTransition();
  const numero = consecutivo.trim() === "" ? null : Number(consecutivo.trim());
  const numeroValido = numero === null || (Number.isInteger(numero) && numero > 0);

  function resolver(entro: boolean) {
    iniciar(async () => {
      const r = await resolverLuciaAction(businessId, orderId, entro, entro ? numero : null, nota.trim());
      if (r.ok) {
        toast.success(entro ? "Quedo como registrado en Lucia." : "Quedo como no registrado: ya se puede reintentar.");
        onResuelto();
      } else toast.error(r.message);
    });
  }

  return (
    <div className="mt-2 space-y-2 rounded-lg border border-border p-3">
      <p className="text-xs text-muted-foreground">
        Revisa en Lucia si este pedido quedo registrado (o registralo alla a mano) y deja aqui lo que encontraste.
      </p>
      <div className="flex flex-wrap gap-2">
        <Input
          aria-label="Consecutivo en Lucia"
          placeholder="Consecutivo (si entro)"
          inputMode="numeric"
          className="w-44"
          value={consecutivo}
          onChange={(e) => setConsecutivo(e.target.value)}
        />
        <Input
          aria-label="Nota de la revision en Lucia"
          placeholder="Que revisaste (obligatorio)"
          className="min-w-[14rem] flex-1"
          maxLength={300}
          value={nota}
          onChange={(e) => setNota(e.target.value)}
        />
      </div>
      <div className="flex flex-wrap justify-end gap-2">
        <AdminButton
          type="button"
          size="sm"
          variant="secondary"
          loading={ocupado}
          disabled={nota.trim() === ""}
          onClick={() => resolver(false)}
        >
          No entro
        </AdminButton>
        <AdminButton
          type="button"
          size="sm"
          loading={ocupado}
          disabled={nota.trim() === "" || !numeroValido}
          onClick={() => resolver(true)}
        >
          Si esta en Lucia
        </AdminButton>
      </div>
    </div>
  );
}
