"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { CalendarOff, Trash2 } from "lucide-react";

import {
  bloquearAction,
  desbloquearAction,
  guardarSemanaAction,
  type HorarioState,
} from "@/lib/actions/horario";
import { cn } from "@/lib/utils";
import { toast } from "@/lib/toast";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { BloqueoDeFecha, HorarioDelNegocio } from "@/types";

const inicial: HorarioState = {};

const DIAS = [
  { id: "MONDAY", label: "Lunes" },
  { id: "TUESDAY", label: "Martes" },
  { id: "WEDNESDAY", label: "Miercoles" },
  { id: "THURSDAY", label: "Jueves" },
  { id: "FRIDAY", label: "Viernes" },
  { id: "SATURDAY", label: "Sabado" },
  { id: "SUNDAY", label: "Domingo" },
] as const;

const ENTRE_SEMANA = ["TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY"] as const;

const horaClass = "h-9 w-[6.75rem] shadow-none tabular-nums";

/**
 * El horario de atencion del negocio.
 *
 * Vive dentro del Dialog de Reservas: sin max-width propio ni otra card con
 * el mismo titulo. El Dialog ya aporta marco, titulo y descripcion; aqui solo
 * van los dias, el guardado y los bloqueos.
 *
 * Es la unica pantalla del producto donde un descuido no se ve aqui sino en un
 * cliente que no pudo reservar: el agente rechaza las citas que caigan fuera.
 */
