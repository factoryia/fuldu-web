"use client";

import { useActionState, useEffect, useState } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SelectNative } from "@/components/ui/select-native";
import { ModulePicker } from "@/components/negocio/module-picker";
import { createPlanAction, updatePlanAction, type PlanFormState } from "@/lib/actions/planes";
import { PLAN_PERIODS, PLAN_PERIOD_LABEL, type Plan, type ProductModule } from "@/types";

const INICIAL: PlanFormState = {};

/**
 * Alta y edicion de un plan: mismo formulario, mismos campos, misma validacion.
 * La unica diferencia es a que accion se ata el envio, porque entre crear y
 * editar solo cambia un id.
 *
 * <b>El precio se escribe en pesos, no en centavos.</b> Se convierte en la
 * accion del servidor con la misma regla que el catalogo de productos:
 * "99.000", "$99.000" y "99000" son todos noventa y nueve mil.
 */
export function PlanForm({
  plan,
  onGuardado,
  onCancelar,
}: {
  plan: Plan | null;
  onGuardado: (titulo: string) => void;
  onCancelar: () => void;
}) {
  const action = plan ? updatePlanAction.bind(null, plan.id) : createPlanAction;
  const [state, formAction, pending] = useActionState(action, INICIAL);

  // Las casillas viven en estado porque ModulePicker es controlado. Su <input>
  // sigue llamandose "modules", asi que viajan en el envio del formulario sin
  // que haya que copiarlas a un campo oculto.
  const [modules, setModules] = useState<ProductModule[]>(plan?.modules ?? []);

  // El titulo se sigue para poder nombrarlo en el aviso de exito: para cuando
  // el guardado termina, el dialogo ya se cerro y `plan` no dice el nombre
  // nuevo si acaban de cambiarlo.
  const [titulo, setTitulo] = useState(plan?.title ?? "");

  useEffect(() => {
    if (state.savedAt) onGuardado(titulo.trim() || (plan?.title ?? "El plan"));
    // `titulo` y `plan` quedan fuera a proposito: esto tiene que dispararse
    // cuando llega el guardado, no cada vez que se teclea una letra.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.savedAt, onGuardado]);

  return (
    <form action={formAction} className="space-y-4">
      {state.error && <Alert variant="error">{state.error}</Alert>}

      <Field label="Titulo" htmlFor="title" error={state.fieldErrors?.title}>
        <Input
          id="title"
          name="title"
          placeholder="Profesional"
          maxLength={80}
          value={titulo}
          onChange={(e) => setTitulo(e.target.value)}
        />
      </Field>

      <Field
        label="Descripcion"
        htmlFor="description"
        error={state.fieldErrors?.description}
        hint="Opcional. Una linea que diga para quien es."
      >
        <Input
          id="description"
          name="description"
          placeholder="Para equipos que ya venden por WhatsApp"
          maxLength={500}
          defaultValue={state.values?.description ?? plan?.description ?? ""}
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Precio"
          htmlFor="priceCents"
          error={state.fieldErrors?.priceCents}
          hint="En pesos. Un plan gratis es 0. No se cobra: sirve para estimar."
        >
          <Input
            id="priceCents"
            name="priceCents"
            inputMode="numeric"
            placeholder="99.000"
            defaultValue={state.values?.priceCents ?? aPesos(plan?.priceCents ?? null)}
          />
        </Field>

        <Field label="Periodo" htmlFor="period" error={state.fieldErrors?.period}>
          <SelectNative
            id="period"
            name="period"
            defaultValue={state.values?.period ?? plan?.period ?? "MONTHLY"}
          >
            {PLAN_PERIODS.map((p) => (
              <option key={p} value={p}>
                {PLAN_PERIOD_LABEL[p]}
              </option>
            ))}
          </SelectNative>
        </Field>
      </div>

      <Field
        label="Maximo de agentes"
        htmlFor="maxAgents"
        error={state.fieldErrors?.maxAgents}
        hint="Dejalo vacio para no poner tope. Cero no vale: seria un plan que nadie puede usar."
      >
        <Input
          id="maxAgents"
          name="maxAgents"
          type="number"
          min={1}
          step={1}
          inputMode="numeric"
          placeholder="Sin tope"
          defaultValue={state.values?.maxAgents ?? (plan?.maxAgents?.toString() ?? "")}
        />
      </Field>

      <div className="space-y-1.5">
        <p className="text-sm font-medium leading-none">Modulos incluidos</p>
        <p className="text-xs text-muted-foreground">
          Los chats, los agentes y las plantillas son el nucleo y van siempre. Sin
          marcar ninguno, el plan es solo eso.
        </p>
        <div className="pt-1">
          <ModulePicker selected={modules} onChange={setModules} disabled={pending} />
        </div>
      </div>

      <div className="flex flex-wrap justify-end gap-2 pt-1">
        <Button type="button" variant="outline" onClick={onCancelar} disabled={pending}>
          Cancelar
        </Button>
        <Button type="submit" loading={pending}>
          {plan ? "Guardar cambios" : "Crear plan"}
        </Button>
      </div>
    </form>
  );
}

/** De centavos al numero que se escribe: 9900000 -> "99.000". */
function aPesos(cents: number | null): string {
  if (cents == null) return "";
  return new Intl.NumberFormat("es-CO").format(cents / 100);
}
