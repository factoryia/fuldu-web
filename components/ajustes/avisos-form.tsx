"use client";

import { useActionState, useState } from "react";
import { BellRing, Check, X } from "lucide-react";

import {
  guardarAvisosAction,
  probarAvisoAction,
  type EscalamientoState,
  type PruebaState,
} from "@/lib/actions/escalamiento";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { EscalationSettings } from "@/types";

const inicial: EscalamientoState = {};
const inicialPrueba: PruebaState = {};

const PESOS = new Intl.NumberFormat("es-CO");

/**
 * Cuando una conversacion tiene que verla una persona.
 *
 * Estas reglas se evaluan en codigo, no las decide el agente. "Avisa si
 * declara mas de cincuenta millones" es una comparacion, y escrita como
 * instruccion en el manual del agente se convierte en algo que se cumple casi
 * siempre. Con una cifra grande encima de la mesa, casi siempre no alcanza.
 */
export function AvisosForm({
  businessId,
  settings,
}: {
  businessId: string;
  settings: EscalationSettings;
}) {
  const [state, guardar, guardando] = useActionState(
    guardarAvisosAction.bind(null, businessId),
    inicial,
  );
  const [prueba, probar, probando] = useActionState(
    probarAvisoAction.bind(null, businessId),
    inicialPrueba,
  );

  const [enabled, setEnabled] = useState(settings.enabled);

  return (
    <div className="space-y-6">
      <form action={guardar} className="space-y-6">
        {state.error && <Alert variant="error">{state.error}</Alert>}
        {state.savedAt && !state.error && (
          <Alert variant="success">Guardado. Aplica al siguiente mensaje que entre.</Alert>
        )}

        <section className="rounded-xl border border-border bg-card">
          <header className="border-b border-border p-4 sm:p-6">
            <h2 className="text-sm font-medium">Avisos automaticos</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              El agente sigue atendiendo igual y el cliente no nota nada. Lo que cambia es
              que el chat queda marcado en la bandeja y al dueno le llega un correo.
            </p>
          </header>

          <div className="space-y-5 p-4 sm:p-6">
            <label className="flex cursor-pointer items-start gap-2.5">
              <input
                type="checkbox"
                name="enabled"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
                className="mt-0.5 size-4 shrink-0 accent-primary"
              />
              <span>
                <span className="block text-sm">Avisarme por reglas</span>
                <span className="block text-xs text-muted-foreground">
                  Se avisa una sola vez por conversacion. Un correo por mensaje termina
                  en la papelera, y eso apaga la alarma.
                </span>
              </span>
            </label>

            <Field
              label="Avisarme desde este monto"
              htmlFor="amountThreshold"
              hint="En pesos. Si el cliente menciona una cifra igual o mayor, se avisa. Vacio = no se mira el monto."
              error={state.fieldErrors?.amountThreshold}
            >
              <Input
                name="amountThreshold"
                inputMode="numeric"
                placeholder="50.000.000"
                defaultValue={
                  settings.amountThreshold ? PESOS.format(settings.amountThreshold) : ""
                }
                disabled={!enabled}
              />
            </Field>

            <Field
              label="Palabras que quiero revisar"
              htmlFor="keywords"
              hint="Separadas por coma. No distingue mayusculas ni tildes, y basta con que aparezcan dentro de otra palabra: 'demanda' salta tambien con 'demandarlos'."
            >
              <Input
                name="keywords"
                placeholder="abogado, demanda, tutela, cancelar"
                defaultValue={settings.keywords}
                disabled={!enabled}
              />
            </Field>
          </div>

          <footer className="flex justify-end border-t border-border p-4 sm:px-6">
            <Button type="submit" disabled={guardando}>
              {guardando ? "Guardando..." : "Guardar"}
            </Button>
          </footer>
        </section>
      </form>

      {/*
        Probar sin esperar a que vuelva a pasar en vivo.
        Va en su propio formulario: enviar la prueba no puede guardar los
        ajustes a medio escribir, y guardar no puede borrar la prueba.
      */}
      <form action={probar} className="rounded-xl border border-border bg-card">
        <header className="border-b border-border p-4 sm:p-6">
          <h2 className="text-sm font-medium">Probar una frase</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Pega algo que te haya escrito un cliente y mira si habria saltado. Se prueba
            contra lo ya guardado, y no se envia ni se guarda nada.
          </p>
        </header>

        <div className="space-y-4 p-4 sm:p-6">
          <Field label="La frase" htmlFor="texto">
            <Input
              name="texto"
              placeholder="Buenas, tengo 500 millones para invertir"
              defaultValue={prueba.texto ?? ""}
            />
          </Field>

          {prueba.error && <Alert variant="error">{prueba.error}</Alert>}

          {prueba.resultado && (
            <div
              className={`flex items-start gap-2.5 rounded-lg border p-3 text-sm ${
                prueba.resultado.saltaria
                  ? "border-primary/30 bg-primary/5"
                  : "border-border bg-background"
              }`}
            >
              {prueba.resultado.saltaria ? (
                <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
              ) : (
                <X className="mt-0.5 size-4 shrink-0 text-subtle" aria-hidden />
              )}
              <div>
                <p>{prueba.resultado.saltaria ? "Si avisaria." : "No avisaria."}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {prueba.resultado.porMonto &&
                    `Por el monto: leyo $${PESOS.format(prueba.resultado.montoDetectado ?? 0)}.`}
                  {!prueba.resultado.porMonto &&
                    prueba.resultado.palabra &&
                    `Por la palabra "${prueba.resultado.palabra}".`}
                  {/*
                    Se ensena la cifra leida aunque no dispare. Ver "leo
                    $500.000" cuando escribiste "$500.000.000" es lo que delata
                    un problema de lectura; un "no avisaria" a secas lo
                    esconderia y el fallo se descubriria en vivo.
                  */}
                  {!prueba.resultado.saltaria &&
                    prueba.resultado.montoDetectado !== null &&
                    `Leyo $${PESOS.format(prueba.resultado.montoDetectado)}, que no llega al monto configurado.`}
                  {!prueba.resultado.saltaria &&
                    prueba.resultado.montoDetectado === null &&
                    !prueba.resultado.palabra &&
                    "No vio ninguna cifra ni ninguna de tus palabras."}
                </p>
              </div>
            </div>
          )}
        </div>

        <footer className="flex items-center justify-between gap-3 border-t border-border p-4 sm:px-6">
          <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <BellRing className="size-3.5" aria-hidden />
            No envia ningun aviso
          </span>
          <Button type="submit" variant="secondary" disabled={probando}>
            {probando ? "Probando..." : "Probar"}
          </Button>
        </footer>
      </form>
    </div>
  );
}
