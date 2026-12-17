"use client";

import Link from "next/link";
import { startTransition, useActionState, useState, type FormEvent } from "react";
import { Check } from "lucide-react";

import {
  saveDailySummaryTemplateAction,
  type DailySummaryTemplateState,
} from "@/lib/actions/resumen-diario";
import { TemplateStatusBadge } from "@/components/plantillas/template-status-badge";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { SelectNative } from "@/components/ui/select-native";
import type { DailySummarySettings, MessageTemplate } from "@/types";

const initial: DailySummaryTemplateState = {};

/** "nombre|idioma": Meta guarda una plantilla por idioma, y los dos juntos son la elegida. */
function clave(name: string, language: string) {
  return `${name}|${language}`;
}

/** Solo una aprobada y sin parametros sirve: el resumen no sabe llenar un {{1}}. */
function sirve(t: MessageTemplate) {
  return t.usable && t.parameters === 0;
}

/**
 * Con que plantilla pregunta el negocio, fuera de la ventana de 24 horas, si
 * quieren el resumen.
 *
 * Una sola para todo el resumen, y siempre de la cuenta de WhatsApp Business
 * del propio negocio: la lista sale de ahi, de Meta, y el backend vuelve a
 * buscarla en esa cuenta al guardarla y antes de cada envio. A quien se le
 * pregunta se marca en cada destinatario, arriba.
 *
 * El estado y lo que dice se leen de Meta, no de lo guardado: una plantilla
 * puede pausarse o rechazarse despues de elegirla, y aqui se tiene que ver.
 */
export function PlantillaDelResumenForm({
  businessId,
  settings,
  plantillas,
  motivo,
}: {
  businessId: string;
  settings: DailySummarySettings;
  /** Las de la cuenta del negocio, o null si no se pudieron leer. */
  plantillas: MessageTemplate[] | null;
  /** Por que no se pudieron leer, si no se pudieron. */
  motivo: string | null;
}) {
  const [state, formAction, pending] = useActionState(
    saveDailySummaryTemplateAction.bind(null, businessId),
    initial,
  );

  const guardado = state.settings ?? settings;
  const elegida = guardado.outOfWindowTemplate;
  const enMeta = elegida
    ? plantillas?.find((t) => t.name === elegida.name && t.language === elegida.language)
    : undefined;
  const opciones = (plantillas ?? []).filter(sirve);
  // Arranca en la elegida solo si se puede volver a elegir: una pausada o de
  // otra cuenta no esta en la lista, y un valor sin opcion dejaria el
  // desplegable mostrando una cosa y mandando otra.
  const [valor, setValor] = useState(() => {
    const actual = settings.outOfWindowTemplate;
    const suya = actual ? clave(actual.name, actual.language) : "";
    return actual?.fromConnectedAccount && opciones.some((t) => clave(t.name, t.language) === suya)
      ? suya
      : "";
  });

  // onSubmit y no action={...}, como el resto de formularios del resumen: con
  // action, React devuelve el formulario a sus valores iniciales al terminar.
  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    startTransition(() => formAction(datos));
  }

  return (
    <form onSubmit={enviar} className="space-y-4">
      <div>
        <h3 className="text-sm font-medium">Plantilla fuera de la ventana de 24 horas</h3>
        <p className="mt-0.5 text-xs text-muted-foreground">
          WhatsApp solo deja escribirle primero a quien no le ha escrito al asistente en 24 horas con
          una plantilla aprobada de tu cuenta. Con ella se le pregunta si quiere el resumen, y lo
          recibe si contesta que si. A quien se le pregunta se marca en cada destinatario.
        </p>
      </div>

      {state.error && <Alert variant="error">{state.error}</Alert>}
      {state.savedAt && !state.error && <Alert variant="success">Guardado.</Alert>}

      {elegida ? (
        <div className="space-y-2 rounded-2xl border border-border px-4 py-3">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="font-medium">
              {elegida.name} ({elegida.language})
            </span>
            {!elegida.fromConnectedAccount ? (
              <span className="text-xs text-destructive">
                Es de otra cuenta de WhatsApp Business: elige una de la cuenta conectada.
              </span>
            ) : enMeta ? (
              <TemplateStatusBadge status={enMeta.status} />
            ) : plantillas !== null ? (
              <span className="text-xs text-destructive">Ya no existe en tu cuenta de WhatsApp Business.</span>
            ) : null}
          </div>
          {enMeta && (
            <blockquote className="whitespace-pre-line border-l-2 border-border pl-3 text-sm">
              {enMeta.preview}
            </blockquote>
          )}
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">
          Sin plantilla: fuera de la ventana no se le pregunta a nadie.
        </p>
      )}

      {!settings.whatsappBusinessAccountId ? (
        <Alert variant="info">
          Para elegir una, conecta la cuenta de WhatsApp Business del negocio en{" "}
          <Link href="/plantillas" className="underline">
            Plantillas
          </Link>
          .
        </Alert>
      ) : plantillas === null ? (
        <Alert variant="error">No se pudieron leer las plantillas de tu cuenta: {motivo}</Alert>
      ) : (
        <>
          <div className="max-w-md">
            <Field
              label="Plantilla"
              htmlFor="template"
              hint={
                opciones.length === 0
                  ? "Tu cuenta no tiene plantillas aprobadas sin parametros. Crea una en Plantillas."
                  : "Solo las aprobadas y sin parametros de tu cuenta de WhatsApp Business."
              }
            >
              <SelectNative
                id="template"
                name="template"
                value={valor}
                onChange={(e) => setValor(e.target.value)}
              >
                <option value="">Sin plantilla</option>
                {opciones.map((t) => (
                  <option key={clave(t.name, t.language)} value={clave(t.name, t.language)}>
                    {t.name} ({t.language})
                  </option>
                ))}
              </SelectNative>
            </Field>
          </div>

          <Button type="submit" loading={pending}>
            {!pending && <Check aria-hidden />}
            Guardar plantilla
          </Button>
        </>
      )}
    </form>
  );
}
