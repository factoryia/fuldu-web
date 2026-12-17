import { ArrowRightLeft, CheckCheck, Clock, MessagesSquare } from "lucide-react";

import {
  avisoDeCaptura,
  nombreDeOrigen,
  nombreDeOrigenDeTransicion,
  nombreDeTransicion,
  porcentaje,
} from "@/lib/analitica";
import { formatNumero } from "@/lib/format";
import type { AttentionAnalytics } from "@/types";

import { Aviso, Bloque, Vacio } from "./bloques";
import { duracion } from "./duracion";
import { MetricCard } from "./metric-card";

function tiempo(s: number | null) {
  if (s == null) return "—";
  if (s < 1) return "menos de 1 s";
  return duracion(s);
}

const TIPOS = ["CONVERSATION_REOPENED", "CONVERSATION_CLOSED", "CONVERSATION_HANDOFF"];

function Transiciones({ datos }: { datos: AttentionAnalytics }) {
  const porTipo = TIPOS.map((tipo) => {
    const filas = datos.transitions.filter((t) => t.type === tipo).sort((a, b) => b.count - a.count);
    return { tipo, filas, total: filas.reduce((s, f) => s + f.count, 0) };
  }).filter((t) => t.total > 0);
  if (porTipo.length === 0) return <Vacio>Sin cambios de estado en este periodo.</Vacio>;
  return (
    <ul className="divide-y divide-border">
      {porTipo.map((t) => (
        <li key={t.tipo} className="py-3">
          <div className="flex justify-between gap-3 text-sm">
            <span>{nombreDeTransicion(t.tipo)}</span>
            <span className="tabular-nums">{formatNumero(t.total)}</span>
          </div>
          <ul className="mt-1 space-y-0.5 pl-3">
            {t.filas.map((f) => (
              <li key={f.origin} className="flex justify-between gap-3 text-xs text-muted-foreground">
                <span>{nombreDeOrigenDeTransicion(f.origin)}</span>
                <span className="tabular-nums">{formatNumero(f.count)}</span>
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}

function QuienHabla({ datos }: { datos: AttentionAnalytics }) {
  const total = datos.speakers.reduce((s, o) => s + o.messages, 0);
  if (total === 0) return <Vacio>No salieron mensajes en este periodo.</Vacio>;
  const filas = [...datos.speakers].sort((a, b) => b.messages - a.messages);
  const tope = Math.max(...filas.map((f) => f.messages));
  return (
    <ul className="space-y-2.5">
      {filas.map((f) => (
        <li key={f.origin ?? "sin"}>
          <div className="flex justify-between gap-3 text-sm">
            <span className={f.origin == null ? "text-muted-foreground" : undefined}>{nombreDeOrigen(f.origin)}</span>
            <span className="tabular-nums">
              {formatNumero(f.messages)}
              <span className="ml-1.5 text-xs text-muted-foreground">{porcentaje(f.messages / total)}</span>
            </span>
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
            <div
              className={f.origin == null ? "h-full bg-muted-foreground/30" : "h-full bg-primary/80"}
              style={{ width: `${(f.messages / tope) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

function PorHora({ horas }: { horas: number[] }) {
  const tope = Math.max(1, ...horas);
  const total = horas.reduce((s, h) => s + h, 0);
  if (total === 0) return <Vacio>Ningun cliente escribio en este periodo.</Vacio>;
  return (
    <>
      <div className="flex h-32 items-end gap-0.5" role="img" aria-label="Mensajes de clientes por hora del dia">
        {horas.map((h, i) => (
          <div key={i} className="group relative flex h-full min-w-0 flex-1 flex-col justify-end">
            <div
              className={h === 0 ? "w-full rounded-t bg-muted-foreground/20" : "w-full rounded-t bg-primary/80 group-hover:bg-primary"}
              style={{ height: `${h === 0 ? 3 : Math.max(6, (h / tope) * 100)}%` }}
            />
            <span className="pointer-events-none absolute -top-6 left-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap rounded-md border border-border bg-popover px-2 py-0.5 text-[11px] shadow-sm group-hover:block">
              {i}:00 · {formatNumero(h)}
            </span>
          </div>
        ))}
      </div>
      <div className="mt-1 flex gap-0.5 text-[10px] text-subtle" aria-hidden>
        {horas.map((_, i) => (
          <span key={i} className="min-w-0 flex-1 text-center">
            {i % 6 === 0 ? `${i}h` : ""}
          </span>
        ))}
      </div>
    </>
  );
}

/**
 * Las conversaciones vistas desde su ciclo: cuantas tuvieron actividad y se
 * atendieron, como cambiaron de estado, cuanto tardaron en cerrarse o en
 * pasar a una persona, quien escribio y a que hora escriben los clientes.
 */
export function AtencionDeConversaciones({ datos }: { datos: AttentionAnalytics }) {
  const avisoHistorial = avisoDeCaptura(datos.historySince, datos.period.from, "cierres y derivaciones");
  const avisoOrigen = avisoDeCaptura(datos.originSince, datos.period.from, "quien escribe cada mensaje");
  const c = datos.closures;
  const d = datos.untilHandoff;
  const a = datos.activity;

  return (
    <div className="space-y-3">
      <h2 className="pt-3 text-[15px] font-semibold">Conversaciones y tiempos</h2>
      {avisoHistorial && <Aviso>{avisoHistorial}</Aviso>}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          icon={MessagesSquare}
          label="Con mensajes de clientes"
          value={formatNumero(a.active)}
          hint={a.active === 0 ? "en el periodo" : `${formatNumero(a.attended)} recibieron respuesta (${porcentaje(a.attended / a.active)})`}
        />
        <MetricCard
          icon={CheckCheck}
          label="Resueltas por IA"
          value={c == null || c.withStart === 0 ? "—" : porcentaje(c.resolvedByAi / c.withStart)}
          hint={
            c == null
              ? "sin historial de cierres"
              : `${formatNumero(c.resolvedByAi)} de ${formatNumero(c.withStart)} cierres con inicio conocido`
          }
        />
        <MetricCard
          icon={Clock}
          label="Hasta cerrarse"
          value={tiempo(c?.secondsP50 ?? null)}
          hint={c == null || c.secondsP50 == null ? "sin datos aun" : `mediana; 9 de cada 10 en ${tiempo(c.secondsP90)}`}
        />
        <MetricCard
          icon={ArrowRightLeft}
          label="Hasta pasar a una persona"
          value={tiempo(d?.secondsP50 ?? null)}
          hint={
            d == null || d.handoffs === 0
              ? "sin derivaciones en el periodo"
              : `mediana de ${formatNumero(d.withStart)} de ${formatNumero(d.handoffs)} derivaciones`
          }
        />
      </div>
      <p className="text-xs text-muted-foreground">
        Una interaccion empieza al crearse la conversacion o al reabrirse y termina al cerrarse. Resuelta por IA: el
        agente contesto y no hubo mensajes del equipo (ni sin autor conocido) ni paso a una persona.
        {c != null && c.closures > c.withStart &&
          ` ${formatNumero(c.closures - c.withStart)} cierres no entran: empezaron antes de que hubiera historial.`}
      </p>

      <div className="grid gap-3 lg:grid-cols-2">
        <Bloque titulo="Cambios de estado" descripcion="Reaperturas, cierres y pasos a una persona, y quien los hizo.">
          <Transiciones datos={datos} />
        </Bloque>
        <Bloque titulo="Pasadas a una persona, por agente" descripcion="Que agente pidio que una persona tomara el chat.">
          {datos.handoffsByAgent.length === 0 ? (
            <Vacio>Ningun chat paso a una persona en este periodo.</Vacio>
          ) : (
            <ul className="divide-y divide-border">
              {datos.handoffsByAgent.map((h) => (
                <li key={h.agentId ?? "sin"} className="flex justify-between gap-3 py-2 text-sm">
                  <span className={h.agentId == null ? "text-muted-foreground" : undefined}>
                    {h.name ?? (h.agentId == null ? "Sin agente anotado" : "Agente borrado")}
                  </span>
                  <span className="tabular-nums">{formatNumero(h.handoffs)}</span>
                </li>
              ))}
            </ul>
          )}
        </Bloque>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <Bloque
          titulo="Quien escribe"
          descripcion="Mensajes que vio el cliente, por quien los escribio. Incluye campanas y automatizaciones, separadas."
        >
          {avisoOrigen && (
            <div className="mb-3">
              <Aviso>{avisoOrigen}</Aviso>
            </div>
          )}
          <QuienHabla datos={datos} />
        </Bloque>
        <Bloque titulo="A que hora escriben los clientes" descripcion="Mensajes de clientes por hora, en hora de Colombia.">
          <PorHora horas={datos.inboundByHour} />
        </Bloque>
      </div>

      {datos.pqrsAllowed && datos.pqrs && (
        <Bloque
          titulo="PQRS: primera gestion"
          descripcion="Las PQRS creadas en el periodo y cuanto tardaron en salir de abiertas."
        >
          {datos.pqrs.created === 0 ? (
            <Vacio>No se crearon PQRS en este periodo.</Vacio>
          ) : (
            <dl className="grid gap-3 sm:grid-cols-4">
              {[
                { label: "Creadas", value: formatNumero(datos.pqrs.created) },
                { label: "Primera gestion (mediana)", value: tiempo(datos.pqrs.secondsP50), hint: `9 de cada 10 en ${tiempo(datos.pqrs.secondsP90)}` },
                { label: "Siguen abiertas", value: formatNumero(datos.pqrs.pending) },
                {
                  label: "Gestionadas sin fecha",
                  value: formatNumero(datos.pqrs.withoutData),
                  hint: "de antes de que se guardara: no entran en el tiempo",
                },
              ].map((k) => (
                <div key={k.label} className="rounded-lg bg-muted/50 px-3 py-2.5">
                  <dt className="text-xs text-muted-foreground">{k.label}</dt>
                  <dd className="mt-1 text-lg font-semibold tabular-nums">{k.value}</dd>
                  {k.hint && <p className="text-xs text-muted-foreground">{k.hint}</p>}
                </div>
              ))}
            </dl>
          )}
        </Bloque>
      )}
    </div>
  );
}
