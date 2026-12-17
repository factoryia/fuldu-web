"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { ArchiveX, Filter, Pencil, Plus, ScrollText, Sparkles, Trash2 } from "lucide-react";

import {
  createTagAction,
  deleteTagAction,
  saveTagCriteriaAction,
  toggleTagAiAction,
  toggleTagFilterAction,
  toggleTagNoArchiveAction,
  type TagState,
} from "@/lib/actions/tags";
import {
  caracteresQueLeeElAgente,
  LARGO_MAXIMO_DEL_CRITERIO,
  largoDelCriterio,
  laIaLeeElCriterio,
  PRESUPUESTO_DE_CRITERIOS,
} from "@/lib/criterio-de-etiquetas";
import { formatNumero } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { Tag } from "@/types";

const INICIAL: TagState = {};

/** La explicacion del campo, la misma al crear y al editar. */
const AYUDA_DEL_CRITERIO =
  "Describe en que situaciones el agente debe asignar esta etiqueta. Puedes incluir condiciones, ejemplos y situaciones en las que no debe aplicarse.";

const EJEMPLO_DEL_CRITERIO =
  "Asignala cuando el cliente pida instrucciones para pagar o quiera finalizar su pedido. No basta con que pregunte precios.";

/**
 * El campo del criterio con su contador. Sin `maxLength` nativo a proposito:
 * cuenta en unidades de JavaScript (un emoji son dos) y cortaria en silencio un
 * texto pegado; aqui se ve el largo y no se deja guardar si se pasa.
 */
function CampoDeCriterio({
  id,
  name,
  value,
  onChange,
}: {
  id: string;
  name?: string;
  value: string;
  onChange: (v: string) => void;
}) {
  const largo = largoDelCriterio(value);
  const sobra = largo > LARGO_MAXIMO_DEL_CRITERIO;
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="text-sm font-medium leading-none">
        Criterio de clasificacion <span className="font-normal text-muted-foreground">(opcional)</span>
      </label>
      <textarea
        id={id}
        name={name}
        rows={5}
        value={value}
        placeholder={EJEMPLO_DEL_CRITERIO}
        aria-describedby={`${id}-ayuda ${id}-largo`}
        aria-invalid={sobra || undefined}
        onChange={(e) => onChange(e.target.value)}
        className="w-full resize-y rounded-lg border border-input bg-background px-3 py-2 text-sm leading-relaxed transition-colors placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] aria-[invalid=true]:border-destructive"
      />
      <div className="flex items-start justify-between gap-3 text-xs">
        <p id={`${id}-ayuda`} className="text-muted-foreground">
          {AYUDA_DEL_CRITERIO}
        </p>
        <p
          id={`${id}-largo`}
          className={cn("shrink-0 tabular-nums", sobra ? "text-destructive" : "text-muted-foreground")}
        >
          {largo}/{LARGO_MAXIMO_DEL_CRITERIO}
        </p>
      </div>
    </div>
  );
}

/**
 * Colores sugeridos.
 *
 * Se ofrecen unos pocos en vez de un selector libre porque una bandeja con
 * catorce tonos de azul no se lee de un vistazo, que es justo para lo que
 * sirven las etiquetas. Quien quiera otro puede escribirlo.
 */
const COLORES = ["#5B3DF5", "#0F7A4E", "#B4690E", "#B3372B", "#0E7490", "#7C3AED"];

