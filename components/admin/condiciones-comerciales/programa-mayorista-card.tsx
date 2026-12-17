"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";

import { guardarProgramaMayoristaAction } from "@/lib/actions/condiciones-comerciales";
import type { CommercialCondition, CustomerTypeOption } from "@/lib/admin/condiciones-comerciales";
import { formatCop } from "@/lib/format";
import { toast } from "@/lib/toast";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { SelectNative } from "@/components/ui/select-native";
import type { WholesaleProgram } from "@/types";

/** Lo que conviene resolver antes de tener el programa encendido, en palabras de la pantalla. */
const AVISOS: Record<string, string> = {
  ENCENDIDO_SIN_APLICAR:
    "Esta encendido pero NO se esta aplicando: su condicion comercial falta, esta inactiva o fuera de su vigencia. Mientras siga asi no hay compras mayoristas, tramos ni descuentos, y los agentes no los anuncian. Corrige la condicion o apaga el programa.",
  SIN_CONDICION:
    "No tiene una condicion comercial enlazada: sin ella no hay pedido minimo ni tramos y toda compra es una venta normal.",
  CONDICION_INACTIVA:
    "La condicion comercial enlazada esta inactiva o fuera de su vigencia: mientras siga asi, toda compra es una venta normal, a precio general.",
  SIN_TIPO: "No tiene un tipo de cliente: una compra mayorista pagada no clasificaria a nadie.",
  NUNCA_ACTIVADO:
    "Todavia no se ha activado. La primera activacion la hace el equipo de mezzi, porque actualiza a la vez los manuales de los agentes y la base de conocimiento.",
  SIN_WHATSAPP_EN_LA_TIENDA:
    "La tienda no tiene un unico WhatsApp activo. Una compra mayorista solo se paga por QR o llave con comprobante, que se coordina por WhatsApp: sin ese numero, la tienda y los sitios no pueden cerrarla.",
};

function porcentaje(puntos: number): string {
  return `${(puntos / 100).toLocaleString("es-CO", { maximumFractionDigits: 2 })} %`;
}

/**
 * El programa mayorista abierto del negocio (Fase 3): cualquier compra que alcanza el pedido minimo de la condicion
 * enlazada es una compra mayorista, la haga quien la haga. Aqui se ve como esta y se elige con que tipo de cliente
 * clasifica y con que condicion cotiza. El pedido minimo y los tramos NO se escriben aqui: son los de esa condicion
 * y se cambian en ella, para que no haya dos cifras.
 */
export function ProgramaMayoristaCard({
  businessId,
  programa,
  tipos,
  condiciones,
  permisos,
}: {
  businessId: string;
  programa: WholesaleProgram;
  tipos: CustomerTypeOption[];
  condiciones: CommercialCondition[];
  permisos: { editar: boolean; activar: boolean };
}) {
  const router = useRouter();
  const id = useId();
  const [tipo, setTipo] = useState(programa.customerTypeId ?? "");
  const [condicion, setCondicion] = useState(programa.commercialConditionId ?? "");
  const [guardando, setGuardando] = useState(false);

  if (!programa.available) return null;

  const cambio = tipo !== (programa.customerTypeId ?? "") || condicion !== (programa.commercialConditionId ?? "");

  async function guardar(enabled?: boolean) {
    setGuardando(true);
    const r = await guardarProgramaMayoristaAction(businessId, {
      customerTypeId: tipo || null,
      commercialConditionId: condicion || null,
      ...(enabled === undefined ? {} : { enabled }),
    });
    setGuardando(false);
    if (!r.ok) {
      toast(r.mensaje, "error");
      return;
    }
    toast(
      enabled === undefined
        ? "Programa mayorista guardado."
        : `Programa mayorista ${r.valor.enabled ? "encendido" : "apagado"}.`,
      "success",
    );
    router.refresh();
  }

  return (
    <section aria-label="Programa mayorista abierto" className="mt-6 rounded-xl border border-border bg-background p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-medium">Programa mayorista abierto</h2>
        <Badge variant={programa.enabled ? "success" : "neutral"}>{programa.enabled ? "Encendido" : "Apagado"}</Badge>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">
        Con el programa encendido, cualquier compra que alcanza el pedido minimo es una compra mayorista: sin registro
        previo ni aprobacion, por el chat, la tienda, los sitios o este panel. Se paga por QR o llave con comprobante
        y, al confirmarse el pago, el cliente queda con el tipo de cliente elegido aqui.
      </p>

      <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
        <dt className="text-muted-foreground">Pedido minimo</dt>
        <dd className="tabular-nums">
          {programa.minimumCents == null ? "Sin condicion enlazada" : formatCop(programa.minimumCents)}
        </dd>
        <dt className="text-muted-foreground">Tramos</dt>
        <dd>
          {programa.tiers.length === 0
            ? "Sin tramos"
            : programa.tiers
                .map((t) => `${t.name}: ${porcentaje(t.discountBasisPoints)} desde ${formatCop(t.fromCents)}`)
                .join(" · ")}
        </dd>
      </dl>
      <p className="mt-1 text-xs text-muted-foreground">
        El pedido minimo y los tramos son los de la condicion comercial enlazada: se cambian editando esa condicion,
        abajo.
      </p>

      {programa.warnings.length > 0 && (
        <Alert variant="warning" className="mt-3" title="Antes de tenerlo encendido">
          <ul className="list-disc pl-4">
            {programa.warnings.map((w) => (
              <li key={w}>{AVISOS[w] ?? w}</li>
            ))}
          </ul>
        </Alert>
      )}

      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="Tipo de cliente que asigna" htmlFor={`${id}-tipo`}>
          <SelectNative id={`${id}-tipo`} value={tipo} disabled={!permisos.editar} onChange={(e) => setTipo(e.target.value)}>
            <option value="">Ninguno</option>
            {tipos.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </SelectNative>
        </Field>
        <Field label="Condicion comercial con que cotiza" htmlFor={`${id}-condicion`}>
          <SelectNative
            id={`${id}-condicion`}
            value={condicion}
            disabled={!permisos.editar}
            onChange={(e) => setCondicion(e.target.value)}
          >
            <option value="">Ninguna</option>
            {condiciones.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
                {c.active ? "" : " (inactiva)"}
              </option>
            ))}
          </SelectNative>
        </Field>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {permisos.editar && (
          <Button size="sm" disabled={!cambio || guardando} onClick={() => void guardar()}>
            Guardar
          </Button>
        )}
        {permisos.editar && permisos.activar && programa.enabled && (
          <Button size="sm" variant="outline" disabled={guardando} onClick={() => void guardar(false)}>
            Apagar el programa
          </Button>
        )}
        {permisos.editar && permisos.activar && !programa.enabled && programa.activatedAt && (
          <Button size="sm" variant="outline" disabled={guardando} onClick={() => void guardar(true)}>
            Encender el programa
          </Button>
        )}
      </div>
    </section>
  );
}
