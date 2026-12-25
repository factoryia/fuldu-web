"use client";

import { useContext, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarSearch,
  ChevronLeft,
  ChevronRight,
  GripVertical,
  MessageCircle,
  PartyPopper,
  ShieldAlert,
  Users,
} from "lucide-react";

import { moveReservationAction } from "@/lib/actions/reservas";
import { DetallesDeReserva, EditarReserva, MesaDeReserva, ReservasContexto } from "@/components/reservas/editar-reserva";
import {
  COLUMNAS,
  agrupar,
  claveDia,
  diaCorto,
  horaDe,
  moverDia,
  moverLocal,
  puedeMover,
  resumenDeDias,
  siguienteReserva,
  tituloDia,
  totales,
} from "@/lib/reservas-tablero";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  RESERVATION_SOURCE_LABEL,
  RESERVATION_STATUS_LABEL,
  type Evento,
  type Reservation,
  type ReservationStatus,
} from "@/types";

/** El color de cada columna: un punto y el borde de arriba, como en ClickUp. */
const TONO: Record<ReservationStatus, { punto: string; borde: string }> = {
  CONFIRMED: { punto: "bg-sky-500", borde: "border-t-sky-500" },
  ARRIVED: { punto: "bg-emerald-500", borde: "border-t-emerald-500" },
  NO_SHOW: { punto: "bg-amber-500", borde: "border-t-amber-500" },
  CANCELLED: { punto: "bg-zinc-400", borde: "border-t-zinc-400" },
};

/** Cuantos dias muestra la tira de arriba, desde hoy. */
const DIAS_EN_LA_TIRA = 14;

/**
 * El dia del restaurante en columnas: Por llegar, Llegaron, No vinieron y
 * Canceladas. Las tarjetas se arrastran entre columnas (o se mueven con el
 * selector de la tarjeta, que es lo que funciona en el celular y con teclado).
 *
 * El cambio es optimista: la tarjeta salta de columna en el acto y vuelve si
 * el servidor dice que no.
 */
