"use client";

import { useState } from "react";
import { guardarAsistentePersonal } from "@/lib/actions/asistentes-personales";
import type { AssistantChannel } from "@/types";
import { FormularioPersonal } from "./formulario";
import { campoPersonal } from "@/lib/estado-asistente-personal";

export type Linea = {id: string; label: string};

export function Vinculacion({businessId, actorId, assistantId, revision, titular, lineas, inicial, legacy}: {
  businessId: string; actorId: string; assistantId: string; revision: number; titular: string;
  lineas: Linea[]; inicial?: {channelId: string; phone: string}; legacy?: AssistantChannel[];
}) {
  const [linea, setLinea] = useState(inicial?.channelId ?? "");
  const [numero, setNumero] = useState("");
  const anterior = legacy?.find((row) => row.id === numero && row.revision !== undefined);
  const receptora = lineas.find((row) => row.id === linea);
  const transfer = legacy !== undefined;

  return (
    <FormularioPersonal
      submit={guardarAsistentePersonal.bind(null, businessId, actorId, assistantId, transfer ? "traslado" : "vinculo")}
      label={transfer ? "Trasladar acceso" : "Guardar número y línea"}
      disabled={!receptora || (transfer && !anterior)}
      confirmacion={transfer ? (
        <>Confirmo el traslado de {anterior?.phone ?? "este acceso"} al asistente de {titular} en {receptora?.label ?? "la línea seleccionada"}. El acceso general se retira en todas las líneas del negocio. Las conversaciones anteriores quedan en su lugar y el historial personal empieza en su espacio privado. Si el acceso general estaba suspendido, el vínculo conservará esa suspensión.</>
      ) : (
        <>Confirmo la línea y el número personal autorizado para {titular}. Un cambio de número o línea conserva el historial privado con su titular.</>
      )}>
      <input type="hidden" name="revision" value={revision} />
      {transfer ? (
        <label className="block space-y-1 text-sm">
          <span>Número del asistente general</span>
          <select className={campoPersonal} required value={numero} onChange={(event) => setNumero(event.target.value)}>
            <option value="">Selecciona un número</option>
            {legacy.filter((row) => row.revision !== undefined).map((row) => (
              <option key={row.id} value={row.id}>{row.phone}{row.label ? " · " + row.label : ""} · {row.enabled ? "Activo" : "Suspendido"}</option>
            ))}
          </select>
          <input type="hidden" name="legacy" value={anterior ? [anterior.id, anterior.revision, anterior.enabled].join(":") : ""} />
        </label>
      ) : (
        <label className="block space-y-1 text-sm">
          <span>Número personal autorizado</span>
          <input className={campoPersonal} name="phone" type="tel" maxLength={64} required placeholder="+57 300 000 0000" defaultValue={inicial?.phone} />
          <span className="block text-xs text-muted-foreground">Incluye el indicativo internacional del número desde el cual escribe el titular.</span>
        </label>
      )}
      <label className="block space-y-1 text-sm">
        <span>Línea empresarial receptora</span>
        <select className={campoPersonal} name="channelId" required value={receptora?.id ?? ""} onChange={(event) => setLinea(event.target.value)}>
          <option value="">Selecciona la línea de fuldu</option>
          {lineas.map((row) => <option key={row.id} value={row.id}>{row.label}</option>)}
        </select>
        <span className="block text-xs text-muted-foreground">Es la línea de WhatsApp a la que el titular debe escribir.</span>
      </label>
    </FormularioPersonal>
  );
}
