"use client";

import { startTransition, useActionState, useState, type FormEvent } from "react";
import { Check, Smartphone } from "lucide-react";

import { saveDailySummaryAction, type DailySummaryState } from "@/lib/actions/resumen-diario";
import { horaLegible } from "@/components/ajustes/aprendizaje-automatico-form";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { DailySummarySettings } from "@/types";

const initial: DailySummaryState = {};

/**
 * El resumen diario del asistente: si esta encendido, a que hora y a que
 * numeros del asistente se les ofrece.
 *
 * Los numeros que se pueden marcar salen siempre de lo que trae la pagina, no
 * de una copia: autorizar, suspender o quitar uno en la lista de arriba
 * revalida la pagina, y esta lista tiene que cambiar con ella. Lo que si se
 * guarda aqui es lo que el dueno marco o desmarco, para que esa revalidacion
 * no le borre lo que lleva elegido sin guardar.
 *
 * No hay campo para escribir un telefono, a proposito: solo puede recibirlo
 * quien ya puede hablar con el asistente.
 *
 * Cada elegido lleva ademas su casilla: si, fuera de la ventana de 24 horas de
 * WhatsApp, se le pregunta con la plantilla del negocio si quiere el resumen.
 * Con cual no se elige aqui: es una sola para todo el resumen, de la cuenta de
 * WhatsApp Business del negocio, y tiene su propio formulario. La casilla solo
 * se ensena mientras esta elegido -participar es de un destinatario, no un
 * permiso aparte- y se recuerda igual que la eleccion.
 */
