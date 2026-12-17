"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ExternalLink, Pause, Play, Send, XCircle } from "lucide-react";

import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { RespuestasDeLaCampana } from "@/components/plantillas/campanas/respuestas-de-la-campana";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { SelectNative } from "@/components/ui/select-native";
import {
  cambiarCampanaAction,
  campanaAction,
  destinatariosDeCampanaAction,
  type Resultado,
} from "@/lib/actions/campanas-de-plantillas";
import {
  cuando,
  ESTADO_DE_DESTINATARIO,
  ESTADO_EN_META,
  etiquetaDeSituacion,
  horarioLegible,
  MOTIVO,
  MOTIVO_DE_PAUSA,
  progreso,
  situacionLegible,
  terminada,
  texto,
} from "@/lib/campanas";
import { chats, diaLegible } from "@/lib/segmentacion";
import type { Campaign, CampaignRecipient, CampaignRecipientStatus, CampaignSituation } from "@/types";
import { BurbujaDePlantilla } from "./burbuja";

/** Cada cuanto se pregunta como va una campana en marcha, con la pestana visible. */
export const SONDEO_MS = 5000;

const POR_PAGINA = 50;

/** Lo que la pantalla le pide al servidor. Se inyecta para probarla sin backend. */
export interface AccionesDeEnvios {
  campana: (businessId: string, id: string) => Promise<Resultado<Campaign>>;
  destinatarios: (
    businessId: string,
    id: string,
    filtro: { status?: CampaignRecipientStatus | null; after?: number | null; limit?: number },
  ) => Promise<Resultado<CampaignRecipient[]>>;
  cambiar: (businessId: string, id: string, accion: "pause" | "resume" | "cancel") => Promise<Resultado<Campaign>>;
}

const ACCIONES: AccionesDeEnvios = {
  campana: campanaAction,
  destinatarios: destinatariosDeCampanaAction,
  cambiar: cambiarCampanaAction,
};

const VARIANTE: Record<CampaignSituation, "neutral" | "success" | "warning" | "danger"> = {
  PROGRAMADA: "neutral",
  ESPERANDO_HORARIO: "neutral",
  ENVIANDO: "success",
  FRENADA_POR_META: "warning",
  ENVIOS_APAGADOS: "warning",
  PAUSADA: "warning",
  TERMINADA: "neutral",
  CANCELADA: "danger",
};

// ================================================================== lista