export function CreateTagForm() {
  const [abierto, setAbierto] = useState(false);
  const [color, setColor] = useState(COLORES[0]);
  const [criterio, setCriterio] = useState("");
  const [state, formAction, pending] = useActionState(createTagAction, INICIAL);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.createdAt) {
      formRef.current?.reset();
      setColor(COLORES[0]);
      setCriterio("");
      setAbierto(false);
    }
  }, [state.createdAt]);

  const criterioDeMas = largoDelCriterio(criterio) > LARGO_MAXIMO_DEL_CRITERIO;

  return (
    <>
      <Button onClick={() => setAbierto(true)}>
        <Plus aria-hidden />
        Nueva etiqueta
      </Button>

      {abierto && (
        <Dialog
          title="Nueva etiqueta"
          description="Corto y reconocible. El agente usa este nombre para clasificar solo: 'Reclamo' ensena, 'tag 1' no. Si hace falta mas, escribe abajo cuando debe ponerla."
          onClose={() => setAbierto(false)}
        >
          {state.error && (
            <Alert variant="error" className="mb-4">
              {state.error}
            </Alert>
          )}

          <form ref={formRef} action={formAction} className="space-y-4">
            <Field
              label="Nombre"
              htmlFor="name"
              hint="El agente clasifica con esta palabra. Usa lo que el cliente suele pedir: Reclamo, Pedido, Cita."
            >
              <Input
                id="name"
                name="name"
                maxLength={40}
                placeholder="Reclamo"
                required
                autoFocus
              />
            </Field>

            <Field label="Color" htmlFor="color">
              <div className="flex flex-wrap items-center gap-2">
                <span className="flex gap-1">
                  {COLORES.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      aria-label={`Color ${c}`}
                      aria-pressed={color === c}
                      className="size-7 rounded-full border-2 transition-transform hover:scale-110"
                      style={{
                        backgroundColor: c,
                        borderColor: color === c ? "var(--foreground)" : "transparent",
                      }}
                    />
                  ))}
                </span>
                <Input
                  id="color"
                  name="color"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  className="w-28 font-mono text-xs"
                />
              </div>
            </Field>

            <label className="flex cursor-pointer items-start gap-2 text-sm">
              <input
                type="checkbox"
                name="aiEnabled"
                defaultChecked
                className="mt-0.5 size-4 shrink-0 accent-primary"
              />
              <span>
                <span className="flex items-center gap-1 font-medium">
                  <Sparkles className="size-3" aria-hidden />
                  La pone el agente
                </span>
                <span className="block text-xs text-muted-foreground">
                  Clasificacion con IA: el agente la pone solo cuando encaje. Si la apagas, solo la
                  pone el equipo; el criterio queda guardado para cuando la actives.
                </span>
              </span>
            </label>

            <CampoDeCriterio
              id="aiCriteria"
              name="aiCriteria"
              value={criterio}
              onChange={setCriterio}
            />

            <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" onClick={() => setAbierto(false)}>
                Cancelar
              </Button>
              <Button type="submit" loading={pending} disabled={criterioDeMas}>
                Crear
              </Button>
            </div>
          </form>
        </Dialog>
      )}
    </>
  );
}

/**
 * Catalogo de etiquetas: cuales existen, cuales pone el agente y cuales filtran.
 *
 * Ponerlas en un chat concreto es otra pantalla. Aqui se decide el
 * vocabulario del equipo, quien puede usarlo y que parte de el sale en la
 * bandeja.
 *
 * Las casillas viven junto al nombre y no en una pantalla de ajustes aparte
 * porque son propiedades de la etiqueta: se deciden mirandola, al lado de las
 * otras, no en una lista de nombres sin contexto.
 *
 * "Filtro en la bandeja" es lo que sustituyo a los filtros fijos "Sin leer",
 * "Sin asignar" y "Asignadas": la bandeja tiene "Todos" y las etiquetas que se
 * marquen aqui. Nace apagada -encender todas cambiaria la barra de filtros de
 * quien no pidio nada- y apagarla no borra ni desetiqueta nada.
 *
 * "No archivar" saca a los chats que la llevan del archivado automatico: ni
 * el cierre por inactividad ni el agente los mandan a Archivados. Es para
 * etiquetas como "Seguimiento" o "Lead caliente", chats que terminan por hoy
 * pero que el dueno retoma. Tambien nace apagada, por lo mismo que el filtro.
 */
