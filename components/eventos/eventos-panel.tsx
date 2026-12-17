"use client";

import { useActionState, useEffect, useMemo, useState, useTransition } from "react";
import {
  MapPin,
  PartyPopper,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";

import {
  borrarEventoAction,
  guardarEventoAction,
  publicarEventoAction,
  type EventoState,
} from "@/lib/actions/eventos";
import { cn } from "@/lib/utils";
import { GaleriaDeFotos } from "@/components/ui/galeria-de-fotos";
import { SIN_PRECIOS, tienePrecio } from "@/lib/eventos-condicion";
import { toast } from "@/lib/toast";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/layout/page-header";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@/components/ui/table";
import type { EventAttendanceCondition, Evento, Reservation } from "@/types";
import { EVENT_ATTENDANCE_LABEL } from "@/types";
import { EventoOperativo, ResumenEventoBadge } from "./evento-operativo";

const CONDICIONES: EventAttendanceCondition[] = [
  "RESERVATION_ONLY",
  "WALK_IN",
  "RESERVATION_AND_WALK_IN",
  "DECORATION_ONLY",
  "NO_RESERVATIONS",
  "SPECIAL",
];

const inicial: EventoState = {};

type FiltroEstado = "todos" | "publicados" | "borrador" | "proximos" | "pasados";
type Orden = "fecha-asc" | "fecha-desc" | "nombre-asc" | "nombre-desc";

/**
 * Los eventos del negocio en tabla, con filtros y crear/editar en Dialog.
 *
 * Lo que aqui se escribe es lo que el agente le cuenta a un cliente que
 * pregunta "que hay este fin de semana".
 */
export function EventosPanel({
  businessId,
  eventos,
  reservasPorEvento = {},
}: {
  businessId: string;
  eventos: Evento[];
  /** Reservas ya agrupadas por eventId (desde el servidor). */
  reservasPorEvento?: Record<string, Reservation[]>;
}) {
  const [modal, setModal] = useState<null | "nuevo" | Evento>(null);
  const [detalle, setDetalle] = useState<Evento | null>(null);
  const [query, setQuery] = useState("");
  const [filtro, setFiltro] = useState<FiltroEstado>("todos");
  const [orden, setOrden] = useState<Orden>("fecha-asc");
  const [pending, startTransition] = useTransition();
  const [borrandoId, setBorrandoId] = useState<string | null>(null);

  const ahora = Date.now();

  const filtrados = useMemo(() => {
    let rows = [...eventos];
    const q = query.trim().toLowerCase();
    if (q) {
      rows = rows.filter(
        (e) =>
          e.name.toLowerCase().includes(q) ||
          (e.place?.toLowerCase().includes(q) ?? false) ||
          (e.priceNote?.toLowerCase().includes(q) ?? false),
      );
    }
    if (filtro === "publicados") rows = rows.filter((e) => e.published);
    if (filtro === "borrador") rows = rows.filter((e) => !e.published);
    if (filtro === "proximos") rows = rows.filter((e) => new Date(e.startsAt).getTime() > ahora);
    if (filtro === "pasados") rows = rows.filter((e) => new Date(e.startsAt).getTime() <= ahora);

    rows.sort((a, b) => {
      if (orden === "nombre-asc") return a.name.localeCompare(b.name, "es");
      if (orden === "nombre-desc") return b.name.localeCompare(a.name, "es");
      const ta = new Date(a.startsAt).getTime();
      const tb = new Date(b.startsAt).getTime();
      // fecha-asc: proximos primero (menor distancia al futuro / cronologico)
      if (orden === "fecha-desc") return tb - ta;
      return ta - tb;
    });
    return rows;
  }, [eventos, query, filtro, orden, ahora]);

  const correr = (fn: () => Promise<EventoState>) =>
    startTransition(async () => {
      const r = await fn();
      if (r.error) toast(r.error, "error");
      else setBorrandoId(null);
    });

  const botonNuevo = (
    <Button onClick={() => setModal("nuevo")}>
      <Plus aria-hidden />
      Nuevo evento
    </Button>
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title="Eventos"
        description="Lo que organizas. El agente cuenta los que vienen y calla los que ya pasaron."
        action={botonNuevo}
      />

      {eventos.length === 0 ? (
        <EmptyState
          icon={PartyPopper}
          title="Todavia no hay eventos"
          description="Crea el primero y el agente empezara a contarlo cuando alguien pregunte que hay."
          action={botonNuevo}
        />
      ) : (
        <>
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por nombre o lugar"
              className="w-full sm:max-w-xs"
              aria-label="Buscar eventos"
            />
            <div className="flex flex-wrap gap-2">
              <select
                value={filtro}
                onChange={(e) => setFiltro(e.target.value as FiltroEstado)}
                aria-label="Filtrar eventos"
                className="h-10 rounded-lg border border-border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="todos">Todos</option>
                <option value="publicados">Publicados</option>
                <option value="borrador">Borrador</option>
                <option value="proximos">Proximos</option>
                <option value="pasados">Pasados</option>
              </select>
              <select
                value={orden}
                onChange={(e) => setOrden(e.target.value as Orden)}
                aria-label="Ordenar eventos"
                className="h-10 rounded-lg border border-border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="fecha-asc">Fecha (antes primero)</option>
                <option value="fecha-desc">Fecha (despues primero)</option>
                <option value="nombre-asc">Nombre A-Z</option>
                <option value="nombre-desc">Nombre Z-A</option>
              </select>
            </div>
          </div>

          {filtrados.length === 0 ? (
            <EmptyState
              icon={PartyPopper}
              title="Sin resultados"
              description="Prueba con otro termino de busqueda o cambia los filtros."
            />
          ) : (
            <div className="overflow-hidden rounded-xl border border-border bg-card">
              <Table>
                <TableHead>
                  <tr>
                    <TableHeaderCell className="w-14">
                      <span className="sr-only">Foto</span>
                    </TableHeaderCell>
                    <TableHeaderCell>Evento</TableHeaderCell>
                    <TableHeaderCell>Cuando</TableHeaderCell>
                    <TableHeaderCell>Lugar</TableHeaderCell>
                    <TableHeaderCell>Estado</TableHeaderCell>
                    <TableHeaderCell>Reservas</TableHeaderCell>
                    <TableHeaderCell className="w-48 text-right">
                      <span className="sr-only">Acciones</span>
                    </TableHeaderCell>
                  </tr>
                </TableHead>
                <TableBody>
                  {filtrados.map((e) => {
                    const pasado = new Date(e.startsAt).getTime() <= ahora;
                    const reservas = reservasPorEvento[e.id] ?? [];
                    return (
                      <TableRow
                        key={e.id}
                        className={cn(pasado && "opacity-70")}
                      >
                        <TableCell>
                          <div className="flex size-10 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted/40">
                            {e.imageUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={e.imageUrl} alt="" className="size-full object-cover" />
                            ) : (
                              <PartyPopper className="size-4 text-muted-foreground" aria-hidden />
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <button
                            type="button"
                            onClick={() => setDetalle(e)}
                            className="text-left font-medium hover:underline"
                          >
                            {e.name}
                          </button>
                          {e.priceNote && (
                            <p className="text-xs text-muted-foreground">{e.priceNote}</p>
                          )}
                        </TableCell>
                        <TableCell className="text-muted-foreground">{e.cuando}</TableCell>
                        <TableCell className="text-muted-foreground">
                          {e.place ? (
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="size-3.5 shrink-0" aria-hidden />
                              <span className="truncate">{e.place}</span>
                            </span>
                          ) : (
                            "—"
                          )}
                        </TableCell>
                        <TableCell>
                          {e.published ? (
                            <Badge variant="success">
                              {pasado ? "Publicado" : "El agente lo cuenta"}
                            </Badge>
                          ) : (
                            <Badge variant="neutral">Borrador</Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          <ResumenEventoBadge reservas={reservas} />
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              loading={pending}
                              onClick={() =>
                                correr(() =>
                                  publicarEventoAction(businessId, e.id, !e.published),
                                )
                              }
                            >
                              {e.published ? "Borrador" : "Publicar"}
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => setModal(e)}>
                              <Pencil aria-hidden />
                              Editar
                            </Button>
                            {borrandoId === e.id ? (
                              <>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setBorrandoId(null)}
                                >
                                  No
                                </Button>
                                <Button
                                  variant="destructive"
                                  size="sm"
                                  loading={pending}
                                  onClick={() =>
                                    correr(() => borrarEventoAction(businessId, e.id))
                                  }
                                >
                                  Si, borrar
                                </Button>
                              </>
                            ) : (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setBorrandoId(e.id)}
                                aria-label={`Borrar ${e.name}`}
                              >
                                <Trash2 aria-hidden />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </>
      )}

      {modal !== null && (
        <Dialog
          title={modal === "nuevo" ? "Nuevo evento" : `Editar: ${modal.name}`}
          description={
            modal === "nuevo"
              ? "Lo que el agente contara cuando alguien pregunte que hay."
              : undefined
          }
          onClose={() => setModal(null)}
          size="lg"
        >
          <EventoForm
            businessId={businessId}
            evento={modal === "nuevo" ? null : modal}
            onDone={() => setModal(null)}
            embebido
          />
        </Dialog>
      )}

      {detalle && (
        <Dialog
          title={detalle.name}
          description={detalle.cuando}
          onClose={() => setDetalle(null)}
          size="lg"
        >
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              {detalle.published ? (
                <Badge variant="success">Publicado</Badge>
              ) : (
                <Badge variant="neutral">Borrador</Badge>
              )}
              {detalle.place && (
                <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                  <MapPin className="size-3.5" aria-hidden />
                  {detalle.place}
                </span>
              )}
              {detalle.priceNote && (
                <span className="text-xs text-muted-foreground">· {detalle.priceNote}</span>
              )}
            </div>
            {(detalle.photos?.length ?? 0) > 1 ? (
              <div className="grid grid-cols-2 gap-2">
                {detalle.photos!.map((f, i) =>
                  f.url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={f.key} src={f.url} alt={`Foto ${i + 1} de ${detalle.name}`} className="aspect-square w-full rounded-lg object-cover" />
                  ) : null,
                )}
              </div>
            ) : (
              detalle.imageUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={detalle.imageUrl} alt="" className="max-h-48 w-full rounded-lg object-cover" />
              )
            )}
            {detalle.details && (
              <p className="whitespace-pre-line text-sm text-muted-foreground">{detalle.details}</p>
            )}
            <EventoOperativo
              evento={detalle}
              reservas={reservasPorEvento[detalle.id] ?? []}
            />
            <div className="flex justify-end gap-2 border-t border-border pt-3">
              <Button variant="outline" onClick={() => setDetalle(null)}>
                Cerrar
              </Button>
              <Button
                onClick={() => {
                  setDetalle(null);
                  setModal(detalle);
                }}
              >
                <Pencil aria-hidden />
                Editar
              </Button>
            </div>
          </div>
        </Dialog>
      )}
    </div>
  );
}

/** "2026-03-14T19:00" en la hora de Colombia, que es lo que espera datetime-local. */
function paraElInput(iso: string): string {
  const d = new Date(iso);
  const bogota = new Date(d.getTime() - 5 * 60 * 60 * 1000);
  return bogota.toISOString().slice(0, 16);
}

/**
 * @param embebido dentro de un Dialog: sin marco ni cabecera propia.
 */
export function EventoForm({
  businessId,
  evento,
  onDone,
  embebido = false,
}: {
  businessId: string;
  evento: Evento | null;
  onDone: () => void;
  embebido?: boolean;
}) {
  const action = guardarEventoAction.bind(null, businessId, evento?.id ?? null);
  const [state, formAction, pending] = useActionState(action, inicial);

  useEffect(() => {
    if (state.guardadoAt) {
      toast(evento ? "Evento guardado." : "Evento creado. El agente ya lo puede contar.");
      onDone();
    }
    // onDone cambia de identidad en cada render del padre; lo que interesa es el guardado.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.guardadoAt]);

  const errores = state.fieldErrors ?? {};
  // Controlado para avisar mientras se escribe si se cuela un precio. Un
  // evento viejo con plata en este campo lo muestra al abrirlo.
  const [condicion, setCondicion] = useState(evento?.priceNote ?? "");

  return (
    <form
      action={formAction}
      className={cn("space-y-4", !embebido && "rounded-2xl border border-border bg-card p-5")}
    >
      {!embebido && (
        <div className="flex items-center justify-between">
          <h2 className="font-medium">{evento ? "Editar evento" : "Nuevo evento"}</h2>
          <Button type="button" variant="ghost" size="icon" onClick={onDone} aria-label="Cerrar">
            <X aria-hidden />
          </Button>
        </div>
      )}

      {state.error && <Alert variant="error">{state.error}</Alert>}

      <Campo label="Nombre" htmlFor="name" error={errores.name}>
        <Input id="name" name="name" defaultValue={evento?.name ?? ""} placeholder="Taller de barismo" maxLength={200} />
      </Campo>

      <div className="grid gap-4 sm:grid-cols-2">
        <Campo label="Fecha y hora de inicio" htmlFor="startsAt" error={errores.startsAt} hint="En la hora de Colombia.">
          <Input
            id="startsAt"
            name="startsAt"
            type="datetime-local"
            defaultValue={evento ? paraElInput(evento.startsAt) : ""}
          />
        </Campo>
        <Campo label="Fin (opcional)" htmlFor="endsAt" hint="Si dura mas de un momento.">
          <Input
            id="endsAt"
            name="endsAt"
            type="datetime-local"
            defaultValue={evento?.endsAt ? paraElInput(evento.endsAt) : ""}
          />
        </Campo>
      </div>

      <Campo label="Lugar" htmlFor="place" hint="Opcional.">
        <Input id="place" name="place" defaultValue={evento?.place ?? ""} placeholder="Sede centro, salon 2" maxLength={200} />
      </Campo>

      <Campo
        label="Condición de entrada"
        htmlFor="priceNote"
        hint="Requisitos o instrucciones para entrar. Sin precios: el precio va en Cover."
        error={errores.priceNote ?? (tienePrecio(condicion) ? SIN_PRECIOS : undefined)}
      >
        <textarea
          id="priceNote"
          name="priceNote"
          value={condicion}
          onChange={(e) => setCondicion(e.target.value)}
          rows={2}
          maxLength={200}
          placeholder="No se toman reservas y es obligatorio asistir disfrazado."
          aria-invalid={tienePrecio(condicion) || undefined}
          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm shadow-none"
        />
      </Campo>

      <div className="space-y-4 rounded-xl border border-border bg-muted/30 p-4">
        <p className="text-sm font-medium">Atencion ese dia</p>
        <p className="text-xs text-muted-foreground">
          Lo que el agente aplica en vez de las reglas generales. Sin esto, el
          evento solo se cuenta.
        </p>

        <Campo label="Condicion de atencion" htmlFor="attendanceCondition">
          <select
            id="attendanceCondition"
            name="attendanceCondition"
            defaultValue={evento?.attendanceCondition ?? ""}
            className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="">Sin condicion especial</option>
            {CONDICIONES.map((c) => (
              <option key={c} value={c}>
                {EVENT_ATTENDANCE_LABEL[c]}
              </option>
            ))}
          </select>
        </Campo>

        <Campo
          label="Instruccion para el agente"
          htmlFor="agentInstruction"
          hint='Ej.: "Reservas solo antes de las 7 pm. Despues, orden de llegada."'
        >
          <textarea
            id="agentInstruction"
            name="agentInstruction"
            defaultValue={evento?.agentInstruction ?? ""}
            rows={3}
            maxLength={4000}
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm shadow-none"
          />
        </Campo>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              name="allowsReservations"
              defaultChecked={evento?.allowsReservations ?? true}
              className="size-4 rounded border-border"
            />
            Permite reservas
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              name="coverRequired"
              defaultChecked={evento?.coverRequired ?? false}
              className="size-4 rounded border-border"
            />
            Tiene cover
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              name="boxesAvailable"
              defaultChecked={evento?.boxesAvailable ?? false}
              className="size-4 rounded border-border"
            />
            Tiene palcos
          </label>
        </div>

        <Campo label="Cover (precio de entrada)" htmlFor="coverNote" hint="El precio de la entrada general: es el que dice el agente.">
          <Input
            id="coverNote"
            name="coverNote"
            defaultValue={evento?.coverNote ?? ""}
            placeholder="$30.000"
            maxLength={200}
          />
        </Campo>

        <Campo
          label="Palcos (precio y capacidad)"
          htmlFor="boxesNote"
          hint="La otra forma de entrar. El agente lo ofrece tal cual, aparte del cover."
        >
          <Input
            id="boxesNote"
            name="boxesNote"
            defaultValue={evento?.boxesNote ?? ""}
            placeholder="Palco para 8 personas: $400.000 consumibles"
            maxLength={300}
          />
        </Campo>
      </div>

      <Campo label="Lo que hay que saber" htmlFor="details" hint="Lo que el agente le cuenta a quien pregunte: edades, que llevar, si hay parqueadero.">
        <textarea
          id="details"
          name="details"
          defaultValue={evento?.details ?? ""}
          rows={4}
          maxLength={4000}
          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm shadow-none"
        />
      </Campo>

      <div className="space-y-2">
        <span className="text-sm font-medium leading-none">
          Fotos <span className="font-normal text-muted-foreground">(de 1 a 4; la primera es el afiche)</span>
        </span>
        <GaleriaDeFotos
          existentes={
            evento?.photos?.length
              ? evento.photos
              : evento?.imageKey
                ? [{ key: evento.imageKey, url: evento.imageUrl ?? null }]
                : []
          }
          max={4}
          que={{ singular: "Un evento", de: "del evento" }}
        />
        {errores.foto && <p className="text-xs text-destructive">{errores.foto}</p>}
      </div>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" onClick={onDone}>
          Cancelar
        </Button>
        <Button type="submit" loading={pending}>
          {evento ? "Guardar" : "Crear evento"}
        </Button>
      </div>
    </form>
  );
}

function Campo({
  label,
  htmlFor,
  hint,
  error,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="text-sm font-medium leading-none">
        {label}
      </label>
      {children}
      {error ? (
        <p className="text-xs text-destructive">{error}</p>
      ) : hint ? (
        <p className="text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

