"use client";

import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, FileText, Send } from "lucide-react";

import { cn } from "@/lib/utils";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { SelectNative } from "@/components/ui/select-native";
import { Skeleton } from "@/components/ui/skeleton";
import {
  confirmarCampanaAction,
  plantillasDeCampanaAction,
  prepararCampanaAction,
  type Resultado,
} from "@/lib/actions/campanas-de-plantillas";
import {
  cuando,
  duracionLegible,
  empiezaEnseguida,
  horarioLegible,
  inicioDelEnvio,
  MOTIVO,
  nuevaLlave,
  problemaDeLasVariables,
  texto,
  variablesIniciales,
  vistaPreviaLocal,
} from "@/lib/campanas";
import { chats, type FiltrosDeSegmento } from "@/lib/segmentacion";
import { FlujoDelEnvio } from "@/components/plantillas/campanas/flujo-del-envio";
import type {
  CampaignPreview,
  CampaignRequest,
  CampaignTemplateOption,
  CampaignVariable,
} from "@/types";
import { BurbujaDePlantilla } from "./burbuja";

/** Lo que el asistente le pide al servidor. Se inyecta para probarlo sin backend. */
export interface AccionesDeCampana {
  plantillas: (businessId: string) => Promise<Resultado<CampaignTemplateOption[]>>;
  preparar: (businessId: string, input: CampaignRequest) => Promise<Resultado<CampaignPreview>>;
  confirmar: (
    businessId: string,
    input: CampaignRequest & { idempotencyKey: string },
  ) => Promise<Resultado<{ id: string; created: boolean }>>;
}

const ACCIONES: AccionesDeCampana = {
  plantillas: plantillasDeCampanaAction,
  preparar: prepararCampanaAction,
  confirmar: confirmarCampanaAction,
};

type Paso = "mensaje" | "revisar" | "listo";

const PASOS: { id: Exclude<Paso, "listo">; nombre: string }[] = [
  { id: "mensaje", nombre: "Mensaje" },
  { id: "revisar", nombre: "Revisar y enviar" },
];

/** Desde cuantos destinatarios se pide marcar una casilla antes de confirmar. */
const CONFIRMACION_REFORZADA = 50;

const POR_PAGINA = 20;

/**
 * Preparar un envio unico de plantilla a los chats elegidos. Dos pasos: la
 * plantilla y sus variables, y revisar lo que el servidor dice que pasara antes
 * de confirmar y enviar.
 *
 * <b>Envio unico.</b> Cada destinatario elegible recibe como mucho un mensaje
 * de la campana y la campana no se repite. Empieza al confirmar, dentro del
 * horario permitido y al ritmo de siempre: aqui no se programa ni el dia ni la
 * hora (el backend tampoco lo acepta hoy; la capacidad quedo guardada, ver
 * ModoDeInicio en CampanasDePlantillas).
 *
 * <b>El servidor decide.</b> Al revisar, vuelve a ejecutar el segmento con los
 * mismos filtros, se queda con los chats elegidos que siguen en el, dice quien
 * recibira y quien no (y por que) y arma el texto con la plantilla tal como
 * esta hoy en Meta. Lo que se ve al revisar es lo que se confirma.
 *
 * Los agregados a mano viajan aparte: no se cruzan con el segmento, pero el
 * servidor les aplica todo lo demas igual que a los otros.
 *
 * Confirmar dos veces es una campana: la llave se genera al revisar y viaja con
 * cada intento.
 */