export function TagManager({ tags, canManage }: { tags: Tag[]; canManage: boolean }) {
  const [pendiente, startTransition] = useTransition();
  // El id y no la etiqueta: tras guardar, el catalogo llega de nuevo del
  // servidor y el dialogo ya no se usa con una copia vieja.
  const [editando, setEditando] = useState<string | null>(null);

  if (tags.length === 0) return null;

  const enEdicion = editando ? tags.find((t) => t.id === editando) : undefined;
  const usados = caracteresQueLeeElAgente(tags);

  return (
    <div className="space-y-2">
      <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border">
        {tags.map((t) => {
          // Ausente = el servidor no lo manda todavia. Se asume que si, que es
          // como se comportaba el agente antes de que esto se pudiera elegir.
          const usaIa = t.aiEnabled !== false;
          // Y aqui al contrario: ausente es NO. Un servidor que no conoce el
          // dato es uno en el que la bandeja solo tenia "Todos".
          const esFiltro = t.inboxFilter === true;
          // Ausente tambien es NO: sin el dato, todo se archivaba como siempre.
          const noArchivar = t.noArchive === true;
          const criterio = t.aiCriteria?.trim() ? t.aiCriteria : null;

          return (
            <li key={t.id} className="flex items-center justify-between gap-4 px-4 py-3">
              <div className="min-w-0 flex-1">
                <span className="flex min-w-0 items-center gap-2">
                  <span
                    className="size-3 shrink-0 rounded-full"
                    style={{ backgroundColor: t.color }}
                    aria-hidden
                  />
                  <span className="truncate text-sm">{t.name}</span>
                  {criterio && (
                    <Badge className="shrink-0" title="Tiene criterio de clasificacion para la IA">
                      <ScrollText className="size-3" aria-hidden />
                      Criterio
                    </Badge>
                  )}
                  {!canManage && usaIa && (
                    <Badge className="shrink-0">
                      <Sparkles className="size-3" aria-hidden />
                      IA
                    </Badge>
                  )}
                  {!canManage && esFiltro && (
                    <Badge className="shrink-0">
                      <Filter className="size-3" aria-hidden />
                      Filtro
                    </Badge>
                  )}
                  {!canManage && noArchivar && (
                    <Badge className="shrink-0">
                      <ArchiveX className="size-3" aria-hidden />
                      No archivar
                    </Badge>
                  )}
                </span>
                {criterio && (
                  // Dos lineas y el resto en el title: un criterio largo no
                  // puede empujar las casillas fuera de la fila.
                  <p
                    className="mt-1 line-clamp-2 whitespace-pre-line break-words pl-5 text-xs text-muted-foreground"
                    title={criterio}
                  >
                    {criterio}
                  </p>
                )}
              </div>

              {canManage && (
                <span className="flex shrink-0 items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={pendiente}
                    aria-label={`Criterio de ${t.name}`}
                    title="Cuando debe ponerla la IA"
                    onClick={() => setEditando(t.id)}
                    className="text-xs text-muted-foreground"
                  >
                    <Pencil aria-hidden />
                    Criterio
                  </Button>

                  <label className="flex cursor-pointer items-center gap-2 pr-1 text-xs text-muted-foreground">
                    <input
                      type="checkbox"
                      checked={usaIa}
                      disabled={pendiente}
                      onChange={(e) => {
                        const activar = e.target.checked;
                        startTransition(() => {
                          void toggleTagAiAction(t.id, activar);
                        });
                      }}
                      className="size-4 shrink-0 accent-primary"
                    />
                    <span className="flex items-center gap-1">
                      <Sparkles className="size-3" aria-hidden />
                      La pone el agente
                    </span>
                  </label>

                  <label className="flex cursor-pointer items-center gap-2 pr-1 text-xs text-muted-foreground">
                    <input
                      type="checkbox"
                      checked={esFiltro}
                      disabled={pendiente}
                      onChange={(e) => {
                        const activar = e.target.checked;
                        startTransition(() => {
                          void toggleTagFilterAction(t.id, activar);
                        });
                      }}
                      className="size-4 shrink-0 accent-primary"
                    />
                    <span className="flex items-center gap-1">
                      <Filter className="size-3" aria-hidden />
                      Filtro en la bandeja
                    </span>
                  </label>

                  <label
                    title="Ni el cierre automatico ni el agente archivan los chats con esta etiqueta"
                    className="flex cursor-pointer items-center gap-2 pr-1 text-xs text-muted-foreground"
                  >
                    <input
                      type="checkbox"
                      checked={noArchivar}
                      disabled={pendiente}
                      onChange={(e) => {
                        const activar = e.target.checked;
                        startTransition(() => {
                          void toggleTagNoArchiveAction(t.id, activar);
                        });
                      }}
                      className="size-4 shrink-0 accent-primary"
                    />
                    <span className="flex items-center gap-1">
                      <ArchiveX className="size-3" aria-hidden />
                      No archivar
                    </span>
                  </label>

                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={pendiente}
                    aria-label={`Borrar ${t.name}`}
                    onClick={() =>
                      startTransition(() => {
                        void deleteTagAction(t.id);
                      })
                    }
                  >
                    <Trash2 aria-hidden />
                  </Button>
                </span>
              )}
            </li>
          );
        })}
      </ul>

      {canManage && usados > PRESUPUESTO_DE_CRITERIOS && (
        <Alert variant="warning">
          Los criterios de las etiquetas que pone el agente suman {formatNumero(usados)} caracteres.
          En cada conversacion el agente lee hasta {formatNumero(PRESUPUESTO_DE_CRITERIOS)}, en
          orden alfabetico; las que no quepan las elige solo por su nombre. Acorta los criterios
          mas largos.
        </Alert>
      )}

      {canManage && (
        <p className="text-xs text-muted-foreground">
          Las marcadas como del agente son las unicas que puede poner solo; las demas las pones
          tu desde cada chat. El criterio le dice al agente cuando ponerla: lo lee mientras
          conversa y cuando revisa despues los chats con intencion comercial; sin criterio, la
          elige por su nombre. Las marcadas como filtro salen en la bandeja al lado de
          &quot;Todos&quot;, para ver de un toque solo esas conversaciones. Los chats con una
          etiqueta marcada como &quot;No archivar&quot; se quedan en la bandeja aunque el
          agente los de por terminados o el cliente deje de contestar; si los archivas tu,
          se les quita la etiqueta.
        </p>
      )}

      {canManage && enEdicion && (
        <CriterioDialog key={enEdicion.id} tag={enEdicion} onClose={() => setEditando(null)} />
      )}
    </div>
  );
}

