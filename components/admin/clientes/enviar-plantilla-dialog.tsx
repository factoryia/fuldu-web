"use client";

import { useId, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";

import { listaParaPlantillaAction } from "@/lib/actions/clientes";
import {
  nombreDeListaPorDefecto,
  rutaDeLaPlantilla,
  solicitudDeSeleccion,
  type SeleccionDeClientes,
} from "@/lib/admin/clientes";
import { formatNumero } from "@/lib/format";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SelectNative } from "@/components/ui/select-native";
import type { CustomerBroadcastList, CustomerFilters, SegmentChannel } from "@/types";

/**
 * Enviar plantilla a los clientes elegidos.
 *
 * Aqui no sale ningun mensaje. Los elegidos con celular de WhatsApp quedan en
 * una lista de difusion nueva (un chat por telefono, como al importar una
 * lista) y se sigue en Plantillas > Segmentar chats con esa lista ya buscada y
 * elegida: alli se escoge la plantilla, se revisa a quien le llega (bajas,
 * consentimiento, horario) y se confirma. Es el mismo camino de siempre, no
 * otro sistema de envios.
 */
export function EnviarPlantillaDialog({
  businessId,
  seleccion,
  filtros,
  elegidos,
  canales,
  onClose,
}: {
  businessId: string;
  seleccion: SeleccionDeClientes;
  filtros: CustomerFilters;
  elegidos: number;
  canales: SegmentChannel[];
  onClose: () => void;
}) {
  const router = useRouter();
  const id = useId();
  const [nombre, setNombre] = useState(() => nombreDeListaPorDefecto());
  const [canal, setCanal] = useState(canales.length === 1 ? canales[0]!.id : "");
  const [error, setError] = useState<string | null>(null);
  const [lista, setLista] = useState<CustomerBroadcastList | null>(null);
  const [trabajando, startTrabajo] = useTransition();
  const [yendo, startIda] = useTransition();
  const enCurso = useRef(false);

  function preparar() {
    if (enCurso.current) return;
    if (!nombre.trim()) {
      setError("Ponle un nombre a la lista.");
      return;
    }
    if (canales.length > 1 && !canal) {
      setError("Elige el numero de WhatsApp desde el que saldra la plantilla.");
      return;
    }
    enCurso.current = true;
    startTrabajo(async () => {
      try {
        setError(null);
        const r = await listaParaPlantillaAction(
          businessId,
          solicitudDeSeleccion(seleccion, filtros),
          nombre.trim(),
          canal || null,
        );
        if (!r.ok) {
          setError(r.mensaje);
          return;
        }
        setLista(r.valor);
      } finally {
        enCurso.current = false;
      }
    });
  }

  const fuera = lista ? lista.withoutPhone + lista.withoutWhatsapp + lista.unavailable : 0;

  return (
    <Dialog
      title="Enviar plantilla"
      description={`${formatNumero(elegidos)} ${elegidos === 1 ? "cliente elegido" : "clientes elegidos"}. Todavia no se envia nada.`}
      onClose={onClose}
      size="lg"
    >
      {canales.length === 0 ? (
        <div className="space-y-4">
          <Alert variant="warning" title="No hay un numero de WhatsApp conectado">
            Las plantillas salen por un numero de WhatsApp del negocio (Meta o YCloud). Conectalo en Ajustes para
            poder enviarlas.
          </Alert>
          <div className="flex justify-end">
            <Button variant="secondary" onClick={onClose}>
              Cerrar
            </Button>
          </div>
        </div>
      ) : lista ? (
        <div className="space-y-4">
          <Alert variant="success" title={`La lista "${lista.name}" quedo preparada`}>
            <p>
              {formatNumero(lista.contacts)} {lista.contacts === 1 ? "cliente quedo" : "clientes quedaron"} en la lista
              {lista.newChats > 0 ? ` (${formatNumero(lista.newChats)} sin chat previo: se les creo uno archivado)` : ""}.
            </p>
          </Alert>
          {fuera > 0 && (
            <Alert variant="warning" title={`${formatNumero(fuera)} no van a recibirla`}>
              <ul className="list-disc space-y-0.5 pl-4">
                {lista.withoutPhone > 0 && <li>{formatNumero(lista.withoutPhone)} sin telefono.</li>}
                {lista.withoutWhatsapp > 0 && (
                  <li>{formatNumero(lista.withoutWhatsapp)} con un telefono que no es un celular de WhatsApp.</li>
                )}
                {lista.unavailable > 0 && <li>{formatNumero(lista.unavailable)} ya no estan en tus clientes.</li>}
              </ul>
            </Alert>
          )}
          <p className="text-sm text-muted-foreground">
            En Plantillas veras a estos clientes ya elegidos. Prepara el envio, elige la plantilla y revisa a quien le
            llega antes de confirmar.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={onClose}>
              Cerrar
            </Button>
            <Button loading={yendo} onClick={() => startIda(() => router.push(rutaDeLaPlantilla(lista)))}>
              Continuar en Plantillas
              <ArrowRight aria-hidden />
            </Button>
          </div>
        </div>
      ) : (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            preparar();
          }}
        >
          {error && <Alert variant="error">{error}</Alert>}
          <p className="text-sm text-muted-foreground">
            Los elegidos con celular de WhatsApp quedaran en una lista de difusion nueva. Despues, en Plantillas, eliges la
            plantilla, revisas a quien le llega y confirmas el envio.
          </p>
          <Field
            label="Nombre de la lista"
            htmlFor={`${id}-nombre`}
            hint="Asi la encontraras en Plantillas > Listas de difusion."
          >
            <Input value={nombre} maxLength={33} onChange={(e) => setNombre(e.target.value)} />
          </Field>
          {canales.length > 1 && (
            <Field label="Numero de WhatsApp" htmlFor={`${id}-canal`}>
              <SelectNative value={canal} onChange={(e) => setCanal(e.target.value)}>
                <option value="">Elige un numero</option>
                {canales.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.number}
                  </option>
                ))}
              </SelectNative>
            </Field>
          )}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={onClose} disabled={trabajando}>
              Cancelar
            </Button>
            <Button type="submit" loading={trabajando}>
              Preparar la lista
            </Button>
          </div>
        </form>
      )}
    </Dialog>
  );
}
