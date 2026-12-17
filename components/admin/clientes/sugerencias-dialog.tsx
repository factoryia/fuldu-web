"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { registrarDesdeChatsAction } from "@/lib/actions/clientes";
import { telefonoLegible, type SugerenciaDeChat } from "@/lib/admin/clientes";
import { formatNumero, relativeTime } from "@/lib/format";
import { toast } from "@/lib/toast";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog } from "@/components/ui/dialog";
import { StatusBadge } from "@/components/ui/status-badge";

/**
 * Los chats que antes salian solos en Clientes (compraron o preguntaron por
 * un producto) y aun no estan registrados. Se agregan solo los marcados.
 */
export function SugerenciasDialog({
  businessId,
  sugerencias,
  onClose,
}: {
  businessId: string;
  sugerencias: SugerenciaDeChat[];
  onClose: () => void;
}) {
  const router = useRouter();
  const [marcadas, setMarcadas] = useState<ReadonlySet<string>>(
    () => new Set(sugerencias.map((s) => s.conversationId)),
  );
  const [error, setError] = useState<string | null>(null);
  const [trabajando, startTrabajo] = useTransition();

  function alternar(id: string) {
    setMarcadas((m) => {
      const s = new Set(m);
      if (s.has(id)) s.delete(id);
      else s.add(id);
      return s;
    });
  }

  function agregar() {
    startTrabajo(async () => {
      const r = await registrarDesdeChatsAction(businessId, [...marcadas]);
      if (!r.ok) {
        setError(r.mensaje);
        return;
      }
      const { creados, yaEstaban } = r.valor;
      toast(
        `${formatNumero(creados)} ${creados === 1 ? "cliente agregado" : "clientes agregados"}` +
          (yaEstaban > 0 ? `; ${formatNumero(yaEstaban)} ya estaban.` : "."),
        "success",
      );
      router.refresh();
      onClose();
    });
  }

  const todas = marcadas.size === sugerencias.length;

  return (
    <Dialog
      title="Clientes desde tus chats"
      description="Personas de tus chats de WhatsApp que compraron o preguntaron por un producto. Marca las que quieras agregar a tus clientes."
      onClose={onClose}
      size="lg"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={trabajando}>
            Cancelar
          </Button>
          <Button onClick={agregar} loading={trabajando} disabled={marcadas.size === 0}>
            Agregar {formatNumero(marcadas.size)} a clientes
          </Button>
        </div>
      }
    >
      <div className="space-y-3">
        {error && <Alert variant="error">{error}</Alert>}
        <label className="flex items-center gap-2 text-sm">
          <Checkbox
            checked={todas}
            indeterminate={marcadas.size > 0 && !todas}
            onChange={() =>
              setMarcadas(todas ? new Set() : new Set(sugerencias.map((s) => s.conversationId)))
            }
          />
          Todas ({formatNumero(sugerencias.length)})
        </label>
        <ul className="divide-y divide-border rounded-xl border border-border">
          {sugerencias.map((s) => (
            <li key={s.conversationId}>
              <label className="flex cursor-pointer items-center gap-3 px-3 py-2 text-sm">
                <Checkbox checked={marcadas.has(s.conversationId)} onChange={() => alternar(s.conversationId)} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{s.nombre}</span>
                  <span className="block text-xs text-muted-foreground">
                    {telefonoLegible(s.telefono)} · {relativeTime(s.ultimoContacto)}
                  </span>
                </span>
                {s.estado === "comprador" ? (
                  <StatusBadge tone="paid" label="Compro" />
                ) : (
                  <StatusBadge tone="pending" label="Interesado" />
                )}
              </label>
            </li>
          ))}
        </ul>
      </div>
    </Dialog>
  );
}