/** Las campanas del negocio, la mas nueva primero. */
export function ListaDeCampanas({ campanas }: { campanas: Campaign[] }) {
  if (campanas.length === 0) {
    return (
      <div className="rounded-xl border border-border">
        <EmptyState
          icon={Send}
          title="Todavia no hay campanas"
          description="Busca chats en Segmentar chats, elige a quienes escribir y pulsa Preparar envio."
        />
      </div>
    );
  }
  return (
    <ul className="divide-y divide-border rounded-xl border border-border" aria-label="Campanas">
      {campanas.map((c) => {
        const p = progreso(c);
        return (
          <li key={c.id}>
            <Link
              href={`/plantillas?vista=envios&campana=${c.id}`}
              className="flex flex-col gap-2 px-4 py-3 transition-colors hover:bg-accent/40 sm:flex-row sm:items-center sm:justify-between"
            >
              <span className="min-w-0 space-y-1">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="truncate font-mono text-sm">{c.templateName}</span>
                  <Badge variant={VARIANTE[c.situation]}>{etiquetaDeSituacion(c)}</Badge>
                </span>
                <span className="block text-xs text-muted-foreground">
                  Confirmada el {cuando(c.createdAt, c.settings.schedule.timeZone)}
                  {c.createdByName ? ` por ${c.createdByName}` : ""}
                  {c.number ? ` · ${c.number}` : ""}
                </span>
              </span>
              <span className="w-full space-y-1 sm:w-56">
                <BarraDeProgreso porcentaje={p.porcentaje} />
                <span className="block text-xs text-muted-foreground tabular-nums">
                  {p.enviados.toLocaleString("es-CO")} enviados de {p.total.toLocaleString("es-CO")}
                  {p.omitidos > 0 ? ` · ${p.omitidos.toLocaleString("es-CO")} no se enviaron` : ""}
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function BarraDeProgreso({ porcentaje }: { porcentaje: number }) {
  return (
    <span
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={porcentaje}
      aria-label="Avance de la campana"
      className="block h-1.5 w-full overflow-hidden rounded-full bg-secondary"
    >
      <span className="block h-full rounded-full bg-primary/70" style={{ width: `${porcentaje}%` }} />
    </span>
  );
}

// ================================================================ detalle

const FILTROS: { id: CampaignRecipientStatus | ""; nombre: string }[] = [
  { id: "", nombre: "Todos" },
  { id: "PENDING", nombre: "En cola" },
  { id: "ACCEPTED", nombre: "Enviados a Meta" },
  { id: "REJECTED", nombre: "Rechazados por Meta" },
  { id: "AMBIGUOUS", nombre: "Resultado desconocido" },
  { id: "SKIPPED", nombre: "No se enviaron" },
];

/**
 * Una campana: como va, que se envio, a quien no y por que, y las acciones.
 *
 * Mientras no termine, pregunta cada {@link SONDEO_MS} como va, solo con la
 * pestana visible. Pausar o cancelar surten efecto entre un envio y el
 * siguiente; lo que ya salio no se retira.
 */
export function DetalleDeCampana({
  businessId,
  inicial,
  destinatariosIniciales,
  acciones = ACCIONES,
}: {
  businessId: string;
  inicial: Campaign;
  destinatariosIniciales: CampaignRecipient[];
  acciones?: AccionesDeEnvios;
}) {
  const [c, setC] = useState(inicial);
  const [filtro, setFiltro] = useState<CampaignRecipientStatus | "">("");
  const [filas, setFilas] = useState(destinatariosIniciales);
  const [hayMas, setHayMas] = useState(destinatariosIniciales.length === POR_PAGINA);
  const [cargando, setCargando] = useState(false);
  const [errorDeLista, setErrorDeLista] = useState<string | null>(null);
  const [accion, setAccion] = useState<"pause" | "resume" | "cancel" | null>(null);
  const [errorDeAccion, setErrorDeAccion] = useState<string | null>(null);
  const [cancelando, setCancelando] = useState(false);

  const cargar = useCallback(
    async (estado: CampaignRecipientStatus | "", despuesDe: number | null) => {
      setCargando(true);
      setErrorDeLista(null);
      const r = await acciones.destinatarios(businessId, inicial.id, {
        status: estado || null,
        after: despuesDe,
        limit: POR_PAGINA,
      });
      setCargando(false);
      if (!r.ok) {
        setErrorDeLista(r.mensaje);
        return;
      }
      setFilas((antes) => (despuesDe === null ? r.valor : [...antes, ...r.valor]));
      setHayMas(r.valor.length === POR_PAGINA);
    },
    [acciones, businessId, inicial.id],
  );

  // El sondeo: solo mientras no termine y con la pestana a la vista. Refresca
  // la campana y, si se esta mirando la primera pagina, tambien esa pagina.
  const enCurso = !terminada(c);
  const soloPrimeraPagina = filas.length <= POR_PAGINA;
  useEffect(() => {
    if (!enCurso) return;
    const id = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      void acciones.campana(businessId, inicial.id).then((r) => {
        if (r.ok) setC(r.valor);
      });
      if (soloPrimeraPagina) {
        void acciones
          .destinatarios(businessId, inicial.id, { status: filtro || null, after: null, limit: POR_PAGINA })
          .then((r) => {
            if (r.ok) setFilas(r.valor);
          });
      }
    }, SONDEO_MS);
    return () => window.clearInterval(id);
  }, [acciones, businessId, inicial.id, enCurso, filtro, soloPrimeraPagina]);

  async function cambiar(a: "pause" | "resume" | "cancel") {
    setAccion(a);
    setErrorDeAccion(null);
    const r = await acciones.cambiar(businessId, c.id, a);
    setAccion(null);
    setCancelando(false);
    if (!r.ok) {
      setErrorDeAccion(r.mensaje);
      return;
    }
    setC(r.valor);
    void cargar(filtro, null);
  }

  const p = progreso(c);
  const zona = c.settings.schedule.timeZone;

  return (
    <section aria-labelledby="campana-titulo" className="space-y-5">
      <Link
        href="/plantillas?vista=envios"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ChevronLeft className="size-4" aria-hidden />
        Todas las campanas
      </Link>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1">
          <h2 id="campana-titulo" className="flex flex-wrap items-center gap-2 text-base font-semibold">
            <span className="font-mono">{c.templateName}</span>
            <Badge variant={VARIANTE[c.situation]}>{etiquetaDeSituacion(c)}</Badge>
          </h2>
          <p className="text-sm text-muted-foreground" role="status" aria-live="polite">
            {situacionLegible(c)}
          </p>
          {c.status === "PAUSED" && (
            <p className="text-sm">
              {texto(MOTIVO_DE_PAUSA, c.pauseReason)}
              {c.pauseDetail && <span className="block text-xs text-muted-foreground">{c.pauseDetail}</span>}
            </p>
          )}
        </div>
        {!terminada(c) && (
          <div className="flex flex-wrap gap-2">
            {c.status === "PAUSED" ? (
              <Button type="button" variant="outline" loading={accion === "resume"} onClick={() => void cambiar("resume")}>
                <Play aria-hidden />
                Reanudar
              </Button>
            ) : (
              <Button type="button" variant="outline" loading={accion === "pause"} onClick={() => void cambiar("pause")}>
                <Pause aria-hidden />
                Pausar
              </Button>
            )}
            <Button type="button" variant="ghost" onClick={() => setCancelando(true)}>
              <XCircle aria-hidden />
              Cancelar
            </Button>
          </div>
        )}
      </div>

      {errorDeAccion && <Alert variant="error">{errorDeAccion}</Alert>}

      <div className="space-y-2 rounded-xl border border-border p-4">
        <BarraDeProgreso porcentaje={p.porcentaje} />
        <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-4" aria-label="Resultados">
          <Cifra nombre="Destinatarios" valor={p.total} />
          <Cifra nombre="En cola" valor={p.enCola} />
          <Cifra nombre="Enviados a Meta" valor={p.enviados} />
          <Cifra nombre="Entregados" valor={p.entregados} ayuda={`${p.leidos.toLocaleString("es-CO")} leidos`} />
          <Cifra nombre="Meta no pudo entregar" valor={p.fallidos} />
          <Cifra nombre="Rechazados por Meta" valor={p.rechazados} />
          <Cifra nombre="Resultado desconocido" valor={p.inciertos} ayuda="No se reenvian" />
          <Cifra nombre="No se enviaron" valor={p.omitidos} />
        </dl>
        <p className="text-xs text-muted-foreground">
          &quot;Enviado a Meta&quot; es que Meta recibio el mensaje; si le llego al cliente lo dicen Entregados y
          Leidos (Meta solo informa la lectura si el cliente la tiene activada).
        </p>
        {Object.keys(c.counts.skippedByReason).length > 0 && (
          <ul className="space-y-0.5 text-xs text-muted-foreground" aria-label="No se enviaron, por motivo">
            {Object.entries(c.counts.skippedByReason).map(([m, n]) => (
              <li key={m}>
                {n.toLocaleString("es-CO")}: {texto(MOTIVO, m)}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Con las acciones reales: la demo y las pruebas que pasan las suyas no llaman al servidor. */}
      {acciones === ACCIONES && <RespuestasDeLaCampana businessId={businessId} campaignId={c.id} />}

      <details className="rounded-xl border border-border p-4">
        <summary className="cursor-pointer text-sm font-medium">Mensaje, chats elegidos y condiciones de envio</summary>
        <div className="mt-4 grid gap-5 lg:grid-cols-2">
          <div className="space-y-2">
            <BurbujaDePlantilla cuerpo={c.body} />
            <ul className="space-y-0.5 text-xs text-muted-foreground" aria-label="Variables">
              {c.variables.map((v) => (
                <li key={v.position}>
                  {`{{${v.position}}}`}:{" "}
                  {v.source === "CONTACT_NAME" ? `nombre del contacto (si no tiene, "${v.value}")` : `"${v.value}"`}
                </li>
              ))}
            </ul>
          </div>
          <dl className="space-y-2 text-sm">
            <Dato nombre="Numero">{c.number ?? "Sin numero"}</Dato>
            {c.segment && (
              <Dato nombre="Chats elegidos de">
                {c.segment.from || c.segment.tags.length > 0 ? (
                  <>
                    Ultimo mensaje del cliente del {c.segment.from ? diaLegible(c.segment.from) : "?"} al{" "}
                    {c.segment.to ? diaLegible(c.segment.to) : "?"};{" "}
                    {c.segment.tags.length > 1 ? (c.segment.match === "all" ? "con todas las etiquetas " : "con alguna de ") : "con "}
                    {c.segment.tags.map((t) => t.name ?? "Etiqueta borrada").join(", ")}
                    {(c.segment.added ?? 0) > 0 && `; y ${chats(c.segment.added ?? 0)} agregados a mano sin cumplir esos filtros`}
                  </>
                ) : (
                  `Solo chats agregados a mano por nombre o numero (${chats(c.segment.added ?? 0)}), sin filtros`
                )}
              </Dato>
            )}
            <Dato nombre="Horario permitido (al confirmar)">
              {horarioLegible(c.settings.schedule).join(" · ")} ({zona})
            </Dato>
            <Dato nombre="Ritmo y periodicidad">
              Hasta {c.settings.messagesPerMinute} por minuto; no a quien otra campana le escribio en los ultimos{" "}
              {c.settings.contactGapDays} {c.settings.contactGapDays === 1 ? "dia" : "dias"}
            </Dato>
            <Dato nombre="Confirmada">
              {cuando(c.createdAt, zona)}
              {c.createdByName ? ` por ${c.createdByName}` : ""}
            </Dato>
            {c.startedAt && <Dato nombre="Empezo">{cuando(c.startedAt, zona)}</Dato>}
            {c.finishedAt && <Dato nombre={c.status === "CANCELLED" ? "Cancelada" : "Termino"}>{cuando(c.finishedAt, zona)}</Dato>}
          </dl>
        </div>
      </details>

      <section aria-labelledby="destinatarios-titulo" className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h3 id="destinatarios-titulo" className="text-sm font-medium">
            Destinatarios
          </h3>
          <SelectNative
            aria-label="Filtrar destinatarios"
            className="w-56"
            value={filtro}
            onChange={(e) => {
              const v = e.target.value as CampaignRecipientStatus | "";
              setFiltro(v);
              void cargar(v, null);
            }}
          >
            {FILTROS.map((f) => (
              <option key={f.id} value={f.id}>
                {f.nombre}
              </option>
            ))}
          </SelectNative>
        </div>
        {errorDeLista && <Alert variant="error">{errorDeLista}</Alert>}
        {filas.length === 0 && !cargando ? (
          <p className="rounded-xl border border-dashed border-border p-3 text-sm text-muted-foreground">
            Ningun destinatario en este estado.
          </p>
        ) : (
          <ul className="divide-y divide-border rounded-xl border border-border" aria-label="Destinatarios de la campana">
            {filas.map((d) => (
              <FilaDeDestinatario key={d.id} d={d} zona={zona} />
            ))}
          </ul>
        )}
        {hayMas && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            loading={cargando}
            onClick={() => void cargar(filtro, filas[filas.length - 1]?.position ?? null)}
          >
            Cargar mas
          </Button>
        )}
      </section>

      {cancelando && (
        <Dialog
          title="Cancelar la campana"
          description="Lo que no ha salido ya no saldra. Los mensajes que ya se enviaron no se pueden retirar."
          onClose={() => setCancelando(false)}
        >
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={() => setCancelando(false)}>
              Volver
            </Button>
            <Button type="button" variant="destructive" loading={accion === "cancel"} onClick={() => void cambiar("cancel")}>
              Cancelar la campana
            </Button>
          </div>
        </Dialog>
      )}
    </section>
  );
}

function Cifra({ nombre, valor, ayuda }: { nombre: string; valor: number; ayuda?: string }) {
  return (
    <div>
      <dt className="text-[11px] uppercase tracking-[0.06em] text-subtle">{nombre}</dt>
      <dd className="text-lg font-semibold tabular-nums">
        {valor.toLocaleString("es-CO")}
        {ayuda && <span className="block text-xs font-normal text-muted-foreground">{ayuda}</span>}
      </dd>
    </div>
  );
}

function Dato({ nombre, children }: { nombre: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{nombre}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function FilaDeDestinatario({ d, zona }: { d: CampaignRecipient; zona: string }) {
  const meta = d.providerStatus ? texto(ESTADO_EN_META, d.providerStatus) : null;
  return (
    <li className="flex flex-col gap-1 px-3 py-2.5 text-sm sm:flex-row sm:items-start sm:justify-between">
      <span className="min-w-0">
        <span className="font-medium">{d.name}</span>
        {d.phone && d.phone !== d.name && <span className="ml-2 font-mono text-xs text-muted-foreground">{d.phone}</span>}
        <span className="block text-xs text-muted-foreground">
          {texto(ESTADO_DE_DESTINATARIO, d.status)}
          {meta && ` · ${meta}`}
          {d.reason && ` · ${texto(MOTIVO, d.reason)}`}
          {d.errorCode && ` · codigo ${d.errorCode}`}
          {d.status === "PENDING" && d.nextAttemptAt && ` · se reintenta el ${cuando(d.nextAttemptAt, zona)}`}
        </span>
      </span>
      <span className="flex shrink-0 items-center gap-3 text-xs text-muted-foreground">
        {d.sentAt && <time dateTime={d.sentAt}>{cuando(d.sentAt, zona)}</time>}
        <a
          href={`/inbox/${d.conversationId}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 underline underline-offset-2 hover:text-foreground"
        >
          Abrir chat
          <ExternalLink className="size-3" aria-hidden />
          <span className="sr-only">(se abre en otra pestana y lo marca como visto)</span>
        </a>
      </span>
    </li>
  );
}

// =========================================================== encabezado

/** Lo de arriba de la seccion: que es y por donde se empieza. */
export function CabeceraDeEnvios({ habilitado }: { habilitado: boolean }) {
  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1.5">
          <h2 className="text-base font-semibold">Envios segmentados</h2>
          <p className="max-w-3xl text-sm text-muted-foreground">
            Envios unicos de una plantilla de WhatsApp a chats elegidos: cada destinatario recibe un solo mensaje por
            campana y la campana no se repite. Salen al confirmar, dentro del horario permitido, a un ritmo moderado y
            sin volver a escribirle a quien otra campana le escribio hace poco. Para crear uno, busca y elige chats en
            Segmentar chats.
          </p>
        </div>
        <ButtonLink href="/plantillas?vista=segmentacion" variant="outline">
          Elegir chats
        </ButtonLink>
      </div>
      {!habilitado && (
        <Alert variant="warning" title="Las campanas no estan habilitadas para este negocio">
          Puedes revisar las campanas que haya, pero no confirmar nuevas. Lo habilita el equipo de la plataforma.
        </Alert>
      )}
    </div>
  );
}
