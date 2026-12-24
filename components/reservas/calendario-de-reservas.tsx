"use client";

import { useContext, useState, useTransition } from "react";
import {
  Ban,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  List,
  MapPin,
  PartyPopper,
  Pencil,
  Sparkles,
  UserX,
} from "lucide-react";

import {
  cancelReservationAction,
  markReservationNoShowAction,
} from "@/lib/actions/reservas";
import { DetallesDeReserva, EditarReserva, ReservasContexto } from "@/components/reservas/editar-reserva";
import { cn } from "@/lib/utils";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { EventoForm } from "@/components/eventos/eventos-panel";
import { EventoOperativo } from "@/components/eventos/evento-operativo";
import {
  DIAS,
  claveDia,
  esHoy,
  hora,
  lunesDe,
  mismoDia,
  nombreMes,
  rejillaDelMes,
  semanaDe,
} from "@/components/agenda/calendario";
import {
  RESERVATION_SOURCE_LABEL,
  RESERVATION_STATUS_LABEL,
  type Evento,
  type Reservation,
} from "@/types";

type Vista = "mes" | "semana" | "lista";

const VISTAS: { id: Vista; label: string }[] = [
  { id: "mes", label: "Mes" },
  { id: "semana", label: "Semana" },
  { id: "lista", label: "Lista" },
];

/**
 * Calendario unificado de reservas y eventos.
 *
 * Color = tipo (evento / ligada a evento / reserva normal).
 * Icono = decoracion.
 * Etiqueta = origen.
 *
 * Reusa la aritmetica de Agenda; no mezcla citas: eso es otro producto.
 */
