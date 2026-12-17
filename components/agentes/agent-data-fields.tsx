"use client";

import { useEffect, useId, useState, useTransition, type FormEvent } from "react";
import { ArrowDown, ArrowUp, Pencil, Plus, Power, Trash2 } from "lucide-react";

import {
  addAgentDataFieldAction,
  addSuggestedDataFieldsAction,
  orderAgentDataFieldsAction,
  removeAgentDataFieldAction,
  updateAgentDataFieldAction,
  type AgentDataFieldsResult,
} from "@/lib/actions/agent-data-fields";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { claveValida, normalizarClave } from "./claves-de-datos";
import { VARIABLE, bytesMaximos, textoQueNoSirve, tieneOtrasLlaves } from "./textos-del-cierre";
import type {
  AgentDataField,
  DataFieldCatalogEntry,
  DataFieldSuggestion,
} from "@/types";

const CLASE_TEXTAREA =
  "w-full resize-y rounded-lg border border-input bg-background px-3 py-2 text-sm leading-relaxed transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]";
const CLASE_CHECK = "mt-0.5 size-4 shrink-0 rounded border-input accent-[var(--primary)]";

/**
 * Los datos que recopila un agente: cuales, en que orden, si son obligatorios
 * y si estan activos.
 *
 * Se guarda cada cambio al hacerlo, sin boton general: son operaciones
 * sueltas (subir uno, desactivar otro) y el servidor devuelve la lista como
 * quedo. Lo que no se puede -quitar un dato con valores anotados, reusar una
 * clave con otro nombre- lo dice el servidor y aqui se ensena su mensaje.
 *
 * Aparte de las instrucciones del agente a proposito: esto no reescribe su
 * manual. Se le pone delante en cada turno, con como va cada dato.
 */
