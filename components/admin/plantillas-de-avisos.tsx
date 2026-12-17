"use client";

import { useState, useTransition } from "react";

import { elegirPlantillaDeAvisoAction, plantillasDeAvisosAction } from "@/lib/actions/pedidos";
import { AVISO_LABEL } from "@/lib/pagos";
import { toast } from "@/lib/toast";
import { AdminButton } from "@/components/admin/admin-button";
import { Alert } from "@/components/ui/alert";
import { SelectNative } from "@/components/ui/select-native";
import type { OrderNoticeTemplate } from "@/types";

/**
 * Que plantilla de WhatsApp usa cada aviso del pedido cuando la ventana de 24 horas esta cerrada (cierre tecnico del
 * bloque 01). Las plantillas se crean y se aprueban en /plantillas; aqui solo se elige cual usa cada aviso. Solo se
 * ofrecen las aprobadas, de utilidad y con los parametros del aviso: el backend lo vuelve a exigir.
 *
 * Se carga al abrirla (lee la cuenta de WhatsApp en Meta), no con la lista de pedidos.
 */
export function PlantillasDeAvisos({ businessId, puedeEditar }: { businessId: string; puedeEditar: boolean }) {
  const [abierta, setAbierta] = useState(false);
  const [plantillas, setPlantillas] = useState<OrderNoticeTemplate[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ocupado, iniciar] = useTransition();

  function cargar() {
    iniciar(async () => {
      const r = await plantillasDeAvisosAction(businessId);
      if (r.ok) {
        setPlantillas(r.plantillas);
        setError(null);
      } else setError(r.message);
    });
  }

  function elegir(evento: OrderNoticeTemplate["event"], valor: string) {
    const [nombre, idioma] = valor ? valor.split("|") : [null, null];
    iniciar(async () => {
      const r = await elegirPlantillaDeAvisoAction(businessId, evento, nombre, idioma);
      if (!r.ok) {
        toast.error(r.message);
        return;
      }
      setPlantillas(r.plantillas);
      toast.success(nombre ? `${AVISO_LABEL[evento]}: plantilla guardada.` : `${AVISO_LABEL[evento]}: sin plantilla.`);
    });
  }

  return (
    <section aria-label="Plantillas de los avisos del pedido" className="rounded-xl border border-border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold">Avisos al cliente fuera de las 24 horas</h2>
          <p className="text-xs text-muted-foreground">
            Pasadas 24 horas desde el ultimo mensaje del cliente, WhatsApp solo deja escribirle con una plantilla
            aprobada. Elige cual usa cada aviso; sin plantilla, el aviso queda como no enviado en el pedido.
          </p>
        </div>
        <AdminButton
          type="button"
          size="sm"
          variant="secondary"
          loading={ocupado && !plantillas}
          onClick={() => {
            const abrir = !abierta;
            setAbierta(abrir);
            if (abrir && !plantillas) cargar();
          }}
        >
          {abierta ? "Ocultar" : "Configurar"}
        </AdminButton>
      </div>

      {abierta && error && (
        <Alert variant="error" className="mt-3">
          {error}
        </Alert>
      )}
      {abierta && plantillas && (
        <ul className="mt-3 divide-y divide-border">
          {plantillas.map((p) => {
            const actual = p.selected ? `${p.selected.name}|${p.selected.language}` : "";
            return (
              <li key={p.event} className="grid gap-2 py-3 sm:grid-cols-[1fr_minmax(0,18rem)] sm:items-start">
                <div className="text-sm">
                  <p className="font-medium">{AVISO_LABEL[p.event]}</p>
                  <p className="text-xs text-muted-foreground">
                    Lleva {p.parameters.length} parametro{p.parameters.length === 1 ? "" : "s"}: {p.parameters.join(", ")}.
                  </p>
                  {p.selected && !p.selected.usable && (
                    <p className="text-xs text-destructive">{p.selected.problem}</p>
                  )}
                  {!p.selected && <p className="text-xs text-muted-foreground">Sin plantilla.</p>}
                </div>
                <SelectNative
                  aria-label={`Plantilla para ${AVISO_LABEL[p.event]}`}
                  value={actual}
                  disabled={!puedeEditar || ocupado || !p.metaRead}
                  onChange={(e) => elegir(p.event, e.target.value)}
                >
                  <option value="">Sin plantilla</option>
                  {p.selected && !p.options.some((o) => `${o.name}|${o.language}` === actual) && (
                    <option value={actual}>
                      {p.selected.name} ({p.selected.language}) · no utilizable
                    </option>
                  )}
                  {p.options.map((o) => (
                    <option key={`${o.name}|${o.language}`} value={`${o.name}|${o.language}`} title={o.preview}>
                      {o.name} ({o.language})
                    </option>
                  ))}
                </SelectNative>
              </li>
            );
          })}
        </ul>
      )}
      {abierta && plantillas && plantillas.some((p) => !p.metaRead) && (
        <Alert variant="warning" className="mt-3">
          No se pudo leer la cuenta de WhatsApp del negocio: conectala en Plantillas o intenta mas tarde.
        </Alert>
      )}
    </section>
  );
}