export function PrepararEnvio({
  businessId,
  filtros,
  ids,
  agregados = [],
  segmento = [],
  onCerrar,
  acciones = ACCIONES,
  ahora,
}: {
  businessId: string;
  /** Los filtros de la busqueda que dio los `ids`; null si solo hay agregados a mano. */
  filtros: FiltrosDeSegmento | null;
  /** Los elegidos de la busqueda, en el orden del resultado. */
  ids: string[];
  /** Los agregados a mano, en el orden en que se agregaron. Ninguno esta tambien en `ids`. */
  agregados?: string[];
  /** Los filtros en frases, para la revision. */
  segmento?: string[];
  onCerrar: () => void;
  acciones?: AccionesDeCampana;
  /** Solo para las pruebas: el instante que se toma como "ahora". */
  ahora?: Date;
}) {
  const [paso, setPaso] = useState<Paso>("mensaje");
  const [plantillas, setPlantillas] = useState<Resultado<CampaignTemplateOption[]> | null>(null);
  const [intento, setIntento] = useState(0);

  const [elegida, setElegida] = useState<CampaignTemplateOption | null>(null);
  const [variables, setVariables] = useState<CampaignVariable[]>([]);

  const [preparacion, setPreparacion] = useState<Resultado<CampaignPreview> | null>(null);
  const [preparando, setPreparando] = useState(false);
  const [llave, setLlave] = useState<string | null>(null);
  const [entendido, setEntendido] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const [errorAlConfirmar, setErrorAlConfirmar] = useState<string | null>(null);
  const [creada, setCreada] = useState<{ id: string; created: boolean } | null>(null);

  useEffect(() => {
    let vigente = true;
    void acciones.plantillas(businessId).then((p) => {
      if (vigente) setPlantillas(p);
    });
    return () => {
      vigente = false;
    };
  }, [acciones, businessId, intento]);

  const problemaDeVariables = elegida ? problemaDeLasVariables(variables) : null;

  const elegidos = ids.length + agregados.length;

  function solicitud(): CampaignRequest {
    return {
      // Sin nada elegido de la busqueda, sus filtros no hacen falta: el
      // servidor no vuelve a buscar.
      segment:
        filtros && ids.length > 0
          ? {
              from: filtros.desde,
              to: filtros.hasta,
              tagIds: filtros.etiquetas,
              match: filtros.coincidencia,
              channelId: filtros.canal,
              withoutInbound: filtros.sinEntrante,
            }
          : null,
      conversationIds: ids,
      addedConversationIds: agregados,
      templateName: elegida?.name ?? "",
      language: elegida?.language ?? "",
      variables,
      // Envio unico: sin inicio programado.
      startAt: null,
    };
  }

  async function revisar() {
    setPaso("revisar");
    setPreparando(true);
    setPreparacion(null);
    setEntendido(false);
    setErrorAlConfirmar(null);
    // Una llave por revision: los reintentos de ESTA confirmacion la repiten.
    setLlave(nuevaLlave());
    const r = await acciones.preparar(businessId, solicitud());
    setPreparacion(r);
    setPreparando(false);
  }

  async function confirmar() {
    if (!llave) return;
    setConfirmando(true);
    setErrorAlConfirmar(null);
    const r = await acciones.confirmar(businessId, { ...solicitud(), idempotencyKey: llave });
    setConfirmando(false);
    if (!r.ok) {
      setErrorAlConfirmar(r.mensaje);
      return;
    }
    setCreada(r.valor);
    setPaso("listo");
  }

  return (
    <Dialog
      title="Preparar envio"
      description={`Envio unico de una plantilla de WhatsApp para ${chats(elegidos)} ${elegidos === 1 ? "elegido" : "elegidos"}. Nada sale hasta que confirmes.`}
      onClose={onCerrar}
      size="xl"
    >
      {paso !== "listo" && <Pasos actual={paso} />}

      {paso === "mensaje" && (
        <PasoMensaje
          plantillas={plantillas}
          onReintentar={() => {
            setPlantillas(null);
            setIntento((n) => n + 1);
          }}
          elegida={elegida}
          onElegir={(t) => {
            setElegida(t);
            setVariables(variablesIniciales(t.variables));
          }}
          variables={variables}
          onVariables={setVariables}
          problema={problemaDeVariables}
          onCancelar={onCerrar}
          onSiguiente={() => void revisar()}
          contactos={elegidos}
        />
      )}

      {paso === "revisar" && (
        <PasoRevisar
          preparando={preparando}
          preparacion={preparacion}
          segmento={segmento}
          ahora={ahora}
          onReintentar={() => void revisar()}
          entendido={entendido}
          onEntendido={setEntendido}
          confirmando={confirmando}
          error={errorAlConfirmar}
          onAtras={() => setPaso("mensaje")}
          onConfirmar={() => void confirmar()}
        />
      )}

      {paso === "listo" && creada && preparacion?.ok && (
        <Confirmada creada={creada} preparacion={preparacion.valor} ahora={ahora} onCerrar={onCerrar} />
      )}
    </Dialog>
  );
}

