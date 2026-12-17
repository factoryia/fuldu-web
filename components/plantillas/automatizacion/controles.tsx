"use client";

import { useActionState, useState, useTransition } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

import {
  apagarAction,
  confirmarPlantillaAction,
  encenderAction,
  guardarConfiguracionAction,
  guardarTextosAction,
  registrarExclusionAction,
  resolverExclusionAction,
  revisarEnvioAction,
  verificarPlantillaAction,
  type ConfiguracionState,
  type PlantillaState,
  type ResultadoDeAccion,
  type TextosState,
} from "@/lib/actions/automatizacion";
import { ALCANCE, ESTADO_DE_PLANTILLA, accionesDeExclusion, etiqueta } from "@/lib/automatizacion";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SelectNative } from "@/components/ui/select-native";
import type {
  AiAgent,
  ContactExclusionRow,
  ExclusionScope,
  MessageTemplate,
  PermissionQuestionVersion,
  Tag,
  TemplateAutomationConfig,
} from "@/types";

// ================================================================ interruptor

/** Encender pide todas las comprobaciones; si alguna falla, se dice cual. */
export function Interruptor({ businessId, encendida }: { businessId: string; encendida: boolean }) {
  const [pending, startTransition] = useTransition();
  const [resultado, setResultado] = useState<ResultadoDeAccion | null>(null);

  const cambiar = () =>
    startTransition(async () => {
      setResultado(encendida ? await apagarAction(businessId) : await encenderAction(businessId));
    });

  return (
    <div className="space-y-3">
      <Button variant={encendida ? "outline" : "primary"} onClick={cambiar} disabled={pending}>
        {encendida ? "Apagar" : "Encender"}
      </Button>
      {resultado?.error && <Alert variant="error">{resultado.error}</Alert>}
      {resultado?.blockers && resultado.blockers.length > 0 && (
        <Alert variant="warning" title="No se pudo encender">
          <ul className="list-disc pl-4">
            {resultado.blockers.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
        </Alert>
      )}
    </div>
  );
}

// ============================================================ configuracion

export function ConfiguracionForm({
  businessId,
  actual,
  plantillas,
  etiquetas,
  agentes,
}: {
  businessId: string;
  actual: TemplateAutomationConfig | null;
  /** null si Meta no respondio: entonces no se puede decir que no haya ninguna. */
  plantillas: MessageTemplate[] | null;
  etiquetas: Tag[];
  agentes: AiAgent[];
}) {
  const [state, formAction, pending] = useActionState<ConfiguracionState, FormData>(
    guardarConfiguracionAction.bind(null, businessId),
    {},
  );
  const v = state.values;
  const marketing = (plantillas ?? []).filter((p) => p.category === "MARKETING");
  const [plantilla, setPlantilla] = useState(
    v ? `${v.templateName}|${v.templateLanguage}` : actual ? `${actual.templateName}|${actual.templateLanguage}` : "",
  );
  const [nombre, idioma] = plantilla.split("|");
  const err = state.fieldErrors ?? {};

  return (
    <form action={formAction} className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Al guardar, el seguimiento queda apagado hasta que lo vuelvas a encender. Si cambias la plantilla,
        tendras que confirmar su texto otra vez en el paso 2.
      </p>
      <Field label="Plantilla que se envia" htmlFor="plantilla" error={err.templateName}
             hint="Solo aparecen las plantillas de categoria Marketing">
        <SelectNative value={plantilla} onChange={(e) => setPlantilla(e.target.value)}>
          <option value="">Elige una plantilla</option>
          {marketing.map((p) => (
            <option key={p.name + p.language} value={`${p.name}|${p.language}`}>
              {p.name} ({p.language}){p.status !== "APPROVED" ? ` - ${etiqueta(ESTADO_DE_PLANTILLA, p.status)}` : ""}
            </option>
          ))}
        </SelectNative>
      </Field>
      {plantillas !== null && marketing.length === 0 && (
        <p className="text-xs text-muted-foreground">
          No hay plantillas de marketing para elegir. Crea una en{" "}
          <Link href="/plantillas" className="font-medium text-foreground underline underline-offset-2">
            Plantillas
          </Link>{" "}
          y vuelve cuando Meta la apruebe.
        </p>
      )}
      <input type="hidden" name="templateName" value={nombre ?? ""} />
      <input type="hidden" name="templateLanguage" value={idioma ?? ""} />

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Personalizar con el nombre" htmlFor="bodyParam"
               hint="Si el texto de la plantilla tiene un espacio para el nombre ({{1}})">
          <SelectNative name="bodyParam" defaultValue={v?.bodyParam ?? actual?.bodyParam ?? "NONE"}>
            <option value="NONE">No: la plantilla no tiene espacios para completar</option>
            <option value="CONTACT_NAME">Si: poner el nombre del cliente</option>
          </SelectNative>
        </Field>
        <Field label="Si no conocemos el nombre, poner" htmlFor="nameFallback" error={err.nameFallback}
               hint="Solo si personalizas con el nombre">
          <Input name="nameFallback" defaultValue={v?.nameFallback ?? actual?.nameFallback ?? ""} />
        </Field>
        <Field label="Hora del primer mensaje (Colombia)" htmlFor="firstSendAt" error={err.firstSendAt}
               hint="Formato 24 h. Sale en la hora siguiente; si no alcanza, se intenta al dia siguiente">
          <Input name="firstSendAt" defaultValue={v?.firstSendAt ?? actual?.firstSendAt?.slice(0, 5) ?? "19:30"} />
        </Field>
        <Field label="Hora del segundo mensaje (dia siguiente)" htmlFor="followUpAt" error={err.followUpAt}
               hint="Formato 24 h. Sale en las 2 horas siguientes; si no alcanza, ya no se envia">
          <Input name="followUpAt" defaultValue={v?.followUpAt ?? actual?.followUpAt?.slice(0, 5) ?? "08:00"} />
        </Field>
        <Field label="Boton para no recibir mas mensajes" htmlFor="optOutButtonIndex"
               error={err.optOutButtonIndex}
               hint="Su posicion entre los botones de la plantilla: el primero es 0. Vacio si no tiene ese boton">
          <Input name="optOutButtonIndex"
                 defaultValue={v?.optOutButtonIndex ?? (actual?.optOutButtonIndex ?? "").toString()} />
        </Field>
        <Field label="Agente de Crea Patrimonio" htmlFor="agentId" error={err.agentId}
               hint="Tiene que estar activo y respondiendo solo; si no, el seguimiento no se envia">
          <SelectNative name="agentId" defaultValue={v?.agentId ?? actual?.agentId ?? ""}>
            <option value="">Elige un agente</option>
            {agentes.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </SelectNative>
        </Field>
      </div>

      <Field label="Etiqueta de simulacion completada" htmlFor="reservedTag" error={err.reservedTag}
             hint="Mezzi la pone sola cuando el cliente termina una simulacion. Si alguien la pone a mano, no cuenta para enviar">
        <SelectNative name="reservedTag" defaultValue={v?.reservedTag ?? actual?.reservedTag ?? ""}>
          <option value="">Elige la etiqueta</option>
          {etiquetas.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </SelectNative>
      </Field>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Otras etiquetas que debe tener la conversacion (opcional)</legend>
        {err.requiredTags && <p className="text-xs text-destructive">{err.requiredTags}</p>}
        <div className="flex flex-wrap gap-3">
          {etiquetas.map((t) => (
            <label key={t.id} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                name="requiredTags"
                value={t.id}
                defaultChecked={(v?.requiredTags ?? actual?.requiredTags ?? []).includes(t.id)}
              />
              {t.name}
            </label>
          ))}
        </div>
      </fieldset>

      {state.error && <Alert variant="error">{state.error}</Alert>}
      {state.ok && (
        <Alert variant="success">Configuracion guardada. El seguimiento quedo apagado hasta que lo enciendas.</Alert>
      )}
      <Button type="submit" disabled={pending}>
        Guardar configuracion
      </Button>
    </form>
  );
}

// ================================================================ plantilla

export function VerificarPlantilla({ businessId, confirmada }: { businessId: string; confirmada: boolean }) {
  const [pending, startTransition] = useTransition();
  const [estado, setEstado] = useState<PlantillaState | null>(null);
  const [confirmacion, setConfirmacion] = useState<ResultadoDeAccion | null>(null);
  const check = estado?.check;

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        Trae de Meta la plantilla completa (encabezado, texto, pie y botones) para que la revises. Si despues
        alguien la cambia en Meta, el seguimiento se apaga solo hasta que la confirmes de nuevo.{" "}
        {confirmada ? "La plantilla actual ya esta confirmada." : "Todavia no esta confirmada."}
      </p>
      <Button
        variant="outline"
        disabled={pending}
        onClick={() => startTransition(async () => setEstado(await verificarPlantillaAction(businessId)))}
      >
        Ver la plantilla de Meta
      </Button>
      {estado?.error && <Alert variant="error">{estado.error}</Alert>}
      {check && (
        <div className="space-y-2 rounded-xl border border-border p-4">
          {check.preview && <p className="whitespace-pre-wrap text-sm">{check.preview}</p>}
          {check.fingerprint && (
            <p className="text-xs text-muted-foreground">
              Codigo de esta version: <span className="font-mono">{check.fingerprint.slice(0, 12)}</span>
            </p>
          )}
          {check.blockers.length > 0 ? (
            <Alert variant="warning" title="Esta plantilla no se puede usar todavia">
              <ul className="list-disc pl-4">
                {check.blockers.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            </Alert>
          ) : (
            check.fingerprint &&
            !check.confirmed && (
              <Button
                disabled={pending}
                onClick={() =>
                  startTransition(async () =>
                    setConfirmacion(await confirmarPlantillaAction(businessId, check.fingerprint!)),
                  )
                }
              >
                Confirmar esta plantilla tal como esta
              </Button>
            )
          )}
          {check.confirmed && <Alert variant="success">Esta es la version confirmada.</Alert>}
          {confirmacion?.error && <Alert variant="error">{confirmacion.error}</Alert>}
          {confirmacion?.ok && <Alert variant="success">Plantilla confirmada.</Alert>}
        </div>
      )}
    </div>
  );
}

// =================================================================== textos

export function TextosForm({ businessId, actual }: { businessId: string; actual: PermissionQuestionVersion | null }) {
  const [state, formAction, pending] = useActionState<TextosState, FormData>(
    guardarTextosAction.bind(null, businessId),
    {},
  );
  const v = state.values;
  const err = state.fieldErrors ?? {};
  const val = (k: keyof PermissionQuestionVersion, porDefecto = "") =>
    (v?.[k as keyof typeof v] as string | undefined) ?? (actual?.[k] as string | number | undefined)?.toString() ?? porDefecto;

  return (
    <form action={formAction} className="space-y-4">
      <Alert variant="warning">
        Estos textos los deben aprobar los responsables legales antes de usarse. Al guardarlos se crea una
        version nueva que reemplaza la anterior, y el seguimiento se apaga. Guardar no equivale a la aprobacion
        legal.
      </Alert>
      <Field label="Pregunta de permiso" htmlFor="questionText" error={err.questionText}
             hint="Se envia poco despues de la simulacion, si el cliente escribio en las ultimas 24 horas">
        <textarea name="questionText" rows={3} className="admin-control w-full py-2" defaultValue={val("questionText")} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Boton para aceptar (max. 20 caracteres)" htmlFor="yesLabel" error={err.yesLabel}>
          <Input name="yesLabel" maxLength={20} defaultValue={val("yesLabel")} />
        </Field>
        <Field label="Boton para no aceptar (max. 20 caracteres)" htmlFor="noLabel" error={err.noLabel}>
          <Input name="noLabel" maxLength={20} defaultValue={val("noLabel")} />
        </Field>
        <Field label="Respuesta si acepta" htmlFor="ackYes" error={err.ackYes}>
          <Input name="ackYes" defaultValue={val("ackYes")} />
        </Field>
        <Field label="Respuesta si no acepta" htmlFor="ackNo" error={err.ackNo}>
          <Input name="ackNo" defaultValue={val("ackNo")} />
        </Field>
      </div>
      <Field label="Respuesta cuando pide no recibir mas mensajes" htmlFor="optOutAck" error={err.optOutAck}
             hint="Se envia tal cual, una sola vez">
        <Input name="optOutAck" defaultValue={val("optOutAck")} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Duracion del permiso (dias)" htmlFor="validityDays" error={err.validityDays}
               hint="Desde que el cliente acepta">
          <Input name="validityDays" defaultValue={val("validityDays", "365")} />
        </Field>
        <Field label="Dias para responder la pregunta" htmlFor="askExpiryDays" error={err.askExpiryDays}>
          <Input name="askExpiryDays" defaultValue={val("askExpiryDays", "7")} />
        </Field>
        <Field label="Referencia de la aprobacion" htmlFor="legalReference" hint="Opcional: numero de acta, concepto juridico...">
          <Input name="legalReference" defaultValue={val("legalReference")} />
        </Field>
      </div>
      {state.error && <Alert variant="error">{state.error}</Alert>}
      {state.ok && (
        <Alert variant="success">Textos guardados como version nueva. El seguimiento quedo apagado.</Alert>
      )}
      <Button type="submit" disabled={pending}>
        Guardar como version nueva
      </Button>
    </form>
  );
}

// ================================================================ revision

export function RevisarEnvio({ businessId, sendId }: { businessId: string; sendId: string }) {
  const [nota, setNota] = useState("");
  const [pending, startTransition] = useTransition();
  const [r, setR] = useState<ResultadoDeAccion | null>(null);
  if (r?.ok) return <span className="text-xs text-muted-foreground">Revision anotada</span>;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Input
        aria-label="Nota de la revision"
        placeholder="Que revisaste o decidiste"
        value={nota}
        onChange={(e) => setNota(e.target.value)}
        className="h-8 min-w-0 flex-1 basis-40"
      />
      <Button size="sm" variant="outline" disabled={pending}
              onClick={() => startTransition(async () => setR(await revisarEnvioAction(businessId, sendId, nota)))}>
        Anotar
      </Button>
      {r?.error && <span className="text-xs text-destructive">{r.error}</span>}
    </div>
  );
}

// ============================================================== exclusiones

const ALCANCES = Object.keys(ALCANCE) as ExclusionScope[];

export function RegistrarExclusion({ businessId }: { businessId: string }) {
  const [contacto, setContacto] = useState("");
  const [alcance, setAlcance] = useState<ExclusionScope>("ALL_WHATSAPP");
  const [motivo, setMotivo] = useState("");
  const [pending, startTransition] = useTransition();
  const [r, setR] = useState<ResultadoDeAccion | null>(null);

  // Plegado: en la pestana de bajas lo primero es la lista que se viene a
  // consultar. Sigue montado al plegarlo, asi que no se pierde lo escrito.
  return (
    <details className="group rounded-xl border border-border bg-card [&_summary]:list-none">
      <summary className="flex cursor-pointer items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium transition-colors hover:bg-accent/50">
        <ChevronRight
          className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-90"
          aria-hidden
        />
        Registrar que un contacto no quiere recibir mensajes
      </summary>
      <div className="space-y-3 border-t border-border px-4 py-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Telefono del contacto" htmlFor="excl-contacto" error={r?.fieldErrors?.contactRef}>
            <Input value={contacto} onChange={(e) => setContacto(e.target.value)} />
          </Field>
          <Field label="Que deja de recibir" htmlFor="excl-alcance">
            <SelectNative value={alcance} onChange={(e) => setAlcance(e.target.value as ExclusionScope)}>
              {ALCANCES.map((a) => (
                <option key={a} value={a}>
                  {ALCANCE[a]}
                </option>
              ))}
            </SelectNative>
          </Field>
          <Field label="Motivo" htmlFor="excl-motivo" error={r?.fieldErrors?.reason}>
            <Input value={motivo} onChange={(e) => setMotivo(e.target.value)} />
          </Field>
        </div>
        {r?.error && <Alert variant="error">{r.error}</Alert>}
        {r?.ok && <Alert variant="success">Baja registrada.</Alert>}
        <Button
          variant="outline"
          disabled={pending}
          onClick={() =>
            startTransition(async () =>
              setR(await registrarExclusionAction(businessId, { contactRef: contacto, scope: alcance, reason: motivo })),
            )
          }
        >
          Registrar baja
        </Button>
      </div>
    </details>
  );
}

export function ResolverExclusion({
  businessId,
  exclusion,
}: {
  businessId: string;
  exclusion: ContactExclusionRow;
}) {
  const acciones = accionesDeExclusion(exclusion);
  const [nota, setNota] = useState("");
  const [alcance, setAlcance] = useState<ExclusionScope>("AUTOMATED");
  const [pending, startTransition] = useTransition();
  const [r, setR] = useState<ResultadoDeAccion | null>(null);
  if (acciones.length === 0) return null;
  if (r?.ok) return <span className="text-xs text-muted-foreground">Hecho</span>;

  const hacer = (accion: "confirmar" | "descartar" | "revocar") =>
    startTransition(async () => setR(await resolverExclusionAction(businessId, exclusion.id, accion, nota, alcance)));

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Input aria-label="Motivo de la resolucion" placeholder="Motivo (obligatorio)" value={nota}
             onChange={(e) => setNota(e.target.value)} className="h-8 w-48" />
      {acciones.includes("confirmar") && (
        <>
          <SelectNative aria-label="Que deja de recibir" value={alcance} className="h-8 w-56"
                        onChange={(e) => setAlcance(e.target.value as ExclusionScope)}>
            {ALCANCES.filter((a) => a !== "AUTOMATION").map((a) => (
              <option key={a} value={a}>
                {ALCANCE[a]}
              </option>
            ))}
          </SelectNative>
          <Button size="sm" disabled={pending} onClick={() => hacer("confirmar")}>
            Confirmar baja
          </Button>
        </>
      )}
      {acciones.includes("descartar") && (
        <Button size="sm" variant="outline" disabled={pending} onClick={() => hacer("descartar")}>
          Descartar
        </Button>
      )}
      {acciones.includes("revocar") && (
        <Button size="sm" variant="outline" disabled={pending} onClick={() => hacer("revocar")}>
          Anular baja
        </Button>
      )}
      {r?.error && <span className="text-xs text-destructive">{r.error}</span>}
    </div>
  );
}