export function ResumenDiarioForm({
  businessId,
  settings,
}: {
  businessId: string;
  settings: DailySummarySettings;
}) {
  const [state, formAction, pending] = useActionState(
    saveDailySummaryAction.bind(null, businessId),
    initial,
  );

  // Lo guardado, para el estado de arriba: lo que devolvio la accion o, si no
  // hubo, lo que trajo la pagina.
  const guardado = state.settings ?? settings;
  const [enabled, setEnabled] = useState(settings.enabled);
  const [sendAt, setSendAt] = useState(settings.sendAt);
  const [tocados, setTocados] = useState<Record<string, boolean>>({});
  const [plantillasTocadas, setPlantillasTocadas] = useState<Record<string, boolean>>({});

  const elegidos = new Set(settings.selectedAssistantChannelIds);
  const numeros = settings.eligibleChannels;
  const marcado = (id: string) => tocados[id] ?? elegidos.has(id);

  // Quien participa, tal como se guardo; uno recien marcado no participa.
  //
  // El frontend y el backend se despliegan por separado, y el del backend se
  // frena si sus pruebas fallan: un rato esta pantalla puede hablar con un
  // backend anterior a la plantilla del negocio, que no manda la lista.
  // Entonces no se ensena la casilla y lo demas sigue sirviendo, en vez de
  // romper la pagina.
  const conCasilla = settings.templateAssistantChannelIds !== undefined;
  const participan = new Set(settings.templateAssistantChannelIds ?? []);
  const conPlantilla = (id: string) => plantillasTocadas[id] ?? participan.has(id);
  const hayPlantilla = settings.outOfWindowTemplate != null;

  // onSubmit y no action={...}: con action, React devuelve el formulario a sus
  // valores iniciales al terminar la accion, y despues de un error reintentar
  // mandaria lo contrario de lo elegido sin que nadie lo viera. Es lo mismo que
  // hace el formulario del aprendizaje automatico.
  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    startTransition(() => formAction(datos));
  }

  return (
    <form onSubmit={enviar} className="space-y-5">
      <h3 className="text-sm font-medium">Hora y destinatarios</h3>

      {state.error && <Alert variant="error">{state.error}</Alert>}
      {state.savedAt && !state.error && <Alert variant="success">Guardado.</Alert>}

      <div className="flex flex-wrap items-center gap-2 text-[13px]">
        <span className="font-medium">Estado actual</span>
        {guardado.enabled ? (
          <Badge variant="success">Activado, a las {horaLegible(guardado.sendAt)}</Badge>
        ) : (
          <Badge variant="neutral">Desactivado</Badge>
        )}
      </div>

      <label className="flex cursor-pointer items-start gap-2.5">
        <input
          type="checkbox"
          name="enabled"
          checked={enabled}
          onChange={(e) => setEnabled(e.target.checked)}
          className="mt-0.5 size-4 shrink-0 accent-primary"
        />
        <span>
          <span className="block text-sm">Activar resumen diario</span>
          <span className="block text-xs text-muted-foreground">
            Apagarlo no borra a quien elegiste: al volver a encenderlo, lo reciben los mismos.
          </span>
        </span>
      </label>

      <div className="max-w-xs">
        <Field
          label="Hora de envio"
          htmlFor="sendAt"
          hint={`Hora de Colombia (${settings.timeZone}). Si no la cambias, ${horaLegible(settings.defaultSendAt)}.`}
          error={state.fieldErrors?.sendAt}
        >
          <Input
            name="sendAt"
            type="time"
            step={60}
            value={sendAt}
            onChange={(e) => setSendAt(e.target.value)}
            required
          />
        </Field>
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Destinatarios del resumen</legend>
        <p className="text-xs text-muted-foreground">
          Solo los numeros autorizados y activos de arriba. Para anadir otro, autorizalo primero.
        </p>

        {numeros.length === 0 ? (
          <EmptyState
            icon={Smartphone}
            title="Sin numeros para elegir"
            description="No hay numeros autorizados y activos disponibles para recibir el resumen diario."
          />
        ) : (
          <ul className="divide-y divide-border rounded-2xl border border-border">
            {numeros.map((c) => (
              <li key={c.id} className="px-4 py-3">
                <label className="flex cursor-pointer items-center gap-3">
                  <input
                    type="checkbox"
                    name="recipients"
                    value={c.id}
                    checked={marcado(c.id)}
                    onChange={(e) => {
                      const valor = e.target.checked;
                      setTocados((t) => ({ ...t, [c.id]: valor }));
                    }}
                    className="size-4 shrink-0 accent-primary"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">
                      {c.label ?? c.phone}
                    </span>
                    {c.label && (
                      <span className="block truncate text-xs text-muted-foreground">
                        {c.phone}
                      </span>
                    )}
                  </span>
                </label>

                {/*
                  Fuera de la label del numero: dentro, su texto se sumaria al
                  nombre de la casilla de arriba. El grupo lleva el nombre del
                  numero para que un lector de pantalla sepa de quien es.
                */}
                {marcado(c.id) && conCasilla && (
                  <div
                    role="group"
                    aria-label={`Fuera de la ventana de 24 horas, ${c.label ?? c.phone}`}
                    className="mt-2 ml-7 space-y-1"
                  >
                    <p className="text-xs font-medium">Fuera de la ventana de 24 horas</p>
                    <label className="flex cursor-pointer items-center gap-2">
                      <input
                        type="checkbox"
                        name="templateRecipients"
                        value={c.id}
                        checked={conPlantilla(c.id)}
                        onChange={(e) => {
                          const valor = e.target.checked;
                          setPlantillasTocadas((t) => ({ ...t, [c.id]: valor }));
                        }}
                        className="size-4 shrink-0 accent-primary"
                      />
                      <span className="text-sm">Solicitar confirmacion</span>
                    </label>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}

        {/*
          La casilla sin plantilla del negocio no hace nada, y sin esta linea
          parece que si: quien la marca esperaria que se le pregunte.
        */}
        {numeros.length > 0 && conCasilla && (
          <p className="text-xs text-muted-foreground">
            {hayPlantilla
              ? "A quien tenga marcado \"Solicitar confirmacion\" se le pregunta con la plantilla del negocio, si sigue aprobada. A los demas no se les envia nada mientras sigan fuera de la ventana."
              : "El negocio no tiene plantilla elegida: aunque esten marcados, fuera de la ventana no se le pregunta a nadie. Eligela abajo."}
          </p>
        )}

        {/*
          Los suspendidos no se ensenan -hoy no pueden recibirlo- pero tampoco
          se pierden al guardar. Sin esta linea, quien los eligio no sabria que
          siguen elegidos y que vuelven a recibirlo al reactivarlos.
        */}
        {settings.suspendedRecipients > 0 && (
          <p className="text-xs text-muted-foreground">
            {settings.suspendedRecipients === 1
              ? "1 numero elegido esta suspendido: no recibe ni el resumen ni la plantilla hasta que lo reactives, y sigue elegido como estaba."
              : `${settings.suspendedRecipients} numeros elegidos estan suspendidos: no reciben ni el resumen ni la plantilla hasta que los reactives, y siguen elegidos como estaban.`}
          </p>
        )}
      </fieldset>

      <Button type="submit" loading={pending}>
        {!pending && <Check aria-hidden />}
        Guardar resumen diario
      </Button>
    </form>
  );
}
