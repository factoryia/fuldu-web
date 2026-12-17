import { AlertTriangle, Bot, CheckCircle2, Radar, SendHorizontal } from "lucide-react";

import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from "@/components/ui/table";
import { UrlPagination } from "@/components/ui/url-pagination";
import {
  GRUPOS,
  avisoDeCaptura,
  fechaYHora,
  formatMicroUsd,
  milisegundos,
  nombreDeGrupo,
  nombreDeMotivo,
  nombreDeProveedor,
  porcentaje,
} from "@/lib/analitica";
import { formatNumero } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { AgentExecutionRow, AgentsAnalytics, AgentsSummary, AnalyticsPage } from "@/types";

import { Aviso, Bloque, ErrorDeCarga } from "./bloques";
import { duracion } from "./duracion";
import { MetricCard } from "./metric-card";
import { urlDeAnalitica, type Periodo } from "./period-nav";
import { SerieDiaria } from "./serie-diaria";

/** Un tiempo en segundos, o "—" sin casos. Bajo un segundo no se redondea a cero. */
function tiempo(s: number | null) {
  if (s == null) return "—";
  if (s < 1) return "menos de 1 s";
  return duracion(s);
}

function comparacion(actual: number, anterior: AgentsSummary | null) {
  if (anterior == null) return "sin periodo anterior medido";
  if (anterior.executions === 0) return actual === 0 ? "igual que antes" : "antes: ninguna";
  const cambio = (actual - anterior.executions) / anterior.executions;
  const signo = cambio > 0 ? "+" : "";
  return `${signo}${porcentaje(cambio)} contra el periodo anterior (${formatNumero(anterior.executions)})`;
}