export function TableroDeReservas({
  businessId,
  reservas,
  eventos,
  onCambio,
}: {
  businessId: string;
  reservas: Reservation[];
  eventos: Evento[];
  onCambio: (reservas: Reservation[]) => void;
}) {
  const hoy = claveDia(new Date());
  // Mover entre columnas es cambiar el estado: STATUS_RESERVAS (permisos v2).
  const { puedeEstado = true } = useContext(ReservasContexto);
  const [dia, setDia] = useState(hoy);
  const [arrastrando, setArrastrando] = useState<Reservation | null>(null);
  const [encima, setEncima] = useState<ReservationStatus | null>(null);
  const [moviendo, setMoviendo] = useState<string | null>(null);

  const grupos = useMemo(() => agrupar(reservas, dia), [reservas, dia]);
  const nombreEvento = useMemo(() => new Map(eventos.map((e) => [e.id, e.name])), [eventos]);
  const delDia = Object.values(grupos).flat();
  const enPie = totales([...grupos.CONFIRMED, ...grupos.ARRIVED]);
  const tira = useMemo(() => resumenDeDias(reservas, hoy, DIAS_EN_LA_TIRA), [reservas, hoy]);
  const siguiente = delDia.length === 0 ? siguienteReserva(reservas, dia) : null;

  async function mover(r: Reservation, destino: ReservationStatus) {
    if (!puedeMover(r.status, destino)) return;
    const antes = reservas;
    onCambio(moverLocal(reservas, r.id, destino));
    setMoviendo(r.id);
    const res = await moveReservationAction(businessId, r.id, destino);
    setMoviendo(null);
    if (!res.ok) {
      onCambio(antes);
      toast.error(res.message);
      return;
    }
    onCambio(moverLocal(antes, r.id, res.reservation.status).map((x) => (x.id === r.id ? res.reservation : x)));
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-border bg-card p-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="sm" onClick={() => setDia(moverDia(dia, -1))} aria-label="Día anterior">
              <ChevronLeft aria-hidden />
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setDia(moverDia(dia, 1))} aria-label="Día siguiente">
              <ChevronRight aria-hidden />
            </Button>
            <h2 className="ml-1 text-base font-semibold capitalize" aria-live="polite">
              {tituloDia(dia, hoy)}
            </h2>
            {dia !== hoy && (
              <Button variant="outline" size="sm" className="ml-2" onClick={() => setDia(hoy)}>
                Volver a hoy
              </Button>
            )}
          </div>
          <div className="flex items-center gap-3">
            <p className="text-sm text-muted-foreground">
              {delDia.length === 0
                ? "Sin reservas este día"
                : `${enPie.reservas} en pie · ${enPie.personas} ${enPie.personas === 1 ? "persona" : "personas"}`}
            </p>
            <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <CalendarSearch className="size-4" aria-hidden />
              <input
                type="date"
                aria-label="Elegir día"
                value={dia}
                onChange={(e) => e.target.value && setDia(e.target.value)}
                className="h-8 rounded-md border border-border bg-background px-2 text-sm text-foreground"
              />
            </label>
          </div>
        </div>

        {/* Los proximos dias con lo que tiene cada uno: que una reserva del sabado se vea desde hoy. */}
        <div className="-mx-1 mt-3 flex gap-1.5 overflow-x-auto px-1 pb-1" role="tablist" aria-label="Próximos días">
          {tira.map((d) => {
            const { semana, numero } = diaCorto(d.dia);
            const elegido = d.dia === dia;
            return (
              <button
                key={d.dia}
                type="button"
                role="tab"
                aria-selected={elegido}
                aria-label={`${tituloDia(d.dia, hoy)}: ${d.reservas} ${d.reservas === 1 ? "reserva" : "reservas"}`}
                onClick={() => setDia(d.dia)}
                className={cn(
                  "flex w-14 shrink-0 flex-col items-center rounded-lg border px-1 py-1.5 transition-colors",
                  elegido
                    ? "border-primary bg-primary-solid text-primary-foreground"
                    : "border-border bg-background hover:bg-accent",
                )}
              >
                <span className={cn("text-[11px] capitalize", elegido ? "opacity-80" : "text-muted-foreground")}>
                  {d.dia === hoy ? "hoy" : semana}
                </span>
                <span className="text-sm font-semibold tabular-nums">{numero}</span>
                <span
                  className={cn(
                    "mt-0.5 min-w-5 rounded-full px-1 text-center text-[11px] font-medium tabular-nums",
                    d.reservas === 0
                      ? elegido
                        ? "opacity-60"
                        : "text-muted-foreground/50"
                      : elegido
                        ? "bg-primary-foreground/20"
                        : "bg-sky-500/15 text-sky-700 dark:text-sky-300",
                  )}
                >
                  {d.reservas === 0 ? "·" : d.reservas}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {siguiente && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-border px-4 py-3 text-sm">
          <p className="text-muted-foreground">
            Este día no hay reservas. La próxima es{" "}
            <span className="font-medium text-foreground">
              {tituloDia(claveDia(siguiente.startsAt), hoy).toLowerCase()} a las {horaDe(siguiente.startsAt)}
            </span>{" "}
            ({siguiente.displayName}, {siguiente.partySize} {siguiente.partySize === 1 ? "persona" : "personas"}).
          </p>
          <Button variant="outline" size="sm" onClick={() => setDia(claveDia(siguiente.startsAt))}>
            Ver ese día
            <ArrowRight aria-hidden />
          </Button>
        </div>
      )}

      {/* Como en ClickUp: las columnas en fila; si no caben, se desplazan de lado. */}
      <div className="-mx-1 flex gap-3 overflow-x-auto px-1 pb-2 xl:grid xl:grid-cols-4 xl:overflow-visible">
        {COLUMNAS.map((col) => {
          const lista = grupos[col.estado];
          const t = totales(lista);
          const acepta = arrastrando != null && puedeMover(arrastrando.status, col.estado);
          return (
            <section
              key={col.estado}
              aria-label={col.titulo}
              onDragOver={(e) => {
                if (!acepta) return;
                e.preventDefault();
                e.dataTransfer.dropEffect = "move";
                setEncima(col.estado);
              }}
              onDragLeave={() => setEncima((x) => (x === col.estado ? null : x))}
              onDrop={(e) => {
                e.preventDefault();
                setEncima(null);
                const r = arrastrando;
                setArrastrando(null);
                if (r) void mover(r, col.estado);
              }}
              className={cn(
                "flex min-h-48 w-72 shrink-0 flex-col rounded-xl border border-t-4 border-border bg-secondary/40 transition-colors xl:w-auto",
                TONO[col.estado].borde,
                encima === col.estado && "bg-primary/5 ring-2 ring-primary/40",
                arrastrando && !acepta && "opacity-60",
              )}
            >
              <header className="flex items-center gap-2 px-3 pb-2 pt-3">
                <span className={cn("size-2 rounded-full", TONO[col.estado].punto)} aria-hidden />
                <h3 className="text-xs font-semibold uppercase tracking-wide">{col.titulo}</h3>
                <span className="rounded-full bg-background px-1.5 text-xs text-muted-foreground">{t.reservas}</span>
                {t.personas > 0 && (
                  <span className="ml-auto flex items-center gap-1 text-xs text-muted-foreground">
                    <Users className="size-3" aria-hidden />
                    {t.personas}
                  </span>
                )}
              </header>

              <ul className="flex flex-1 flex-col gap-2 px-2 pb-2">
                {lista.length === 0 ? (
                  <li className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-border px-3 py-6 text-center text-xs text-muted-foreground">
                    {col.vacia}
                  </li>
                ) : (
                  lista.map((r) => (
                    <li
                      key={r.id}
                      draggable={puedeEstado && moviendo !== r.id}
                      onDragStart={(e) => {
                        e.dataTransfer.effectAllowed = "move";
                        e.dataTransfer.setData("text/plain", r.id);
                        setArrastrando(r);
                      }}
                      onDragEnd={() => {
                        setArrastrando(null);
                        setEncima(null);
                      }}
                      aria-label={`${horaDe(r.startsAt)} ${r.displayName}, ${r.partySize} personas`}
                      className={cn(
                        "group cursor-grab rounded-lg border border-border bg-background p-3 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md active:cursor-grabbing",
                        arrastrando?.id === r.id && "opacity-40",
                        moviendo === r.id && "animate-pulse",
                        r.status === "CANCELLED" && "opacity-70",
                      )}
                    >
                      <div className="flex items-start gap-2">
                        <span className="font-mono text-sm font-semibold tabular-nums">{horaDe(r.startsAt)}</span>
                        <span className="min-w-0 flex-1 truncate text-sm font-medium">{r.displayName}</span>
                        <GripVertical className="size-4 shrink-0 text-muted-foreground/50 group-hover:text-muted-foreground" aria-hidden />
                      </div>

                      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Users className="size-3" aria-hidden />
                          {r.partySize}
                        </span>
                        {r.decoration && !r.decorationName && (
                          <span className="flex items-center gap-1 text-pink-600 dark:text-pink-400">
                            <PartyPopper className="size-3" aria-hidden /> Decoración
                          </span>
                        )}
                        <MesaDeReserva r={r} />
                        <Badge>{RESERVATION_SOURCE_LABEL[r.source]}</Badge>
                        {r.eventId && nombreEvento.get(r.eventId) && (
                          <Badge variant="warning">{nombreEvento.get(r.eventId)}</Badge>
                        )}
                        {r.exceptionAuthorized && (
                          <span className="flex items-center gap-1 text-amber-600" title={r.exceptionReason ?? undefined}>
                            <ShieldAlert className="size-3" aria-hidden /> Excepción
                          </span>
                        )}
                      </div>

                      <div className="mt-2">
                        <DetallesDeReserva r={r} />
                      </div>
                      {r.notes && <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">{r.notes}</p>}

                      <div className="mt-3 flex items-center gap-2 border-t border-border pt-2">
                        <EditarReserva r={r} />
                        {r.conversationId && (
                          <Link
                            href={`/inbox/${r.conversationId}`}
                            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                          >
                            <MessageCircle className="size-3" aria-hidden /> Chat
                          </Link>
                        )}
                        <select
                          aria-label={`Mover a ${r.displayName}`}
                          value={r.status}
                          disabled={moviendo === r.id}
                          onChange={(e) => void mover(r, e.target.value as ReservationStatus)}
                          className="ml-auto h-7 rounded-md border border-border bg-background px-1.5 text-xs"
                        >
                          {COLUMNAS.map((c) => (
                            <option key={c.estado} value={c.estado} disabled={c.estado !== r.status && !puedeMover(r.status, c.estado)}>
                              {c.estado === r.status ? RESERVATION_STATUS_LABEL[r.status] : `Mover a ${c.titulo}`}
                            </option>
                          ))}
                        </select>
                      </div>
                    </li>
                  ))
                )}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
