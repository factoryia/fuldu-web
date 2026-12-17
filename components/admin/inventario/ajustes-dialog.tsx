"use client";

import { useState } from "react";

import { cambiarAjustesDeInventarioAction } from "@/lib/actions/inventario";
import { AdminButton } from "@/components/admin/admin-button";
import { Alert } from "@/components/ui/alert";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { InventoryState } from "@/types";

/**
 * El aviso de pocas unidades del negocio (cada producto puede tener el suyo en su ficha) y si se vende solo lo que
 * tiene existencias. Con ubicaciones o con Lucia eso ya es asi: la casilla sale marcada y no se puede apagar. Y la
 * consulta de stock con un asesor (V310): hasta cuantas unidades un producto que piden por el chat pasa a un asesor.
 */
export function AjustesDeInventarioDialog({
  businessId,
  umbral,
  soloConExistencias = false,
  porSuInventario = false,
  consultaConAsesor,
  onClose,
  onGuardado,
}: {
  businessId: string;
  umbral: number;
  /** Lo que eligio el negocio (V301). */
  soloConExistencias?: boolean;
  /** Lleva ubicaciones o recibe el stock de Lucia: ya se vende solo con existencias. */
  porSuInventario?: boolean;
  /**
   * La consulta de stock con un asesor (V310): el maximo de unidades, o null si esta apagada. Sin pasarla (undefined)
   * la seccion no se muestra y no se envia.
   */
  consultaConAsesor?: number | null;
  onClose: () => void;
  onGuardado: (estado: InventoryState) => void;
}) {
  const [valor, setValor] = useState(String(umbral));
  const [solo, setSolo] = useState(soloConExistencias);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const numero = Number(valor);
  const valido = valor.trim() !== "" && Number.isInteger(numero) && numero >= 0 && numero <= 1_000_000;
  const conConsulta = consultaConAsesor !== undefined;
  const [consultaActiva, setConsultaActiva] = useState(consultaConAsesor != null);
  const [maximo, setMaximo] = useState(String(consultaConAsesor ?? 3));
  const maximoNumero = Number(maximo);
  const maximoValido =
    !consultaActiva ||
    (maximo.trim() !== "" && Number.isInteger(maximoNumero) && maximoNumero >= 1 && maximoNumero <= 1000);
  const todoValido = valido && maximoValido;

  async function guardar() {
    if (!todoValido) return;
    setEnviando(true);
    const r = conConsulta
      ? await cambiarAjustesDeInventarioAction(businessId, numero, solo, {
          activa: consultaActiva,
          maximo: consultaActiva ? maximoNumero : null,
        })
      : await cambiarAjustesDeInventarioAction(businessId, numero, solo);
    setEnviando(false);
    if (!r.ok) {
      setError(r.message);
      return;
    }
    onGuardado(r.valor);
    onClose();
  }

  return (
    <Dialog
      title="Ajustes del inventario"
      onClose={onClose}
      footer={
        <div className="flex justify-end gap-2">
          <AdminButton variant="secondary" onClick={onClose} disabled={enviando}>
            Cancelar
          </AdminButton>
          <AdminButton onClick={guardar} disabled={!todoValido || enviando} loading={enviando}>
            Guardar
          </AdminButton>
        </div>
      }
    >
      <div className="space-y-4">
        <Field
          label="Avisar cuando queden"
          htmlFor="umbral-negocio"
          hint="Unidades o menos. 0 apaga el aviso. Un producto puede tener su propio aviso en su ficha."
          error={valido || valor.trim() === "" ? undefined : "Un numero entero de 0 en adelante."}
        >
          <Input
            id="umbral-negocio"
            type="number"
            min={0}
            step={1}
            value={valor}
            onChange={(e) => setValor(e.target.value)}
          />
        </Field>
        <label htmlFor="solo-con-existencias" className="flex items-start gap-3 text-sm">
          <Checkbox
            id="solo-con-existencias"
            className="mt-0.5"
            checked={porSuInventario || solo}
            disabled={porSuInventario}
            onChange={(e) => setSolo(e.target.checked)}
          />
          <span className="space-y-1">
            <span className="block font-medium">Vender solo lo que tiene existencias</span>
            <span className="block text-muted-foreground">
              {porSuInventario
                ? "Con ubicaciones (o con el stock de Lucía) ya es así: un producto sin existencias registradas se muestra agotado y no se vende."
                : "Un producto sin existencias registradas se muestra agotado y no se vende en la tienda, el portal ni el chat. No se despublica: vuelve a venderse en cuanto le registras unidades."}
            </span>
          </span>
        </label>
        {conConsulta && (
          <div className="space-y-3">
            <label htmlFor="consulta-con-asesor" className="flex items-start gap-3 text-sm">
              <Checkbox
                id="consulta-con-asesor"
                className="mt-0.5"
                checked={consultaActiva}
                onChange={(e) => setConsultaActiva(e.target.checked)}
              />
              <span className="space-y-1">
                <span className="block font-medium">Pasar a un asesor cuando queden pocas unidades</span>
                <span className="block text-muted-foreground">
                  Si un cliente quiere comprar por el chat un producto con pocas unidades, el agente no confirma la
                  disponibilidad: pasa la conversacion a un asesor con las etiquetas Necesita persona y Consultar stock.
                  Con 0 unidades sigue agotado.
                </span>
              </span>
            </label>
            {consultaActiva && (
              <Field
                label="Hasta cuantas unidades"
                htmlFor="maximo-consulta"
                hint="De 1 a 1000. Con 3: 3, 2 o 1 unidad pasan a un asesor; 4 o mas se venden como siempre."
                error={maximoValido || maximo.trim() === "" ? undefined : "Un numero entero de 1 a 1000."}
              >
                <Input
                  id="maximo-consulta"
                  type="number"
                  min={1}
                  max={1000}
                  step={1}
                  value={maximo}
                  onChange={(e) => setMaximo(e.target.value)}
                />
              </Field>
            )}
          </div>
        )}
        {error && <Alert variant="error">{error}</Alert>}
      </div>
    </Dialog>
  );
}