/**
 * Escribe, cambia o quita el criterio de una etiqueta.
 *
 * Solo el criterio: el nombre y el color no se cambian aqui porque hay
 * procesos que buscan etiquetas por su nombre ("Seguimiento", "Necesita
 * persona", las listas de difusion), y renombrar una los romperia en silencio.
 */
function CriterioDialog({ tag, onClose }: { tag: Tag; onClose: () => void }) {
  const [texto, setTexto] = useState(tag.aiCriteria ?? "");
  const [error, setError] = useState<string | null>(null);
  const [guardando, startGuardar] = useTransition();
  const sobra = largoDelCriterio(texto) > LARGO_MAXIMO_DEL_CRITERIO;
  const teniaCriterio = Boolean(tag.aiCriteria?.trim());

  function guardar(valor: string) {
    setError(null);
    startGuardar(async () => {
      const r = await saveTagCriteriaAction(tag.id, valor);
      if (r.ok) onClose();
      else setError(r.message);
    });
  }

  const delTraspaso = tag.name.trim().toLowerCase() === "necesita persona";

  return (
    <Dialog
      title={`Criterio de "${tag.name}"`}
      description="Cuando debe ponerla la IA. Complementa las reglas de la plataforma: no las reemplaza ni cambia lo que hace la etiqueta (filtros, No archivar, automatizaciones)."
      onClose={onClose}
      size="lg"
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            {teniaCriterio && (
              <Button
                type="button"
                variant="ghost"
                disabled={guardando}
                onClick={() => guardar("")}
              >
                Quitar criterio
              </Button>
            )}
          </div>
          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <Button type="button" variant="outline" onClick={onClose} disabled={guardando}>
              Cancelar
            </Button>
            <Button type="button" loading={guardando} disabled={sobra} onClick={() => guardar(texto)}>
              Guardar
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        {error && <Alert variant="error">{error}</Alert>}
        {delTraspaso ? (
          <Alert variant="info">
            Esta etiqueta la pone el traspaso a una persona; el agente no la elige, asi que no lee
            su criterio.
          </Alert>
        ) : (
          !laIaLeeElCriterio(tag) && (
            <Alert variant="info">
              El agente no tiene prestada esta etiqueta: el criterio queda guardado y lo usara
              cuando marques &quot;La pone el agente&quot;.
            </Alert>
          )
        )}
        <CampoDeCriterio id={`criterio-${tag.id}`} value={texto} onChange={setTexto} />
      </div>
    </Dialog>
  );
}