export function CalendarioDeReservas({
  businessId,
  reservas,
  eventos,
}: {
  businessId: string;
  reservas: Reservation[];
  eventos: Evento[];
}) {
  const [vista, setVista] = useState<Vista>("mes");
  const [referencia, setReferencia] = useState(() => new Date());
  const [diaAbierto, setDiaAbierto] = useState<Date | null>(null);
  // El evento que se esta mirando, y si se esta editando. En el mismo Dialog:
  // ver el detalle y corregir algo no deberia obligar a irse a Eventos.
  const [eventoAbierto, setEventoAbierto] = useState<Evento | null>(null);
  const [editando, setEditando] = useState(false);

  function abrirEvento(e: Evento) {
    setEventoAbierto(e);
    setEditando(false);
  }

  function mover(pasos: number) {
    const d = new Date(referencia);
    if (vista === "semana") d.setDate(d.getDate() + pasos * 7);
    else d.setMonth(d.getMonth() + pasos);
    setReferencia(d);
    setDiaAbierto(null);
  }

  const delDia = diaAbierto
    ? {
        reservas: reservas.filter((r) => mismoDia(new Date(r.startsAt), diaAbierto)),
        eventos: eventos.filter((e) => mismoDia(new Date(e.startsAt), diaAbierto)),
      }
    : null;

  const titulo = vista === "semana" ? rangoSemana(referencia) : nombreMes(referencia);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1">
          {vista !== "lista" && (
            <>
              <Button variant="ghost" size="sm" onClick={() => mover(-1)} aria-label="Anterior">
                <ChevronLeft aria-hidden />
              </Button>
              <Button variant="ghost" size="sm" onClick={() => mover(1)} aria-label="Siguiente">
                <ChevronRight aria-hidden />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setReferencia(new Date());
                  setDiaAbierto(null);
                }}
              >
                Hoy
              </Button>
              <span className="ml-2 text-sm font-medium capitalize">{titulo}</span>
            </>
          )}
        </div>

        <div
          className="flex rounded-lg border border-border p-0.5"
          role="tablist"
          aria-label="Vista de reservas"
        >
          {VISTAS.map((v) => (
            <button
              key={v.id}
              type="button"
              role="tab"
              aria-selected={vista === v.id}
              onClick={() => {
                setVista(v.id);
                setDiaAbierto(null);
              }}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium transition-colors",
                vista === v.id
                  ? "bg-primary-solid text-primary-foreground"
                  : "text-muted-foreground hover:bg-accent",
              )}
            >
              {v.id === "lista" ? (
                <List className="size-3.5" aria-hidden />
              ) : (
                <CalendarDays className="size-3.5" aria-hidden />
              )}
              {v.label}
            </button>
          ))}
        </div>
      </div>

      {vista === "mes" && (
        <MesReservas
          referencia={referencia}
          reservas={reservas}
          eventos={eventos}
          onDia={setDiaAbierto}
          onEvento={abrirEvento}
        />
      )}

      {vista === "semana" && (
        <SemanaReservas
          referencia={referencia}
          reservas={reservas}
          eventos={eventos}
          onEvento={abrirEvento}
        />
      )}

      {vista === "lista" && (
        <ListaReservas reservas={reservas} businessId={businessId} />
      )}

      {vista === "mes" && diaAbierto && delDia && (
        <section className="rounded-xl border border-border p-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h3 className="text-sm font-medium capitalize">
              {diaAbierto.toLocaleDateString("es-CO", {
                weekday: "long",
                day: "numeric",
                month: "long",
              })}
            </h3>
            <Button variant="ghost" size="sm" onClick={() => setDiaAbierto(null)}>
              Cerrar
            </Button>
          </div>

          {delDia.eventos.length > 0 && (
            <ul className="mb-3 space-y-1.5">
              {delDia.eventos.map((e) => (
                <li key={e.id}>
                  <button
                    type="button"
                    onClick={() => abrirEvento(e)}
                    className={cn(
                      "flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors",
                      claseDeEvento(e),
                    )}
                  >
                    <PartyPopper className="size-3.5 shrink-0" aria-hidden />
                    <span className="font-medium">{e.name}</span>
                    <span className="text-xs text-muted-foreground">{hora(e.startsAt)}</span>
                    {!e.published && <span className="text-[11px] text-muted-foreground">· Borrador</span>}
                    <span className="ml-auto text-xs text-muted-foreground">Ver detalle</span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          {delDia.reservas.length === 0 ? (
            <p className="py-2 text-sm text-muted-foreground">Sin reservas este dia.</p>
          ) : (
            <ListaReservas reservas={delDia.reservas} businessId={businessId} />
          )}
        </section>
      )}

      {eventoAbierto && (
        <Dialog
          title={editando ? `Editar: ${eventoAbierto.name}` : eventoAbierto.name}
          description={editando ? undefined : eventoAbierto.cuando}
          onClose={() => setEventoAbierto(null)}
          size="lg"
        >
          {editando ? (
            <EventoForm
              businessId={businessId}
              evento={eventoAbierto}
              embebido
              onDone={() => setEventoAbierto(null)}
            />
          ) : (
            <DetalleDeEvento
              evento={eventoAbierto}
              reservas={reservas.filter((r) => r.eventId === eventoAbierto.id)}
              onEditar={() => setEditando(true)}
            />
          )}
        </Dialog>
      )}
    </div>
  );
}

/** Publicado: ambar lleno. Borrador: punteado y apagado, que se note que el agente no lo cuenta. */
function claseDeEvento(e: Evento) {
  return e.published
    ? "border border-amber-600/30 bg-amber-500/10 text-amber-900 hover:bg-amber-500/20 dark:text-amber-200"
    : "border border-dashed border-border bg-transparent text-muted-foreground hover:bg-accent";
}

/**
 * El evento visto desde el calendario: lo que es, como se atiende ese dia y
 * las reservas que ya tiene. Las reservas ligadas son las que el calendario
 * tiene cargadas (de una semana atras a dos meses adelante).
 */
function DetalleDeEvento({
  evento,
  reservas,
  onEditar,
}: {
  evento: Evento;
  reservas: Reservation[];
  onEditar: () => void;
}) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={evento.published ? "success" : "neutral"}>
          {evento.published ? "Publicado" : "Borrador: el agente no lo cuenta"}
        </Badge>
        {evento.place && (
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            <MapPin className="size-3.5" aria-hidden />
            {evento.place}
          </span>
        )}
        {evento.priceNote && (
          <span className="text-xs text-muted-foreground">· {evento.priceNote}</span>
        )}
      </div>

      {evento.imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={evento.imageUrl}
          alt=""
          className="max-h-56 w-full rounded-lg object-cover"
        />
      )}

      {evento.details && (
        <p className="whitespace-pre-line text-sm text-muted-foreground">{evento.details}</p>
      )}

      <EventoOperativo evento={evento} reservas={reservas} />

      <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-3">
        <Link
          href="/eventos"
          className="inline-flex items-center rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          Ver en Eventos
        </Link>
        <Button onClick={onEditar}>
          <Pencil aria-hidden />
          Editar evento
        </Button>
      </div>
    </div>
  );
}

