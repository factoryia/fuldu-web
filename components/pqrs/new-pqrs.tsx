"use client";

import { useActionState, useEffect, useState } from "react";
import { Plus, X } from "lucide-react";

import { registerPqrsAction, type PqrsFormState } from "@/lib/actions/pqrs";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  PQRS_REPORTER_LABEL,
  PQRS_TYPE_LABEL,
  type PqrsModule,
  type PqrsReporter,
  type PqrsType,
} from "@/types";

const INICIAL: PqrsFormState = {};

const SELECT_CLASS =
  "h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring";

const TIPOS = Object.keys(PQRS_TYPE_LABEL) as PqrsType[];
const REPORTANTES = Object.keys(PQRS_REPORTER_LABEL) as PqrsReporter[];

/**
 * Alta a mano de un caso.
 *
 * Es la misma fila que crea el agente por WhatsApp, no una tabla aparte: un
 * caso que alguien conto en el mostrador y uno que llego por chat se gestionan
 * igual, y separarlos obligaria a mirar en dos sitios.
 */
export function NewPqrs({
  businessId,
  modules,
}: {
  businessId: string;
  modules: PqrsModule[];
}) {
  const [abierto, setAbierto] = useState(false);
  const [modulo, setModulo] = useState("");
  const action = registerPqrsAction.bind(null, businessId);
  const [state, formAction, pending] = useActionState(action, INICIAL);

  useEffect(() => {
    if (state.savedAt) {
      setAbierto(false);
      setModulo("");
    }
  }, [state.savedAt]);

  const exigeCorreo = modules.find((m) => m.key === modulo)?.requiresEmail ?? false;

  if (!abierto) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={() => setAbierto(true)}>
          <Plus aria-hidden />
          Registrar caso
        </Button>
        {state.ticket && (
          <p className="text-xs text-muted-foreground">
            Registrado con el ticket{" "}
            <span className="font-mono tabular-nums text-foreground">{state.ticket}</span>
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <h2 className="text-sm font-medium">Registrar caso</h2>
          <p className="text-xs text-muted-foreground">
            Al guardarlo sale un numero de ticket para darselo al cliente.
          </p>
        </div>
        <Button variant="ghost" size="sm" onClick={() => setAbierto(false)} aria-label="Cerrar">
          <X aria-hidden />
        </Button>
      </div>

      <form action={formAction} className="space-y-4">
        {state.error && <Alert variant="error">{state.error}</Alert>}

        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Tipo" htmlFor="type" error={state.fieldErrors?.type}>
            <select
              id="type"
              name="type"
              defaultValue={state.values?.type ?? "QUEJA"}
              className={SELECT_CLASS}
            >
              {TIPOS.map((t) => (
                <option key={t} value={t}>
                  {PQRS_TYPE_LABEL[t]}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Quien reporta" htmlFor="reporter">
            <select
              id="reporter"
              name="reporter"
              defaultValue={state.values?.reporter ?? "CLIENTE"}
              className={SELECT_CLASS}
            >
              {REPORTANTES.map((r) => (
                <option key={r} value={r}>
                  {PQRS_REPORTER_LABEL[r]}
                </option>
              ))}
            </select>
          </Field>

          <Field
            label="Area"
            htmlFor="moduleKey"
            hint={modules.length === 0 ? "Aun no tienes areas." : "Opcional."}
          >
            <select
              id="moduleKey"
              name="moduleKey"
              value={modulo}
              onChange={(e) => setModulo(e.target.value)}
              className={SELECT_CLASS}
              disabled={modules.length === 0}
            >
              <option value="">Sin clasificar</option>
              {modules.map((m) => (
                <option key={m.id} value={m.key}>
                  {m.label}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <Field label="Asunto" htmlFor="subject" error={state.fieldErrors?.subject}>
          <Input
            id="subject"
            name="subject"
            placeholder="La carne llego fria"
            defaultValue={state.values?.subject}
          />
        </Field>

        <Field
          label="Que paso"
          htmlFor="description"
          error={state.fieldErrors?.description}
          hint="Con las palabras del cliente. Es lo que lee el area que lo atiende."
        >
          <textarea
            id="description"
            name="description"
            rows={3}
            defaultValue={state.values?.description}
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring"
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Telefono de quien reporta"
            htmlFor="customerPhone"
            error={state.fieldErrors?.customerPhone}
            hint="Es lo que reencuentra el ticket si luego escribe."
          >
            <Input
              id="customerPhone"
              name="customerPhone"
              placeholder="573001112233"
              defaultValue={state.values?.customerPhone}
            />
          </Field>

          <Field label="Nombre" htmlFor="customerName" hint="Vacio si pidio ser anonimo.">
            <Input
              id="customerName"
              name="customerName"
              defaultValue={state.values?.customerName}
            />
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Correo"
            htmlFor="customerEmail"
            hint={
              exigeCorreo
                ? "Esta area no se puede registrar sin correo."
                : "Opcional, pero sin el no se le puede responder."
            }
          >
            <Input
              id="customerEmail"
              name="customerEmail"
              type="email"
              defaultValue={state.values?.customerEmail}
            />
          </Field>

          <Field label="Ciudad o sede" htmlFor="customerCity" hint="Opcional.">
            <Input
              id="customerCity"
              name="customerCity"
              defaultValue={state.values?.customerCity}
            />
          </Field>
        </div>

        <div className="flex gap-2">
          <Button type="submit" loading={pending}>
            Registrar
          </Button>
          <Button type="button" variant="ghost" onClick={() => setAbierto(false)}>
            Cancelar
          </Button>
        </div>
      </form>
    </div>
  );
}