function Pasos({ actual }: { actual: Exclude<Paso, "listo"> }) {
  const indice = PASOS.findIndex((p) => p.id === actual);
  return (
    <ol className="mb-5 flex flex-wrap gap-x-4 gap-y-1 text-xs" aria-label="Pasos">
      {PASOS.map((p, i) => (
        <li
          key={p.id}
          aria-current={i === indice ? "step" : undefined}
          className={cn(
            "flex items-center gap-1.5",
            i === indice ? "font-medium text-foreground" : "text-muted-foreground",
          )}
        >
          <span
            className={cn(
              "flex size-5 items-center justify-center rounded-full border text-[11px] tabular-nums",
              i <= indice ? "border-foreground" : "border-border",
            )}
          >
            {i + 1}
          </span>
          {p.nombre}
        </li>
      ))}
    </ol>
  );
}

// ================================================================ mensaje

function PasoMensaje({
  plantillas,
  onReintentar,
  elegida,
  onElegir,
  variables,
  onVariables,
  problema,
  onCancelar,
  onSiguiente,
  contactos,
}: {
  contactos: number;
  plantillas: Resultado<CampaignTemplateOption[]> | null;
  onReintentar: () => void;
  elegida: CampaignTemplateOption | null;
  onElegir: (t: CampaignTemplateOption) => void;
  variables: CampaignVariable[];
  onVariables: (v: CampaignVariable[]) => void;
  problema: string | null;
  onCancelar: () => void;
  onSiguiente: () => void;
}) {
  if (!plantillas) {
    return (
      <div className="space-y-2" aria-busy="true">
        <p className="text-sm text-muted-foreground">Cargando las plantillas aprobadas desde Meta...</p>
        <Skeleton className="h-16" />
        <Skeleton className="h-16" />
      </div>
    );
  }
  if (!plantillas.ok) {
    return (
      <Alert variant="error" title="No se pudieron cargar las plantillas">
        <span className="flex flex-wrap items-center gap-x-3">
          {plantillas.mensaje}
          <button type="button" onClick={onReintentar} className="underline underline-offset-2">
            Reintentar
          </button>
        </span>
      </Alert>
    );
  }
  if (plantillas.valor.length === 0) {
    return (
      <div className="rounded-xl border border-border">
        <EmptyState
          icon={FileText}
          title="No hay plantillas para enviar"
          description="Solo se pueden enviar plantillas aprobadas por Meta de marketing o de utilidad. Crea una en Plantillas y espera a que Meta la apruebe."
        />
      </div>
    );
  }

  const clave = (t: CampaignTemplateOption) => `${t.name}|${t.language}`;
  const vista = elegida ? vistaPreviaLocal(elegida.body, variables) : null;

  return (
    <div className="space-y-5">
      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm font-medium">Plantilla</legend>
        <p className="text-xs text-muted-foreground">
          Plantillas aprobadas por Meta, de marketing o de utilidad. Al revisar se comprueba que se puedan enviar tal
          como estan hoy.
        </p>
        <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
          {plantillas.valor.map((t) => {
            const activa = elegida !== null && clave(elegida) === clave(t);
            return (
              <label
                key={clave(t)}
                className={cn(
                  "flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors",
                  activa ? "border-foreground/40 bg-secondary/60" : "border-border hover:bg-accent/50",
                )}
              >
                <input
                  type="radio"
                  name="plantilla"
                  className="mt-1"
                  checked={activa}
                  onChange={() => onElegir(t)}
                />
                <span className="min-w-0 flex-1 space-y-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm">{t.name}</span>
                    <span className="text-xs text-muted-foreground">{t.language}</span>
                    <Badge variant={t.category === "MARKETING" ? "warning" : "neutral"}>
                      {t.category === "MARKETING" ? "Marketing" : "Utilidad"}
                    </Badge>
                  </span>
                  <span className="line-clamp-2 block text-xs text-muted-foreground">{t.body}</span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {elegida && elegida.variables > 0 && (
        <fieldset className="space-y-3">
          <legend className="mb-1 text-sm font-medium">Variables</legend>
          <p className="text-xs text-muted-foreground">
            Cada variable lleva un texto igual para todos o el nombre del contacto. Si un contacto no tiene un nombre
            usable (o es solo un numero), va el texto de respaldo.
          </p>
          {variables.map((v, i) => (
            <div key={v.position} className="grid gap-2 sm:grid-cols-[4rem_12rem_1fr] sm:items-center">
              <span className="font-mono text-sm">{`{{${v.position}}}`}</span>
              <SelectNative
                aria-label={`De donde sale {{${v.position}}}`}
                value={v.source}
                onChange={(e) => {
                  const siguiente = [...variables];
                  siguiente[i] = { ...v, source: e.target.value as CampaignVariable["source"] };
                  onVariables(siguiente);
                }}
              >
                <option value="CONTACT_NAME">Nombre del contacto</option>
                <option value="FIXED">Texto fijo</option>
              </SelectNative>
              <Input
                aria-label={v.source === "FIXED" ? `Texto de {{${v.position}}}` : `Respaldo de {{${v.position}}}`}
                placeholder={v.source === "FIXED" ? "El mismo texto para todos" : "Si no tiene nombre, por ejemplo: cliente"}
                value={v.value}
                maxLength={200}
                onChange={(e) => {
                  const siguiente = [...variables];
                  siguiente[i] = { ...v, value: e.target.value };
                  onVariables(siguiente);
                }}
              />
            </div>
          ))}
        </fieldset>
      )}

      {elegida && <FlujoDelEnvio contactos={contactos} texto={vista} />}

      {elegida && problema && <p className="text-sm text-destructive">{problema}</p>}

      <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" onClick={onCancelar}>
          Cancelar
        </Button>
        <Button type="button" disabled={!elegida || problema !== null} onClick={onSiguiente}>
          Revisar
        </Button>
      </div>
    </div>
  );
}

// ================================================================ revisar

function PasoRevisar({
  preparando,
  preparacion,
  segmento,
  ahora,
  onReintentar,
  entendido,
  onEntendido,
  confirmando,
  error,
  onAtras,
  onConfirmar,
}: {
  preparando: boolean;
  preparacion: Resultado<CampaignPreview> | null;
  segmento: string[];
  ahora?: Date;
  onReintentar: () => void;
  entendido: boolean;
  onEntendido: (v: boolean) => void;
  confirmando: boolean;
  error: string | null;
  onAtras: () => void;
  onConfirmar: () => void;
}) {
  const [quienes, setQuienes] = useState<"reciben" | "no">("reciben");
  const [pagina, setPagina] = useState(1);

  const p = preparacion?.ok ? preparacion.valor : null;
  const lista = useMemo(
    () => (p ? p.recipients.filter((r) => (quienes === "reciben" ? r.reason === null : r.reason !== null)) : []),
    [p, quienes],
  );

  if (preparando || !preparacion) {
    return (
      <div className="space-y-2" aria-busy="true">
        <p className="text-sm text-muted-foreground">
          Revisando los chats, la plantilla en Meta y el horario...
        </p>
        <Skeleton className="h-24" />
        <Skeleton className="h-40" />
      </div>
    );
  }
  if (!preparacion.ok || !p) {
    return (
      <div className="space-y-4">
        <Alert variant="error" title="No se pudo revisar el envio">
          <span className="flex flex-wrap items-center gap-x-3">
            {!preparacion.ok ? preparacion.mensaje : ""}
            <button type="button" onClick={onReintentar} className="underline underline-offset-2">
              Reintentar
            </button>
          </span>
        </Alert>
        <div className="flex justify-end">
          <Button type="button" variant="outline" onClick={onAtras}>
            Atras
          </Button>
        </div>
      </div>
    );
  }

  const zona = p.settings.schedule.timeZone;
  const omitidos = p.recipients.length - p.eligible;
  const paginas = Math.max(1, Math.ceil(lista.length / POR_PAGINA));
  const visibles = lista.slice((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA);
  const reforzada = p.eligible >= CONFIRMACION_REFORZADA;
  const puede = p.ready && p.enabled && (!reforzada || entendido);

  return (
    <div className="space-y-5">
      {p.problems.length > 0 && (
        <Alert variant="error" title="Todavia no se puede confirmar">
          <ul className="list-disc space-y-0.5 pl-4">
            {p.problems.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </Alert>
      )}

      <dl className="grid gap-x-6 gap-y-3 rounded-xl border border-border p-4 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-xs text-muted-foreground">Plantilla</dt>
          <dd>
            <span className="font-mono">{p.template?.name}</span> · {p.template?.language} ·{" "}
            {p.template?.category === "MARKETING" ? "Marketing" : p.template?.category === "UTILITY" ? "Utilidad" : p.template?.category}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Numero de WhatsApp</dt>
          <dd>{p.channel?.number ?? "Sin numero"}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Recibiran</dt>
          <dd>
            <span className="text-lg font-semibold tabular-nums" data-testid="elegibles">
              {p.eligible.toLocaleString("es-CO")}
            </span>{" "}
            de {chats(p.selected)} {p.selected === 1 ? "elegido" : "elegidos"}
            {p.outsideSegment > 0 && (
              <span className="block text-xs text-muted-foreground">
                {chats(p.outsideSegment)} ya no {p.outsideSegment === 1 ? "cumple" : "cumplen"} el filtro y no{" "}
                {p.outsideSegment === 1 ? "entra" : "entran"}.
              </span>
            )}
            {p.added > 0 && (
              <span className="block text-xs text-muted-foreground" data-testid="agregados">
                {chats(p.added)} {p.added === 1 ? "entra por haberlo agregado" : "entran por haberlos agregado"} a mano,
                sin cumplir los filtros; las demas comprobaciones son las mismas.
              </span>
            )}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Cuando sale</dt>
          <dd>
            {inicioDelEnvio(p.startsAt, zona, ahora)}
            {p.endsAt && (
              <span className="block text-xs text-muted-foreground">
                Tardaria {duracionLegible(p.startsAt, p.endsAt)} (hacia el {cuando(p.endsAt, zona)}), a{" "}
                {p.settings.messagesPerMinute} por minuto como mucho.
              </span>
            )}
          </dd>
        </div>
        {segmento.length > 0 && (
          <div className="sm:col-span-2">
            <dt className="text-xs text-muted-foreground">De donde salen los chats</dt>
            <dd>
              <ul className="space-y-0.5" aria-label="Segmento">
                {segmento.map((linea) => (
                  <li key={linea}>{linea}</li>
                ))}
              </ul>
            </dd>
          </div>
        )}
        {omitidos > 0 && (
          <div className="sm:col-span-2">
            <dt className="text-xs text-muted-foreground">No recibiran ({omitidos.toLocaleString("es-CO")})</dt>
            <dd>
              <ul className="space-y-0.5" aria-label="No recibiran, por motivo">
                {Object.entries(p.skippedByReason).map(([motivo, n]) => (
                  <li key={motivo}>
                    {n.toLocaleString("es-CO")}: {texto(MOTIVO, motivo)}
                  </li>
                ))}
              </ul>
            </dd>
          </div>
        )}
      </dl>

      <Alert variant="info" title="Es un envio unico">
        <ul className="list-disc space-y-0.5 pl-4">
          <li>
            Cada destinatario que pueda recibirlo recibe un solo mensaje de esta campana, y la campana no se repite.
          </li>
          <li>
            Los mensajes empiezan a procesarse cuando confirmes, dentro del horario permitido (
            {horarioLegible(p.settings.schedule).join(" · ")}; hora de {zona}) y sin pasar de{" "}
            {p.settings.messagesPerMinute} por minuto.
          </li>
          <li>
            Que Meta acepte un mensaje no garantiza que le llegue a la persona: lo veras en el detalle de la campana.
            Un mensaje que salio no se puede retirar.
          </li>
        </ul>
      </Alert>

      {p.warnings.length > 0 && (
        <Alert variant="warning" title="Antes de confirmar">
          <ul className="list-disc space-y-0.5 pl-4">
            {p.warnings.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </Alert>
      )}

      {p.preview && (
        <div className="space-y-2">
          <p className="text-sm font-medium">Asi le llegara al primero de la lista</p>
          <BurbujaDePlantilla cuerpo={p.preview} plantilla={p.template} />
        </div>
      )}

      <section aria-labelledby="destinatarios-titulo" className="space-y-2">
        <h3 id="destinatarios-titulo" className="text-sm font-medium">
          Destinatarios
        </h3>
        <div className="flex gap-1" role="group" aria-label="Que destinatarios ver">
          {(["reciben", "no"] as const).map((q) => (
            <Button
              key={q}
              type="button"
              size="sm"
              variant={quienes === q ? "secondary" : "ghost"}
              aria-pressed={quienes === q}
              onClick={() => {
                setQuienes(q);
                setPagina(1);
              }}
            >
              {q === "reciben" ? `Recibiran (${p.eligible})` : `No recibiran (${omitidos})`}
            </Button>
          ))}
        </div>
        {visibles.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border p-3 text-sm text-muted-foreground">
            {quienes === "reciben" ? "Nadie de la seleccion puede recibirlo ahora." : "Todos los elegidos pueden recibirlo."}
          </p>
        ) : (
          <ul className="divide-y divide-border rounded-xl border border-border" aria-label="Destinatarios">
            {visibles.map((r) => (
              <li key={r.conversationId} className="flex flex-wrap items-baseline justify-between gap-x-3 px-3 py-2 text-sm">
                <span className="min-w-0">
                  <span className="font-medium">{r.name}</span>
                  {r.phone && r.phone !== r.name && (
                    <span className="ml-2 font-mono text-xs text-muted-foreground">{r.phone}</span>
                  )}
                  {r.added && (
                    <Badge className="ml-2" variant="neutral">
                      Agregado a mano
                    </Badge>
                  )}
                </span>
                {r.reason && <span className="text-xs text-muted-foreground">{texto(MOTIVO, r.reason)}</span>}
              </li>
            ))}
          </ul>
        )}
        {paginas > 1 && (
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>
              Pagina {pagina} de {paginas}
            </span>
            <span className="flex gap-1">
              <Button type="button" size="sm" variant="outline" disabled={pagina <= 1} onClick={() => setPagina(pagina - 1)}>
                Anterior
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={pagina >= paginas}
                onClick={() => setPagina(pagina + 1)}
              >
                Siguiente
              </Button>
            </span>
          </div>
        )}
      </section>

      {reforzada && p.ready && p.enabled && (
        <label className="flex items-start gap-3 rounded-xl border border-border p-3 text-sm">
          <input type="checkbox" className="mt-0.5" checked={entendido} onChange={(e) => onEntendido(e.target.checked)} />
          <span>
            Entiendo que se enviara a {chats(p.eligible)} y que un mensaje que salio no se puede retirar.
          </span>
        </label>
      )}

      {error && (
        <Alert variant="error" title="No se confirmo">
          {error}
        </Alert>
      )}

      <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" onClick={onAtras} disabled={confirmando}>
          Atras
        </Button>
        <Button type="button" disabled={!puede} loading={confirmando} onClick={onConfirmar}>
          <Send aria-hidden />
          {p.eligible === 1
            ? "Confirmar y enviar a 1 chat"
            : `Confirmar y enviar a ${p.eligible.toLocaleString("es-CO")} chats`}
        </Button>
      </div>
    </div>
  );
}

// ============================================================ confirmada

function Confirmada({
  creada,
  preparacion,
  ahora,
  onCerrar,
}: {
  creada: { id: string; created: boolean };
  preparacion: CampaignPreview;
  ahora?: Date;
  onCerrar: () => void;
}) {
  const zona = preparacion.settings.schedule.timeZone;
  const enseguida = empiezaEnseguida(preparacion.startsAt, ahora);
  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3">
        <CheckCircle2 className="mt-0.5 size-5 text-[var(--success)]" aria-hidden />
        <div className="space-y-1">
          <p className="font-medium">{creada.created ? "Envio confirmado" : "Este envio ya estaba confirmado"}</p>
          <p className="text-sm text-muted-foreground">
            {enseguida
              ? "Los mensajes empiezan a salir en unos segundos"
              : preparacion.startsAt
                ? `Como estas fuera del horario permitido, empieza el ${cuando(preparacion.startsAt, zona)}`
                : "Empieza cuando abra el horario permitido"}
            , a {preparacion.settings.messagesPerMinute} por minuto como mucho. Puedes pausarlo o cancelarlo desde su
            pagina.
          </p>
        </div>
      </div>
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" onClick={onCerrar}>
          Cerrar
        </Button>
        <ButtonLink href={`/plantillas?vista=envios&campana=${creada.id}`}>Ver el progreso</ButtonLink>
      </div>
    </div>
  );
}