function MesReservas({
  referencia,
  reservas,
  eventos,
  onDia,
  onEvento,
}: {
  referencia: Date;
  reservas: Reservation[];
  eventos: Evento[];
  onDia: (dia: Date) => void;
  onEvento: (e: Evento) => void;
}) {
  const dias = rejillaDelMes(referencia);
  const mesActual = referencia.getMonth();

  const porDia = new Map<string, Reservation[]>();
  for (const r of reservas) {
    const k = claveDia(r.startsAt);
    porDia.set(k, [...(porDia.get(k) ?? []), r]);
  }
  const eventosPorDia = new Map<string, Evento[]>();
  for (const e of eventos) {
    const k = claveDia(e.startsAt);
    eventosPorDia.set(k, [...(eventosPorDia.get(k) ?? []), e]);
  }

  return (
    <div className="overflow-hidden rounded-xl border border-border">
      <div className="grid grid-cols-7 border-b border-border bg-secondary/40">
        {DIAS.map((d) => (
          <div
            key={d}
            className="px-2 py-1.5 text-center text-[11px] font-medium uppercase tracking-[0.04em] text-muted-foreground"
          >
            {d}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7">
        {dias.map((dia, i) => {
          const delMes = dia.getMonth() === mesActual;
          const delDia = porDia.get(claveDia(dia)) ?? [];
          const evs = eventosPorDia.get(claveDia(dia)) ?? [];
          const hoy = esHoy(dia);

          return (
            <button
              key={i}
              type="button"
              onClick={() => onDia(dia)}
              className={cn(
                "min-h-[92px] border-b border-r border-border p-1.5 text-left align-top transition-colors last:border-r-0 hover:bg-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                !delMes && "bg-secondary/20",
                (i + 1) % 7 === 0 && "border-r-0",
              )}
            >
              <span className="flex items-center gap-1">
                <span
                  className={cn(
                    "inline-flex size-6 items-center justify-center rounded-full text-xs tabular-nums",
                    hoy && "bg-primary-solid font-semibold text-primary-foreground",
                    !hoy && delMes && "text-foreground",
                    !hoy && !delMes && "text-subtle",
                  )}
                >
                  {dia.getDate()}
                </span>
              </span>

              <span className="mt-1 flex flex-col gap-0.5">
                {/* La celda ya es un boton: el chip no puede ser otro <button>
                    anidado, asi que es un span con rol de boton que no deja
                    que el clic llegue al dia. */}
                {evs.slice(0, 2).map((e) => (
                  <span
                    key={e.id}
                    role="button"
                    tabIndex={0}
                    title={`${e.name}${e.published ? "" : " (borrador)"}`}
                    onClick={(ev) => {
                      ev.stopPropagation();
                      onEvento(e);
                    }}
                    onKeyDown={(ev) => {
                      if (ev.key === "Enter" || ev.key === " ") {
                        ev.preventDefault();
                        ev.stopPropagation();
                        onEvento(e);
                      }
                    }}
                    className={cn(
                      "flex items-center gap-1 truncate rounded px-1 py-0.5 text-[10.5px] font-medium",
                      claseDeEvento(e),
                    )}
                  >
                    <PartyPopper className="size-2.5 shrink-0" aria-hidden />
                    <span className="truncate">{e.name}</span>
                  </span>
                ))}
                {evs.length > 2 && (
                  <span className="px-1 text-[10.5px] text-muted-foreground">
                    +{evs.length - 2} eventos
                  </span>
                )}
                {delDia.slice(0, 2).map((r) => (
                  <ChipReserva key={r.id} r={r} compact />
                ))}
                {delDia.length > 2 && (
                  <span className="px-1 text-[10.5px] text-muted-foreground">
                    +{delDia.length - 2} mas
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function SemanaReservas({
  referencia,
  reservas,
  eventos,
  onEvento,
}: {
  referencia: Date;
  reservas: Reservation[];
  eventos: Evento[];
  onEvento: (e: Evento) => void;
}) {
  const dias = semanaDe(referencia);
  const porDia = new Map<string, Reservation[]>();
  for (const r of reservas) {
    const k = claveDia(r.startsAt);
    porDia.set(k, [...(porDia.get(k) ?? []), r]);
  }
  const eventosPorDia = new Map<string, Evento[]>();
  for (const e of eventos) {
    const k = claveDia(e.startsAt);
    eventosPorDia.set(k, [...(eventosPorDia.get(k) ?? []), e]);
  }

  return (
    <div className="overflow-x-auto">
      <div className="grid min-w-[720px] grid-cols-7 overflow-hidden rounded-xl border border-border">
        {dias.map((dia, i) => {
          const delDia = porDia.get(claveDia(dia)) ?? [];
          const evs = eventosPorDia.get(claveDia(dia)) ?? [];
          const hoy = esHoy(dia);

          return (
            <div
              key={i}
              className={cn(
                "min-h-[240px] border-r border-border last:border-r-0",
                hoy && "bg-primary/[0.04]",
              )}
            >
              <div
                className={cn(
                  "border-b border-border px-2 py-2 text-center",
                  hoy ? "bg-primary/10" : "bg-secondary/40",
                )}
              >
                <div className="text-[11px] uppercase tracking-[0.04em] text-muted-foreground">
                  {DIAS[i]}
                </div>
                <div
                  className={cn(
                    "text-sm tabular-nums",
                    hoy ? "font-semibold text-primary" : "text-foreground",
                  )}
                >
                  {dia.getDate()}
                </div>
              </div>

              <div className="flex flex-col gap-1 p-1.5">
                {evs.map((e) => (
                  <button
                    key={e.id}
                    type="button"
                    onClick={() => onEvento(e)}
                    title={e.published ? e.name : `${e.name} (borrador)`}
                    className={cn("rounded-md px-1.5 py-1 text-left transition-colors", claseDeEvento(e))}
                  >
                    <span className="flex items-center gap-1 text-[11px] font-medium">
                      <PartyPopper className="size-3 shrink-0" aria-hidden />
                      <span className="truncate">{e.name}</span>
                    </span>
                    <span className="block text-[10.5px] text-muted-foreground">{hora(e.startsAt)}</span>
                  </button>
                ))}

                {delDia.length === 0 && evs.length === 0 && (
                  <span className="px-1 py-2 text-center text-[11px] text-subtle">—</span>
                )}

                {delDia.map((r) => (
                  <ChipReserva key={r.id} r={r} />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ChipReserva({ r, compact }: { r: Reservation; compact?: boolean }) {
  const ligada = Boolean(r.eventId);
  return (
    <span
      className={cn(
        "block truncate rounded px-1 py-px text-[10.5px] leading-tight",
        compact ? "" : "border px-1.5 py-1",
        !r.active && "bg-secondary text-subtle line-through",
        r.active && ligada && "border-amber-600/25 bg-amber-500/15 text-amber-900 dark:text-amber-200",
        r.active && !ligada && "border-primary/25 bg-primary/12 text-primary",
      )}
      title={`${hora(r.startsAt)} · ${r.displayName} · ${r.partySize}p · ${RESERVATION_SOURCE_LABEL[r.source]}${r.decoration ? " · decoracion" : ""}`}
    >
      <span className="inline-flex items-center gap-0.5">
        {hora(r.startsAt)} {r.displayName}
        {r.decoration && <Sparkles className="size-2.5 shrink-0 opacity-80" aria-hidden />}
      </span>
      {!compact && (
        <span className="mt-0.5 block truncate text-[10px] text-muted-foreground">
          {r.partySize}p · {RESERVATION_SOURCE_LABEL[r.source]}
        </span>
      )}
    </span>
  );
}

/** Lista operativa con cancelar / no vino. */
export function ListaReservas({
  reservas,
  businessId,
}: {
  reservas: Reservation[];
  businessId: string;
}) {
  const [pending, startTransition] = useTransition();
  const { puedeEstado = true } = useContext(ReservasContexto);

  if (reservas.length === 0) {
    return (
      <EmptyState
        icon={CalendarDays}
        title="Todavia no hay reservas"
        description="Aqui van apareciendo las que entren por chat o las escriba alguien del equipo."
      />
    );
  }

  const ordenadas = [...reservas].sort(
    (a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime(),
  );

  const porDia = new Map<string, Reservation[]>();
  for (const r of ordenadas) {
    const dia = new Date(r.startsAt).toLocaleDateString("es-CO", {
      weekday: "long",
      day: "numeric",
      month: "long",
    });
    porDia.set(dia, [...(porDia.get(dia) ?? []), r]);
  }

  return (
    <div className="space-y-7">
      {Array.from(porDia.entries()).map(([dia, delDia]) => (
        <section key={dia}>
          <h2 className="mb-2 text-xs font-medium uppercase tracking-[0.04em] text-muted-foreground">
            {dia}
          </h2>
          <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border">
            {delDia.map((r) => (
              <li key={r.id} className="flex items-start justify-between gap-4 px-4 py-3">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium tabular-nums">{hora(r.startsAt)}</span>
                    <span className="text-sm">{r.displayName}</span>
                    {!r.active && (
                      <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
                        {RESERVATION_STATUS_LABEL[r.status]}
                      </span>
                    )}
                    {r.eventId && (
                      <span className="inline-flex items-center gap-1 text-[11px] text-amber-700 dark:text-amber-400">
                        <PartyPopper className="size-3" aria-hidden />
                        Evento
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {r.partySize} {r.partySize === 1 ? "persona" : "personas"}
                    {r.decoration ? " · decoracion" : ""}
                    {" · "}
                    {RESERVATION_SOURCE_LABEL[r.source]}
                  </p>
                  <DetallesDeReserva r={r} />
                  {r.notes && <p className="text-xs text-muted-foreground">{r.notes}</p>}
                  {r.exceptionAuthorized && (
                    <p className="text-[11px] text-amber-700 dark:text-amber-400">
                      Excepcion{r.exceptionReason ? `: ${r.exceptionReason}` : ""}
                    </p>
                  )}
                </div>

                {r.active && (
                  <div className="flex shrink-0 gap-1">
                    <EditarReserva r={r} />
                    {puedeEstado && (
                    <>
                    <Button
                      variant="ghost"
                      size="sm"
                      loading={pending}
                      title="No aparecieron"
                      onClick={() =>
                        startTransition(() => {
                          void markReservationNoShowAction(businessId, r.id);
                        })
                      }
                    >
                      {!pending && <UserX aria-hidden />}
                      No vino
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      loading={pending}
                      onClick={() =>
                        startTransition(() => {
                          void cancelReservationAction(businessId, r.id);
                        })
                      }
                    >
                      {!pending && <Ban aria-hidden />}
                      Cancelar
                    </Button>
                    </>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function rangoSemana(referencia: Date): string {
  const inicio = lunesDe(referencia);
  const fin = new Date(inicio);
  fin.setDate(inicio.getDate() + 6);
  const mismoMes = inicio.getMonth() === fin.getMonth();
  const f = (d: Date, conMes: boolean) =>
    d.toLocaleDateString("es-CO", conMes ? { day: "numeric", month: "short" } : { day: "numeric" });
  return `${f(inicio, !mismoMes)} – ${f(fin, true)}`;
}