function Desenlaces({ datos, enlace }: { datos: AgentsAnalytics; enlace: (grupo: string) => string }) {
  const total = datos.summary.executions;
  const porGrupo = GRUPOS.map((g) => ({
    ...g,
    filas: datos.outcomes.filter((o) => o.group === g.grupo),
  }))
    .map((g) => ({ ...g, total: g.filas.reduce((s, f) => s + f.executions, 0) }))
    .filter((g) => g.total > 0);

  if (porGrupo.length === 0) {
    return <p className="py-6 text-center text-sm text-muted-foreground">No hubo atenciones en este periodo.</p>;
  }
  return (
    <ul className="divide-y divide-border">
      {porGrupo.map((g) => (
        <li key={g.grupo} className="py-3">
          <div className="flex items-baseline justify-between gap-3">
            <div className="min-w-0">
              <a href={enlace(g.grupo)} className="text-sm font-medium underline-offset-2 hover:underline">
                {g.nombre}
              </a>
              <p className="text-xs text-muted-foreground">{g.detalle}</p>
            </div>
            <span className="shrink-0 text-sm tabular-nums">
              {formatNumero(g.total)}
              <span className="ml-1.5 text-xs text-muted-foreground">{porcentaje(g.total / total)}</span>
            </span>
          </div>
          {g.filas.length > 1 || g.filas[0]?.reason ? (
            <ul className="mt-2 space-y-1 pl-3">
              {g.filas.map((f) => (
                <li key={f.reason ?? "sin"} className="flex justify-between gap-3 text-xs text-muted-foreground">
                  <span className="truncate">{nombreDeMotivo(f.reason)}</span>
                  <span className="shrink-0 tabular-nums">{formatNumero(f.executions)}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

function Tiempos({ t }: { t: AgentsAnalytics["times"] }) {
  if (t.replied === 0) {
    return <p className="py-6 text-center text-sm text-muted-foreground">Sin atenciones contestadas en este periodo.</p>;
  }
  const filas = [
    {
      nombre: "Espera antes de empezar",
      detalle: "Del mensaje del cliente al inicio de la atencion (fila del chat y rafagas).",
      p50: t.waitP50,
      p90: t.waitP90,
    },
    {
      nombre: "Hasta el primer mensaje del agente",
      detalle: `Del mensaje del cliente al primer envio del agente en el chat. Sobre ${formatNumero(t.withFirstSend)} de ${formatNumero(t.replied)} contestadas: las demas no tienen ese mensaje en el chat.`,
      p50: t.firstSendP50,
      p90: t.firstSendP90,
    },
    {
      nombre: "Duracion de la atencion",
      detalle: "Del inicio al cierre de la atencion; incluye lo que se anota despues de enviar.",
      p50: t.durationP50,
      p90: t.durationP90,
    },
  ];
  return (
    <dl className="divide-y divide-border">
      {filas.map((f) => (
        <div key={f.nombre} className="flex flex-wrap items-baseline justify-between gap-3 py-3">
          <div className="min-w-0 flex-1">
            <dt className="text-sm">{f.nombre}</dt>
            <p className="text-xs text-muted-foreground">{f.detalle}</p>
          </div>
          <dd className="shrink-0 text-right text-sm tabular-nums">
            {tiempo(f.p50)} <span className="text-xs text-muted-foreground">mediana</span>
            <br />
            {tiempo(f.p90)} <span className="text-xs text-muted-foreground">9 de cada 10</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Costos({ datos }: { datos: AgentsAnalytics }) {
  const c = datos.costs;
  if (!datos.costsAllowed || c == null) {
    return (
      <p className="text-sm text-muted-foreground">
        Los costos de IA los ve quien tiene permiso de Facturacion.
      </p>
    );
  }
  const aviso = avisoDeCaptura(datos.attributionSince, datos.period.from, "costo por atencion");
  return (
    <div className="space-y-3">
      {aviso && <Aviso>{aviso} Lo de antes queda como sin atribuir.</Aviso>}
      <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Costo total de IA", value: formatMicroUsd(c.totalMicroUsd) },
          {
            label: "Atado a atenciones",
            value: formatMicroUsd(c.attributedMicroUsd),
            hint: `${formatNumero(c.executionsWithUsage)} atenciones con consumo`,
          },
          {
            label: "Promedio por atencion",
            value: formatMicroUsd(c.perExecutionMicroUsd),
            hint: "sobre las que usaron IA",
          },
          {
            label: "Sin atribuir",
            value: c.unattributedMicroUsd == null ? "—" : formatMicroUsd(c.unattributedMicroUsd),
            hint:
              c.unattributedMicroUsd == null
                ? "no aplica con filtro de agente o canal"
                : "enrutador, transcripcion, asistente del equipo",
          },
        ].map((k) => (
          <div key={k.label} className="rounded-lg bg-muted/50 px-3 py-2.5">
            <dt className="text-xs text-muted-foreground">{k.label}</dt>
            <dd className="mt-1 text-lg font-semibold tabular-nums">{k.value}</dd>
            {k.hint && <p className="text-xs text-muted-foreground">{k.hint}</p>}
          </div>
        ))}
      </dl>
      <p className="text-xs text-muted-foreground">
        {formatMicroUsd(c.ownKeyMicroUsd)} los pago el negocio con su propia llave. Llamadas para responder:{" "}
        {formatNumero(c.replyCalls)}; reintentos de las guardas: {formatNumero(c.retryCalls)}. Cada llamada se cuenta
        una vez, por cuando ocurrio.
      </p>
    </div>
  );
}

function Detalle({
  pagina,
  base,
  grupo,
  enlace,
}: {
  pagina: AnalyticsPage<AgentExecutionRow> | null;
  base: string;
  grupo: string | null;
  enlace: (grupo: string | null) => string;
}) {
  return (
    <Bloque
      id="detalle"
      titulo="Detalle de atenciones"
      descripcion="Cada mensaje de un cliente que paso por el agente, del mas reciente al mas antiguo. Sin el texto: se abre el chat."
    >
      <div className="mb-3 flex flex-wrap gap-1.5" aria-label="Filtrar por desenlace">
        {[{ grupo: null as string | null, nombre: "Todas" }, ...GRUPOS.map((g) => ({ grupo: g.grupo, nombre: g.nombre }))].map(
          (g) => (
            <a
              key={g.grupo ?? "todas"}
              href={enlace(g.grupo)}
              aria-current={g.grupo === grupo ? "page" : undefined}
              className={cn(
                "rounded-full border px-2.5 py-1 text-xs",
                g.grupo === grupo
                  ? "border-foreground bg-foreground text-background"
                  : "border-border text-muted-foreground hover:text-foreground",
              )}
            >
              {g.nombre}
            </a>
          ),
        )}
      </div>
      {pagina == null ? (
        <ErrorDeCarga que="el detalle" />
      ) : pagina.total === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">No hay atenciones con este filtro en el periodo.</p>
      ) : (
        <>
          <Table>
            <TableHead>
              <tr>
                <TableHeaderCell>Cuando</TableHeaderCell>
                <TableHeaderCell>Agente</TableHeaderCell>
                <TableHeaderCell>Canal</TableHeaderCell>
                <TableHeaderCell>Desenlace</TableHeaderCell>
                <TableHeaderCell className="text-right">Enviados</TableHeaderCell>
                <TableHeaderCell />
              </tr>
            </TableHead>
            <TableBody>
              {pagina.items.map((a) => (
                <TableRow key={a.id}>
                  <TableCell className="whitespace-nowrap tabular-nums">{fechaYHora(a.startedAt)}</TableCell>
                  <TableCell>{a.agentName ?? <span className="text-muted-foreground">Sin agente</span>}</TableCell>
                  <TableCell>{nombreDeProveedor(a.provider)}</TableCell>
                  <TableCell>
                    <span>{nombreDeGrupo(a.group)}</span>
                    {a.reason && <span className="block text-xs text-muted-foreground">{nombreDeMotivo(a.reason)}</span>}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {a.sent}
                    {a.failed > 0 && <span className="ml-1 text-xs text-destructive">({a.failed} fallidos)</span>}
                  </TableCell>
                  <TableCell className="text-right">
                    <a href={`/inbox/${a.conversationId}`} className="text-xs underline-offset-2 hover:underline">
                      Abrir chat
                    </a>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <div className="mt-3">
            <UrlPagination page={pagina.page} size={pagina.size} total={pagina.total} basePath={base} />
          </div>
        </>
      )}
    </Bloque>
  );
}

/**
 * Como atienden los agentes de IA: cuantas atenciones, como terminaron y por
 * que, cuanto tardan, que herramientas usan y, con permiso, cuanto cuestan.
 *
 * Todo sale contado del servidor. Lo que no se puede medir no se pinta en
 * cero: va con "—" o con su aviso.
 */
export function AgentesIa({
  datos,
  detalle,
  dias,
  filtros,
  grupo,
}: {
  datos: AgentsAnalytics;
  /** null = no se pudo cargar. */
  detalle: AnalyticsPage<AgentExecutionRow> | null;
  dias: Periodo;
  filtros: { agente: string | null; canal: string | null };
  grupo: string | null;
}) {
  const base = "/analitica/agentes";
  const enlace = (g: string | null) => `${urlDeAnalitica(base, dias, { ...filtros, grupo: g })}#detalle`;
  const s = datos.summary;
  const aviso = avisoDeCaptura(datos.dataSince, datos.period.from, "atenciones");
  const envios = s.sent + s.failed;

  return (
    <div className="space-y-3">
      {aviso && <Aviso>{aviso}</Aviso>}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard icon={Bot} label="Atenciones" value={formatNumero(s.executions)} hint={comparacion(s.executions, datos.previous)} />
        <MetricCard
          icon={CheckCircle2}
          label="Tasa de respuesta"
          value={porcentaje(s.replyRate)}
          hint={
            s.expected === 0
              ? "ninguna le tocaba al agente"
              : `${formatNumero(s.replied)} contestadas de ${formatNumero(s.expected)} que le tocaban`
          }
        />
        <MetricCard
          icon={SendHorizontal}
          label="Envios fallidos"
          value={porcentaje(s.failedSendRate)}
          hint={envios === 0 ? "sin envios" : `${formatNumero(s.failed)} de ${formatNumero(envios)} envios`}
        />
        <MetricCard
          icon={Radar}
          label="Mensajes con registro"
          value={
            datos.coverage == null || datos.coverage.inbound === 0
              ? "—"
              : porcentaje(datos.coverage.withExecution / datos.coverage.inbound)
          }
          hint={
            datos.coverage == null
              ? "sin datos en el periodo"
              : `${formatNumero(datos.coverage.withExecution)} de ${formatNumero(datos.coverage.inbound)} mensajes de clientes`
          }
        />
      </div>
      <p className="text-xs text-muted-foreground">
        La tasa cuenta solo las atenciones que le tocaban al agente: no las que se unieron a un mensaje siguiente, ni las
        de chats con el agente apagado o asignados a una persona. Los hilos del equipo con su asistente no cuentan.
      </p>

      <SerieDiaria
        titulo="Atenciones por dia"
        puntos={datos.daily.map((d) => ({ day: d.day, value: d.executions }))}
        vacio="No hubo atenciones en este periodo."
      />

      <div className="grid gap-3 lg:grid-cols-2">
        <Bloque titulo="Como terminaron" descripcion="Por grupo y por el motivo que anoto cada atencion.">
          <Desenlaces datos={datos} enlace={enlace} />
        </Bloque>
        <Bloque titulo="Tiempos" descripcion="Solo de las atenciones que contesto el agente.">
          <Tiempos t={datos.times} />
        </Bloque>
      </div>

      <Bloque titulo="Por agente">
        {datos.byAgent.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">Sin atenciones en este periodo.</p>
        ) : (
          <Table>
            <TableHead>
              <tr>
                <TableHeaderCell>Agente</TableHeaderCell>
                <TableHeaderCell className="text-right">Atenciones</TableHeaderCell>
                <TableHeaderCell className="text-right">Contestadas</TableHeaderCell>
                <TableHeaderCell className="text-right">Tasa</TableHeaderCell>
                {datos.costsAllowed && <TableHeaderCell className="text-right">Costo de IA</TableHeaderCell>}
              </tr>
            </TableHead>
            <TableBody>
              {datos.byAgent.map((g) => (
                <TableRow key={g.agentId ?? "sin"}>
                  <TableCell>{g.name ?? <span className="text-muted-foreground">Sin agente elegido</span>}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatNumero(g.executions)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatNumero(g.replied)}</TableCell>
                  <TableCell className="text-right tabular-nums">{porcentaje(g.replyRate)}</TableCell>
                  {datos.costsAllowed && (
                    <TableCell className="text-right tabular-nums">{formatMicroUsd(g.costMicroUsd)}</TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Bloque>

      <Bloque titulo="Herramientas" descripcion="Cada vez que un agente uso una herramienta en el periodo.">
        {datos.tools.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">Los agentes no usaron herramientas en este periodo.</p>
        ) : (
          <Table>
            <TableHead>
              <tr>
                <TableHeaderCell>Herramienta</TableHeaderCell>
                <TableHeaderCell className="text-right">Usos</TableHeaderCell>
                <TableHeaderCell className="text-right">Exito</TableHeaderCell>
                <TableHeaderCell className="text-right">Mediana</TableHeaderCell>
                <TableHeaderCell className="text-right">9 de 10</TableHeaderCell>
                <TableHeaderCell>Fallas</TableHeaderCell>
              </tr>
            </TableHead>
            <TableBody>
              {datos.tools.map((h) => (
                <TableRow key={h.name}>
                  <TableCell className="font-mono text-xs">{h.name}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatNumero(h.calls)}</TableCell>
                  <TableCell className="text-right tabular-nums">{porcentaje(h.successRate)}</TableCell>
                  <TableCell className="text-right tabular-nums">{milisegundos(h.durationP50Ms)}</TableCell>
                  <TableCell className="text-right tabular-nums">{milisegundos(h.durationP90Ms)}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {Object.entries(h.failures).length === 0
                      ? "—"
                      : Object.entries(h.failures)
                          .map(([f, n]) => `${f} (${n})`)
                          .join(", ")}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Bloque>

      <Bloque titulo="Costo de IA" descripcion="En dolares, por cuando ocurrio cada llamada al modelo.">
        <Costos datos={datos} />
      </Bloque>

      {s.failed > 0 && (
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <AlertTriangle className="size-3.5" aria-hidden />
          Un envio fallido puede ser una tarjeta del catalogo que el canal rechazo mientras el resto si salio.
        </p>
      )}

      <Detalle pagina={detalle} base={base} grupo={grupo} enlace={enlace} />
    </div>
  );
}
