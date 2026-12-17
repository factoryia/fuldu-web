"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { LifeBuoy } from "lucide-react";

import { crearSolicitudSoporteAction, type SoporteState } from "@/lib/actions/soporte";
import { toast } from "@/lib/toast";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import {
  EvidenciasSoporte,
  type EvidenciasSoporteHandle,
} from "@/components/ajustes/soporte-evidencias";

const initial: SoporteState = {};

/**
 * Abre un modal para pedir soporte tecnico.
 *
 * La pagina muestra el historial; pedir ayuda es una accion puntual y va en
 * dialogo, no como un formulario que ocupa media pantalla.
 */
export function SoporteForm() {
  const [pedido, setPedido] = useState(false);
  const [state, formAction, pending] = useActionState(
    crearSolicitudSoporteAction,
    initial,
  );

  /*
    El dialogo se cierra solo cuando el envio sale bien, sin setState dentro de
    un efecto: se recuerda que marca de guardado habia al abrirlo, y en cuanto
    la accion devuelve una nueva, esta comparacion pasa a ser falsa y el dialogo
    desaparece en el mismo render. Es el mismo montaje que AgendarSoporte.
  */
  const [marcaAlAbrir, setMarcaAlAbrir] = useState<number | undefined>(undefined);
  const abierto = pedido && state.savedAt === marcaAlAbrir;

  // El aviso si es un efecto: es un empujon a algo de fuera, no estado.
  useEffect(() => {
    if (!state.savedAt || state.error) return;
    toast(
      "Solicitud enviada. Te avisaremos con la fecha del mantenimiento.",
      "success",
    );
  }, [state.savedAt, state.error]);

  function abrir() {
    setMarcaAlAbrir(state.savedAt);
    setPedido(true);
  }

  /*
    Las imagenes no viajan en el formulario por si solas: viven en el campo de
    evidencias -un campo de archivo no deja quitar una sola- y se anaden aqui,
    justo antes de mandar. Sin ninguna, el formulario sale exactamente como
    antes, y la accion manda el mismo JSON de siempre.
  */
  const evidencias = useRef<EvidenciasSoporteHandle>(null);

  function enviar(datos: FormData) {
    for (const archivo of evidencias.current?.archivos() ?? []) {
      datos.append("evidence", archivo);
    }
    formAction(datos);
  }

  return (
    <>
      <Button onClick={abrir}>
        <LifeBuoy aria-hidden />
        Pedir soporte
      </Button>

      {abierto && (
        <Dialog
          title="Pedir soporte tecnico"
          description="Cuentanos que pasa o que necesitas revisar. Nosotros te asignamos la fecha y la hora del mantenimiento."
          onClose={() => setPedido(false)}
          size="lg"
        >
          <form action={enviar} className="space-y-4">
            {state.error && <Alert variant="error">{state.error}</Alert>}

            <Field
              label="Que necesitas"
              htmlFor="description"
              hint="Entre mas concreto, antes se resuelve: que dejo de funcionar, desde cuando, y por que canal lo notaste."
              error={state.fieldErrors?.description}
            >
              <textarea
                key={state.savedAt ?? "nuevo"}
                id="description"
                name="description"
                rows={6}
                maxLength={4000}
                required
                minLength={10}
                placeholder="Ejemplo: desde el lunes el agente no contesta los mensajes de WhatsApp, aunque si entran a la bandeja."
                defaultValue={state.values?.description ?? ""}
                disabled={pending}
                autoFocus
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none transition-colors placeholder:text-subtle focus-visible:border-primary disabled:opacity-50"
              />
            </Field>

            <EvidenciasSoporte
              ref={evidencias}
              disabled={pending}
              error={state.fieldErrors?.evidence}
            />

            <p className="text-xs text-muted-foreground">
              La fecha de la solicitud la pone el sistema.
            </p>

            <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" onClick={() => setPedido(false)}>
                Cancelar
              </Button>
              <Button type="submit" loading={pending}>
                {pending ? "Enviando..." : "Enviar solicitud"}
              </Button>
            </div>
          </form>
        </Dialog>
      )}
    </>
  );
}