export function HorarioForm({
  businessId,
  horario,
  puede = { semana: true, bloquear: true, quitar: true },
}: {
  businessId: string;
  horario: HorarioDelNegocio;
  /** PUT, POST y DELETE de HORARIO (permisos v2): la semana, bloquear un dia y quitar un bloqueo. */
  puede?: { semana: boolean; bloquear: boolean; quitar: boolean };
}) {
  const [semana, guardarSemana, guardando] = useActionState(
    guardarSemanaAction.bind(null, businessId),
    inicial,
  );
  const [bloqueo, bloquear, bloqueando] = useActionState(
    bloquearAction.bind(null, businessId),
    inicial,
  );
  const [pendiente, startTransition] = useTransition();

  // En estado y no como campos sueltos: React 19 vacia los no controlados al
  // terminar una accion de formulario, y aqui eso borraria el horario entero
  // delante de quien lo acaba de escribir.
  const [dias, setDias] = useState<
    Record<string, { abierto: boolean; abre: string; cierra: string }>
  >(() => {
    const base: Record<string, { abierto: boolean; abre: string; cierra: string }> = {};
    for (const { id } of DIAS) {
      const puesto = horario.semana.find((d) => d.dia === id);
      base[id] = {
        abierto: Boolean(puesto),
        // Una jornada normal por defecto, no 00:00: quien marca un dia quiere
        // ponerle horas, no descubrir que marco cero minutos.
        abre: puesto?.abre.slice(0, 5) ?? "08:00",
        cierra: puesto?.cierra.slice(0, 5) ?? "18:00",
      };
    }
    return base;
  });

  useEffect(() => {
    if (semana.error) toast.error(semana.error);
    else if (semana.guardadoAt) toast.success("Horario guardado.");
  }, [semana]);

  useEffect(() => {
    if (bloqueo.error) toast.error(bloqueo.error);
    else if (bloqueo.guardadoAt) toast.success("Fecha bloqueada.");
  }, [bloqueo]);

  const abiertos = DIAS.filter(({ id }) => dias[id].abierto).length;
  const lunes = dias.MONDAY;

  function copiarLunesAEntreSemana() {
    if (!lunes.abierto) return;
    setDias((p) => {
      const next = { ...p };
      for (const id of ENTRE_SEMANA) {
        next[id] = { abierto: true, abre: p.MONDAY.abre, cierra: p.MONDAY.cierra };
      }
      return next;
    });
  }

  return (
    <div className="w-full space-y-5">
      {horario.sinConfigurar && (
        <Alert variant="warning">
          Todavia no hay horario: <strong>se acepta cualquier hora</strong>. En cuanto
          marques un dia y lo guardes, el agente empezara a rechazar lo que caiga fuera.
        </Alert>
      )}

      <form action={guardarSemana} className="overflow-hidden rounded-xl border border-border">
        {/* Sin permiso la semana se ve pero no se cambia: el fieldset apaga todo lo de adentro. */}
        <fieldset disabled={!puede.semana} className="contents">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2.5">
          <p className="text-xs text-muted-foreground">
            Un dia sin marcar queda cerrado.
          </p>
          {lunes.abierto && (
            <button
              type="button"
              onClick={copiarLunesAEntreSemana}
              className="text-xs font-medium text-primary transition-colors hover:text-primary/80"
            >
              Copiar lunes a mar–vie
            </button>
          )}
        </div>

        <ul className="divide-y divide-border">
          {DIAS.map(({ id, label }) => {
            const d = dias[id];
            return (
              <li
                key={id}
                className="flex items-center justify-between gap-3 px-4 py-2.5"
              >
                <label className="flex min-w-0 cursor-pointer items-center gap-3">
                  <input
                    type="checkbox"
                    name={`abierto-${id}`}
                    checked={d.abierto}
                    onChange={(e) =>
                      setDias((p) => ({
                        ...p,
                        [id]: { ...p[id], abierto: e.target.checked },
                      }))
                    }
                    className="size-4 shrink-0 rounded border-input accent-[var(--primary)]"
                  />
                  <span
                    className={cn(
                      "text-sm",
                      d.abierto ? "font-medium" : "text-muted-foreground",
                    )}
                  >
                    {label}
                  </span>
                </label>

                {d.abierto ? (
                  <div className="flex shrink-0 items-center gap-2">
                    <label className="sr-only" htmlFor={`abre-${id}`}>
                      Abre el {label}
                    </label>
                    <Input
                      id={`abre-${id}`}
                      type="time"
                      name={`abre-${id}`}
                      value={d.abre}
                      onChange={(e) =>
                        setDias((p) => ({
                          ...p,
                          [id]: { ...p[id], abre: e.target.value },
                        }))
                      }
                      className={horaClass}
                    />
                    <span className="text-xs text-muted-foreground">a</span>
                    <label className="sr-only" htmlFor={`cierra-${id}`}>
                      Cierra el {label}
                    </label>
                    <Input
                      id={`cierra-${id}`}
                      type="time"
                      name={`cierra-${id}`}
                      value={d.cierra}
                      onChange={(e) =>
                        setDias((p) => ({
                          ...p,
                          [id]: { ...p[id], cierra: e.target.value },
                        }))
                      }
                      className={horaClass}
                    />
                  </div>
                ) : (
                  <span className="shrink-0 text-sm text-muted-foreground">Cerrado</span>
                )}
              </li>
            );
          })}
        </ul>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-muted/40 px-4 py-3">
          <p className="text-xs text-muted-foreground">
            {abiertos === 0
              ? "Sin ningun dia abierto no se podra agendar nada."
              : `${abiertos} ${abiertos === 1 ? "dia abierto" : "dias abiertos"}.`}
          </p>
          <Button type="submit" loading={guardando}>
            Guardar horario
          </Button>
        </div>
        </fieldset>
      </form>

      <section className="overflow-hidden rounded-xl border border-border">
        <header className="border-b border-border px-4 py-3">
          <h3 className="flex items-center gap-2 text-sm font-medium">
            <CalendarOff className="size-4 text-muted-foreground" aria-hidden />
            Dias cerrados
          </h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Festivos, vacaciones o un dia suelto. Manda sobre el horario de arriba.
          </p>
        </header>

        <form
          action={bloquear}
          className="grid gap-3 border-b border-border px-4 py-3 sm:grid-cols-[10.5rem_minmax(0,1fr)_minmax(0,1.2fr)_auto] sm:items-end"
        >
          <fieldset disabled={!puede.bloquear} className="contents">
          <label className="space-y-1.5">
            <span className="block text-xs text-muted-foreground">Fecha</span>
            <Input type="date" name="fecha" required className="h-9 shadow-none" />
          </label>
          <label className="space-y-1.5">
            <span className="block text-xs text-muted-foreground">Que pasa ese dia</span>
            <select
              name="tipo"
              className="flex h-9 w-full rounded-lg border border-input bg-background px-3 text-sm shadow-none outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
            >
              <option value="CLOSED">Cerrado</option>
              <option value="NO_BOOKINGS">Abierto, pero sin reservas</option>
            </select>
          </label>
          <label className="space-y-1.5">
            <span className="block text-xs text-muted-foreground">Motivo (opcional)</span>
            <Input
              name="motivo"
              placeholder="Festivo, inventario..."
              className="h-9 shadow-none"
            />
          </label>
          <Button type="submit" variant="outline" loading={bloqueando}>
            Bloquear
          </Button>
          </fieldset>
        </form>

        {horario.bloqueos.length === 0 ? (
          <p className="px-4 py-6 text-sm text-muted-foreground">
            Ningun dia bloqueado.
          </p>
        ) : (
          <ul>
            {horario.bloqueos.map((b, i) => (
              <Bloqueo
                key={b.fecha}
                bloqueo={b}
                primero={i === 0}
                pendiente={pendiente || !puede.quitar}
                onQuitar={() =>
                  startTransition(async () => {
                    const r = await desbloquearAction(businessId, b.fecha);
                    if (r.error) toast.error(r.error);
                    else toast.success("Bloqueo quitado.");
                  })
                }
              />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Bloqueo({
  bloqueo,
  primero,
  pendiente,
  onQuitar,
}: {
  bloqueo: BloqueoDeFecha;
  primero: boolean;
  pendiente: boolean;
  onQuitar: () => void;
}) {
  return (
    <li
      className={cn(
        "flex items-center justify-between gap-3 px-4 py-3",
        !primero && "border-t border-border",
      )}
    >
      <div className="min-w-0">
        <p className="text-sm font-medium">
          {new Date(`${bloqueo.fecha}T12:00:00`).toLocaleDateString("es-CO", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric",
            timeZone: "America/Bogota",
          })}
        </p>
        <p className="text-xs text-muted-foreground">
          {bloqueo.tipo === "CLOSED" ? "Cerrado" : "Abierto, pero sin reservas"}
          {bloqueo.motivo ? ` · ${bloqueo.motivo}` : ""}
        </p>
      </div>
      <Button variant="ghost" size="sm" disabled={pendiente} onClick={onQuitar}>
        <Trash2 aria-hidden />
        Quitar
      </Button>
    </li>
  );
}