export function AgentDataFieldsForm({
  businessId,
  agentId,
  fields: iniciales,
  catalog,
  suggestions,
  canEdit,
  canCreate = canEdit,
  canDelete = canEdit,
  maxBytes = null,
  nameBytes = 40,
  onCambiosSinGuardar,
}: {
  businessId: string;
  agentId: string;
  /** Null si no se pudo cargar: entonces no se ensena nada que se pueda tocar. */
  fields: AgentDataField[] | null;
  catalog: DataFieldCatalogEntry[];
  suggestions: DataFieldSuggestion[];
  /** PUT_CAMPOS_AGENTE (permisos v2): editar, activar y ordenar los datos. */
  canEdit: boolean;
  /** POST_CAMPOS_AGENTE: agregar datos. Sin pasarlo, lo mismo que canEdit. */
  canCreate?: boolean;
  /** DELETE_CAMPOS_AGENTE: quitar un dato. Sin pasarlo, lo mismo que canEdit. */
  canDelete?: boolean;
  /** Lo que cabe en un mensaje por los canales del agente (los mismos de sus seguimientos). */
  maxBytes?: number | null;
  /** Lo que cuenta {nombre} en ese calculo. */
  nameBytes?: number;
  /**
   * Avisa si hay un dato a medio editar o a medio agregar. Lo demas se guarda
   * al hacerlo, asi que es lo unico que se perderia al cerrar el modal.
   */
  onCambiosSinGuardar?: (hay: boolean) => void;
}) {
  const [fields, setFields] = useState<AgentDataField[] | null>(iniciales);
  const [error, setError] = useState<string | null>(null);
  const [editando, setEditando] = useState<string | null>(null);
  const [borrador, setBorrador] = useState(false);
  const [pending, startTransition] = useTransition();

  const sinGuardar = editando !== null || borrador;
  useEffect(() => {
    onCambiosSinGuardar?.(sinGuardar);
  }, [sinGuardar, onCambiosSinGuardar]);

  if (!fields) {
    return (
      <section className="space-y-3">
        <Encabezado />
        <Alert variant="error">
          No se pudieron cargar los datos de este agente. Recarga la pagina para verlos.
        </Alert>
      </section>
    );
  }

  function aplicar(paso: () => Promise<AgentDataFieldsResult>, despues?: () => void) {
    setError(null);
    startTransition(async () => {
      const r = await paso();
      if (r.error) {
        setError(r.error);
        return;
      }
      if (r.fields) setFields(r.fields);
      despues?.();
    });
  }

  function mover(indice: number, hacia: -1 | 1) {
    if (!fields) return;
    const ids = fields.map((f) => f.fieldId);
    const otro = indice + hacia;
    if (otro < 0 || otro >= ids.length) return;
    [ids[indice], ids[otro]] = [ids[otro], ids[indice]];
    aplicar(() => orderAgentDataFieldsAction(businessId, agentId, ids));
  }

  const claves = new Set(fields.map((f) => f.key));
  // Lo que sugieren las herramientas y este agente aun no tiene, agrupado por herramienta.
  const porHerramienta = new Map<string, DataFieldSuggestion[]>();
  for (const s of suggestions) {
    if (claves.has(s.key)) continue;
    porHerramienta.set(s.tool, [...(porHerramienta.get(s.tool) ?? []), s]);
  }

  return (
    <section className="space-y-4">
      <Encabezado />

      {error && <Alert variant="error">{error}</Alert>}

      {fields.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          Este agente no tiene datos que recopilar: atiende como siempre. Si agregas alguno, se lo
          pide al cliente en el orden de esta lista y lo anota en la conversacion.
        </p>
      ) : (
        <ol className="space-y-2">
          {fields.map((f, i) =>
            editando === f.fieldId ? (
              <li key={f.fieldId}>
                <EditarDato
                  field={f}
                  pending={pending}
                  maxBytes={maxBytes}
                  nameBytes={nameBytes}
                  onCancel={() => setEditando(null)}
                  onSave={(valores) =>
                    aplicar(
                      () => updateAgentDataFieldAction(businessId, agentId, f.fieldId, valores),
                      () => setEditando(null),
                    )
                  }
                />
              </li>
            ) : (
              <li
                key={f.fieldId}
                className={`rounded-xl border border-border p-3 ${f.enabled ? "" : "opacity-70"}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs text-muted-foreground">{i + 1}.</span>
                      <span className="text-sm font-medium">{f.label}</span>
                      <code className="rounded bg-muted px-1.5 py-0.5 text-[11px]">{f.key}</code>
                      <Badge variant={f.required ? "success" : "neutral"}>
                        {f.required ? "Obligatorio" : "Opcional"}
                      </Badge>
                      {!f.enabled && <Badge variant="warning">Desactivado</Badge>}
                    </div>
                    {f.instructions && (
                      <p className="text-xs leading-relaxed text-muted-foreground">{f.instructions}</p>
                    )}
                    <Avisos field={f} />
                    <MensajesDelDato field={f} />
                  </div>

                  {(canEdit || canDelete) && (
                    <div className="flex flex-wrap items-center gap-1">
                      {canEdit && (
                        <>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={pending || i === 0}
                            aria-label={`Subir ${f.label}`}
                            onClick={() => mover(i, -1)}
                          >
                            <ArrowUp aria-hidden />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={pending || i === fields.length - 1}
                            aria-label={`Bajar ${f.label}`}
                            onClick={() => mover(i, 1)}
                          >
                            <ArrowDown aria-hidden />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={pending}
                            onClick={() => setEditando(f.fieldId)}
                          >
                            <Pencil aria-hidden />
                            Editar
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={pending}
                            onClick={() =>
                              aplicar(() =>
                                updateAgentDataFieldAction(businessId, agentId, f.fieldId, {
                                  label: f.label,
                                  instructions: f.instructions ?? "",
                                  required: f.required,
                                  enabled: !f.enabled,
                                }),
                              )
                            }
                          >
                            <Power aria-hidden />
                            {f.enabled ? "Desactivar" : "Activar"}
                          </Button>
                        </>
                      )}
                      {canDelete && f.conversationsWithValues === 0 && (
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={pending}
                          aria-label={`Quitar ${f.label}`}
                          onClick={() =>
                            aplicar(() => removeAgentDataFieldAction(businessId, agentId, f.fieldId))
                          }
                        >
                          <Trash2 aria-hidden />
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              </li>
            ),
          )}
        </ol>
      )}

      {canCreate &&
        [...porHerramienta.entries()].map(([herramienta, lista]) => (
          <div
            key={herramienta}
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-border p-3"
          >
            <p className="text-xs leading-relaxed text-muted-foreground">
              {herramienta} valida {lista.map((s) => s.label.toLowerCase()).join(", ")}.{" "}
              {lista.length === 1
                ? "Agregalo para que el agente lo pida."
                : "Agregalos para que el agente los pida en ese orden."}
            </p>
            <Button
              variant="outline"
              size="sm"
              loading={pending}
              onClick={() =>
                aplicar(() =>
                  addSuggestedDataFieldsAction(
                    businessId,
                    agentId,
                    lista.map((s) => ({ key: s.key, required: s.required })),
                  ),
                )
              }
            >
              <Plus aria-hidden />
              Agregar {lista.length === 1 ? "ese dato" : `los ${lista.length}`}
            </Button>
          </div>
        ))}

      {canCreate ? (
        <NuevoDato
          catalog={catalog}
          suggestions={suggestions}
          ocupadas={claves}
          pending={pending}
          onBorrador={setBorrador}
          onAdd={(valores, limpiar) =>
            aplicar(() => addAgentDataFieldAction(businessId, agentId, valores), limpiar)
          }
        />
      ) : (
        <p className="text-xs text-muted-foreground">
          Tu paquete no te deja agregar datos a recopilar.
        </p>
      )}
    </section>
  );
}

function Encabezado() {
  return (
    <div className="space-y-1">
      <h3 className="text-sm font-medium">Datos que debe recopilar</h3>
      <p className="text-xs leading-relaxed text-muted-foreground">
        Lo que este agente tiene que averiguar en cada conversacion. Los pide en este orden, de uno
        en uno, y los anota cuando el cliente los da. Un dato rechazado no borra uno que ya era
        valido. Si el cliente deja de contestar, el seguimiento pregunta por el primer dato
        obligatorio que falte, con el mensaje de ese dato. Se guarda cada cambio al hacerlo.
      </p>
    </div>
  );
}

function Avisos({ field: f }: { field: AgentDataField }) {
  const avisos: string[] = [];
  if (f.validatedBy) avisos.push(`Lo valida ${f.validatedBy}: anotarlo no basta para darlo por bueno.`);
  if (f.sharedWith.length > 0) {
    avisos.push(
      `Tambien lo recopila${f.sharedWith.length === 1 ? "" : "n"} ${f.sharedWith.join(", ")}: es el mismo dato.`,
    );
  }
  if (f.conversationsWithValues > 0) {
    avisos.push(
      `Anotado en ${f.conversationsWithValues} ${f.conversationsWithValues === 1 ? "conversacion" : "conversaciones"}: no se puede quitar, solo desactivar.`,
    );
  }
  if (avisos.length === 0) return null;
  return (
    <ul className="space-y-0.5 text-[11px] leading-relaxed text-muted-foreground">
      {avisos.map((a) => (
        <li key={a}>{a}</li>
      ))}
    </ul>
  );
}

/**
 * Que sale en el seguimiento cuando este dato es el primero que falta. Un
 * obligatorio sin mensaje propio no se salta: sale el seguimiento general.
 */
function MensajesDelDato({ field: f }: { field: AgentDataField }) {
  if (!f.followUpMessage && !f.clarificationMessage && !f.required) return null;
  return (
    <ul className="space-y-0.5 text-[11px] leading-relaxed">
      {f.followUpMessage ? (
        <li className="text-muted-foreground">
          <Badge variant="success">Mensaje propio</Badge> Si falta: «{f.followUpMessage}»
        </li>
      ) : (
        f.required && (
          <li className="text-[var(--warning,#b45309)]">
            Sin mensaje propio: si es el primero que falta, sale el seguimiento general.
          </li>
        )
      )}
      {f.clarificationMessage && (
        <li className="text-muted-foreground">Si hay que aclararlo: «{f.clarificationMessage}»</li>
      )}
    </ul>
  );
}

/** Un mensaje del seguimiento de este dato, con las mismas reglas que los del cierre. */
function MensajeDelDato({
  id,
  etiqueta,
  ayuda,
  valor,
  onChange,
  maxBytes,
  nameBytes,
  placeholder,
}: {
  id: string;
  etiqueta: string;
  ayuda: string;
  valor: string;
  onChange: (v: string) => void;
  maxBytes: number | null;
  nameBytes: number;
  placeholder: string;
}) {
  const propio = valor.trim() !== "";
  const bytes = propio ? bytesMaximos(valor, nameBytes) : 0;
  const noCabe = maxBytes != null && bytes > maxBytes;
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="text-xs font-medium">
        {etiqueta}
      </label>
      <textarea
        id={id}
        rows={2}
        maxLength={4096}
        value={valor}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={CLASE_TEXTAREA}
      />
      <p className="text-[11px] leading-relaxed text-muted-foreground">
        {ayuda} Vacio usa el seguimiento general. {VARIABLE} pone el nombre del cliente si se conoce
        con seguridad.
      </p>
      {tieneOtrasLlaves(valor) && (
        <p className="text-[11px] text-destructive">
          La unica variable que se puede usar es {VARIABLE}, escrita exactamente asi.
        </p>
      )}
      {propio && maxBytes != null && (
        <p className={noCabe ? "text-[11px] text-destructive" : "text-[11px] text-muted-foreground"}>
          {bytes} de {maxBytes} bytes{noCabe ? ": no cabe en los canales de este agente, acortalo" : ""}.
        </p>
      )}
    </div>
  );
}

function EditarDato({
  field: f,
  pending,
  maxBytes,
  nameBytes,
  onCancel,
  onSave,
}: {
  field: AgentDataField;
  pending: boolean;
  maxBytes: number | null;
  nameBytes: number;
  onCancel: () => void;
  onSave: (v: {
    label: string;
    instructions: string;
    required: boolean;
    enabled: boolean;
    followUpMessage: string;
    clarificationMessage: string;
  }) => void;
}) {
  const id = useId();
  const [label, setLabel] = useState(f.label);
  const [instructions, setInstructions] = useState(f.instructions ?? "");
  const [required, setRequired] = useState(f.required);
  const [followUpMessage, setFollowUpMessage] = useState(f.followUpMessage ?? "");
  const [clarificationMessage, setClarificationMessage] = useState(f.clarificationMessage ?? "");

  const noSirve = [followUpMessage, clarificationMessage].some((t) => textoQueNoSirve(t, maxBytes, nameBytes));

  function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (noSirve) return;
    onSave({ label, instructions, required, enabled: f.enabled, followUpMessage, clarificationMessage });
  }

  return (
    <form onSubmit={guardar} className="space-y-3 rounded-xl border border-[var(--primary)]/40 p-3">
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        Editando <code className="rounded bg-muted px-1.5 py-0.5 text-[11px]">{f.key}</code>
        <span>(la clave no cambia: es con la que esta guardado lo anotado)</span>
      </div>
      {f.sharedWith.length > 0 && (
        <Alert variant="warning">
          El nombre y las instrucciones cambian tambien para {f.sharedWith.join(", ")}.
        </Alert>
      )}
      <div className="space-y-1.5">
        <label htmlFor={`${id}-nombre`} className="text-xs font-medium">
          Nombre
        </label>
        <Input id={`${id}-nombre`} value={label} maxLength={80} required onChange={(e) => setLabel(e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <label htmlFor={`${id}-instrucciones`} className="text-xs font-medium">
          Instrucciones para reconocerlo
        </label>
        <textarea
          id={`${id}-instrucciones`}
          rows={2}
          maxLength={500}
          value={instructions}
          onChange={(e) => setInstructions(e.target.value)}
          className={CLASE_TEXTAREA}
        />
      </div>
      <label className="flex cursor-pointer items-start gap-2 text-sm">
        <input
          type="checkbox"
          checked={required}
          onChange={(e) => setRequired(e.target.checked)}
          className={CLASE_CHECK}
        />
        Obligatorio
      </label>
      <MensajeDelDato
        id={`${id}-seguimiento`}
        etiqueta="Mensaje de seguimiento si falta este dato"
        ayuda="Sale cuando el cliente deja de contestar y este es el primer dato obligatorio que falta. Es de este agente: otro agente puede preguntar distinto."
        valor={followUpMessage}
        onChange={setFollowUpMessage}
        maxBytes={maxBytes}
        nameBytes={nameBytes}
        placeholder={`Hola ${VARIABLE}, para orientarte mejor, me cuentas tu ${f.label.toLowerCase()}?`}
      />
      <MensajeDelDato
        id={`${id}-aclaracion`}
        etiqueta="Mensaje si ya lo dio y hay que aclararlo (opcional)"
        ayuda={
          f.validatedBy
            ? `Para cuando el cliente ya lo dio y no quedo valido (lo valida ${f.validatedBy}). Asi no se le pregunta como si no hubiera contestado.`
            : "Para cuando el cliente ya lo dio y no quedo valido. Asi no se le pregunta como si no hubiera contestado."
        }
        valor={clarificationMessage}
        onChange={setClarificationMessage}
        maxBytes={maxBytes}
        nameBytes={nameBytes}
        placeholder="Me confirmas ese dato para seguir?"
      />
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" size="sm" loading={pending} disabled={noSirve}>
          Guardar dato
        </Button>
      </div>
    </form>
  );
}

function NuevoDato({
  catalog,
  suggestions,
  ocupadas,
  pending,
  onBorrador,
  onAdd,
}: {
  catalog: DataFieldCatalogEntry[];
  suggestions: DataFieldSuggestion[];
  ocupadas: Set<string>;
  pending: boolean;
  /** Si hay algo escrito en el formulario abierto. */
  onBorrador?: (hay: boolean) => void;
  onAdd: (
    v: { key: string; label: string; instructions: string; required: boolean },
    limpiar: () => void,
  ) => void;
}) {
  const id = useId();
  const [abierto, setAbierto] = useState(false);
  const [key, setKey] = useState("");
  const [label, setLabel] = useState("");
  const [instructions, setInstructions] = useState("");
  const [required, setRequired] = useState(true);

  const clave = normalizarClave(key);
  const existente = catalog.find((c) => c.key === clave);
  const sugerida = suggestions.find((s) => s.key === clave);
  const repetida = ocupadas.has(clave);
  const conTexto = abierto && [key, label, instructions].some((t) => t.trim() !== "");
  useEffect(() => {
    onBorrador?.(conTexto);
  }, [conTexto, onBorrador]);

  function limpiar() {
    setKey("");
    setLabel("");
    setInstructions("");
    setRequired(true);
    setAbierto(false);
  }

  function agregar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    // Con una clave que ya existe se manda vacio: vale la definicion del negocio.
    onAdd(
      existente
        ? { key: clave, label: "", instructions: "", required }
        : { key: clave, label, instructions, required },
      limpiar,
    );
  }

  if (!abierto) {
    return (
      <Button variant="outline" size="sm" onClick={() => setAbierto(true)}>
        <Plus aria-hidden />
        Agregar dato
      </Button>
    );
  }

  return (
    <form onSubmit={agregar} className="space-y-3 rounded-xl border border-border p-3">
      <div className="space-y-1.5">
        <label htmlFor={`${id}-clave`} className="text-xs font-medium">
          Clave
        </label>
        <Input
          id={`${id}-clave`}
          value={key}
          placeholder="edad, numero_de_pedido, fecha_de_la_reserva"
          maxLength={60}
          required
          onChange={(e) => setKey(e.target.value)}
        />
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          {key.trim() === ""
            ? "Corta y estable: no se puede cambiar despues. Si otro agente usa la misma clave, es el mismo dato."
            : !claveValida(clave)
              ? "Usa de 2 a 48 letras, numeros o guiones bajos, empezando por una letra."
              : repetida
                ? "Este agente ya recopila esa clave."
                : `Se guarda como ${clave}.`}
        </p>
      </div>

      {existente ? (
        <Alert variant="info">
          Esa clave ya existe en tu negocio como «{existente.label}». Se usa ese mismo dato, con su
          nombre y sus instrucciones.
        </Alert>
      ) : (
        <>
          {sugerida && (
            <Alert variant="info">
              La valida {sugerida.tool}. Si dejas el nombre vacio se usa «{sugerida.label}».
            </Alert>
          )}
          <div className="space-y-1.5">
            <label htmlFor={`${id}-nombre`} className="text-xs font-medium">
              Nombre
            </label>
            <Input
              id={`${id}-nombre`}
              value={label}
              maxLength={80}
              placeholder={sugerida?.label ?? "Edad del cliente"}
              required={!sugerida}
              onChange={(e) => setLabel(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor={`${id}-instrucciones`} className="text-xs font-medium">
              Instrucciones para reconocerlo
            </label>
            <textarea
              id={`${id}-instrucciones`}
              rows={2}
              maxLength={500}
              value={instructions}
              placeholder={sugerida?.instructions ?? "Que se necesita y como interpretarlo. Por ejemplo: solo el numero, la del cliente y no la de otra persona."}
              onChange={(e) => setInstructions(e.target.value)}
              className={CLASE_TEXTAREA}
            />
          </div>
        </>
      )}

      <label className="flex cursor-pointer items-start gap-2 text-sm">
        <input
          type="checkbox"
          checked={required}
          onChange={(e) => setRequired(e.target.checked)}
          className={CLASE_CHECK}
        />
        Obligatorio
      </label>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={limpiar}>
          Cancelar
        </Button>
        <Button type="submit" size="sm" loading={pending} disabled={!claveValida(clave) || repetida}>
          Agregar
        </Button>
      </div>
    </form>
  );
}
