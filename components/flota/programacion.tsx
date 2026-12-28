"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { CalendarRange, CheckCircle2, CircleX, Clock, MapPin, Pencil, Plus } from "lucide-react";

import { cancelarServicioAction } from "@/lib/actions/programacion";
import { confirmar } from "@/lib/confirmar";
import { AVANCE, ESTADO_SERVICIO, fechaLarga, horario, lugar, pasoDe } from "@/lib/programacion";
import { TotalesDeFlota } from "@/components/flota/lista-paginada";
import { ServicioForm } from "@/components/flota/servicio-form";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { SelectNative } from "@/components/ui/select-native";
import type { AsignacionMensual, OpcionesDeServicio, Servicio } from "@/types";

/** Los servicios de unos dias, agrupados por dia: que sale, a que hora, con que vehiculo y quien maneja. */
export function ProgramacionDeFlota({
  businessId,
  servicios,
  opciones,
  mensuales,
  desde,
  hasta,
  hoy,
  puede,
}: {
  businessId: string;
  /** Por fecha y hora de salida. */
  servicios: readonly Servicio[];
  opciones: OpcionesDeServicio;
  mensuales: readonly AsignacionMensual[];
  desde: string;
  hasta: string;
  hoy: string;
  puede: { crear: boolean; editar: boolean };
}) {
  const [estado, setEstado] = useState("");
  const [contrato, setContrato] = useState("");
  const [editando, setEditando] = useState<Servicio | "nuevo" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ocupado, startTransition] = useTransition();

  const cuantos = (e: Servicio["estado"]) => servicios.filter((s) => s.estado === e).length;
  const visibles = servicios.filter((s) => (!estado || s.estado === estado) && (!contrato || s.contratoId === contrato));
  const dias = [...new Set(visibles.map((s) => s.fecha))];
  // Tambien los contratos que ya vencieron, si tienen servicios en estos dias.
  const contratos = new Map([
    ...opciones.contratos.map((c) => [c.id, `${c.numero} · ${c.cliente}`] as const),
    ...servicios.map((s) => [s.contratoId, `${s.contrato} · ${s.cliente}`] as const),
  ]);

  async function cancelar(s: Servicio) {
    if (
      !(await confirmar({
        titulo: `Cancelar el servicio ${s.numero}`,
        detalle: `${fechaLarga(s.fecha)}, ${horario(s)}. Queda en la lista como cancelado y no se puede reactivar.`,
        accion: "Cancelar servicio",
        peligro: true,
      }))
    ) {
      return;
    }
    setError(null);
    startTransition(async () => {
      const r = await cancelarServicioAction(businessId, s.id);
      if (!r.ok) setError(r.message);
    });
  }

  const nuevo = puede.crear && (
    <Button className="h-10" onClick={() => setEditando("nuevo")}>
      <Plus aria-hidden />
      Planificar servicio
    </Button>
  );
  return (
    <section aria-label="Programación de servicios">
      <TotalesDeFlota
        totales={[
          ["Planificados", cuantos("PLANIFICADO")],
          ["Asignados", cuantos("ASIGNADO")],
          ["Hoy", servicios.filter((s) => s.fecha === hoy && ["PLANIFICADO", "ASIGNADO", "EN_CURSO"].includes(s.estado)).length],
        ]}
      />
      <div className="mb-4 flex flex-col gap-2 lg:flex-row lg:items-end">
        {/* La clave: al volver atras en el navegador, las fechas escritas son las de la lista. */}
        <form key={`${desde}|${hasta}`} method="get" className="flex items-end gap-2">
          <label className="min-w-0 flex-1 text-xs text-muted-foreground">
            Desde
            <Input className="mt-1 h-10" type="date" name="desde" required defaultValue={desde} />
          </label>
          <label className="min-w-0 flex-1 text-xs text-muted-foreground">
            Hasta
            <Input className="mt-1 h-10" type="date" name="hasta" required defaultValue={hasta} />
          </label>
          <Button className="h-10" variant="outline" type="submit">
            Ver
          </Button>
        </form>
        <SelectNative aria-label="Estado" className="lg:w-44" value={estado} onChange={(e) => setEstado(e.target.value)}>
          <option value="">Todos los estados</option>
          {Object.entries(ESTADO_SERVICIO).map(([valor, { label }]) => (
            <option key={valor} value={valor}>
              {label}
            </option>
          ))}
        </SelectNative>
        <SelectNative aria-label="Contrato" className="min-w-0 lg:flex-1" value={contrato} onChange={(e) => setContrato(e.target.value)}>
          <option value="">Todos los contratos</option>
          {[...contratos].map(([id, nombre]) => (
            <option key={id} value={id}>
              {nombre}
            </option>
          ))}
        </SelectNative>
        {nuevo}
      </div>
      {error && (
        <Alert variant="error" className="mb-4">
          {error}
        </Alert>
      )}
      {visibles.length === 0 ? (
        <EmptyState
          icon={CalendarRange}
          title={servicios.length ? "Nada coincide con los filtros" : "No hay servicios planificados en estos días"}
          description={servicios.length ? "Prueba con otro estado u otro contrato." : "Planifica uno, o asigna un vehículo por todo el mes."}
          action={servicios.length ? undefined : nuevo}
        />
      ) : (
        <div className="space-y-6">
          {dias.map((dia) => (
            <section key={dia} aria-label={fechaLarga(dia)}>
              <h2 className="mb-2 text-sm font-semibold first-letter:uppercase">
                {fechaLarga(dia)}
                {dia === hoy && <span className="ml-2 font-normal text-muted-foreground">Hoy</span>}
              </h2>
              <ul className="divide-y divide-border rounded-xl border border-border bg-card">
                {visibles.filter((s) => s.fecha === dia).map((s) => (
                  <Fila
                    key={s.id}
                    servicio={s}
                    hoy={hoy}
                    ocupado={ocupado}
                    onEditar={puede.editar ? () => setEditando(s) : undefined}
                    onCancelar={puede.editar ? () => cancelar(s) : undefined}
                  />
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
      {editando && (
        <ServicioForm
          businessId={businessId}
          servicio={editando === "nuevo" ? null : editando}
          opciones={opciones}
          mensuales={mensuales}
          hoy={hoy}
          onCerrar={() => setEditando(null)}
        />
      )}
    </section>
  );
}

function Fila({
  servicio: s,
  hoy,
  ocupado,
  onEditar,
  onCancelar,
}: {
  servicio: Servicio;
  hoy: string;
  ocupado: boolean;
  onEditar?: () => void;
  onCancelar?: () => void;
}) {
  const avance = AVANCE[pasoDe(s, hoy)];
  const abierto = s.estado !== "COMPLETADO" && s.estado !== "CANCELADO";
  return (
    <li className="grid gap-x-4 gap-y-2 px-4 py-3 text-sm md:grid-cols-[13rem_1fr_1fr_auto] md:items-center">
      <div>
        <Link href={`/flota/servicios/${s.id}`} className="font-semibold tabular-nums hover:underline">
          {s.numero}
        </Link>
        <div className="mt-1 flex flex-wrap gap-1.5">
          <Badge variant={ESTADO_SERVICIO[s.estado].variant}>{ESTADO_SERVICIO[s.estado].label}</Badge>
          {s.mensualId && (
            <Badge title="Salió de una asignación mensual">
              <CalendarRange className="size-3" aria-hidden />
              Mensual
            </Badge>
          )}
          {s.cierre && (
            <Badge variant="success">
              <CheckCircle2 className="size-3" aria-hidden />
              Confirmado
            </Badge>
          )}
        </div>
      </div>
      <div className="min-w-0 space-y-1">
        <p className="flex items-center gap-1.5 tabular-nums">
          <Clock className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
          {horario(s)}
        </p>
        <p
          className="flex items-center gap-1.5"
          title={`${lugar(s.origen, s.origenDireccion)} → ${lugar(s.destino, s.destinoDireccion)}`}
        >
          <MapPin className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
          <span className="truncate">
            {s.origen} → {s.destino}
          </span>
        </p>
        <p className="truncate text-muted-foreground">
          {s.contrato} · {s.cliente}
        </p>
      </div>
      <div className="min-w-0 space-y-1">
        <p className={s.vehiculo ? "font-medium" : "text-destructive"}>{s.vehiculo?.placa ?? "Sin vehículo"}</p>
        <p className="flex flex-wrap items-center gap-1.5">
          <span className={s.conductor ? "" : "text-muted-foreground"}>{s.conductor?.nombre ?? "Sin conductor"}</span>
          {avance && <Badge variant={avance.variant}>{avance.label}</Badge>}
        </p>
        {s.pasajeros != null && (
          <p className="text-muted-foreground">
            {s.pasajeros} {s.pasajeros === 1 ? "pasajero" : "pasajeros"}
          </p>
        )}
      </div>
      {onEditar && (
        <div className="flex md:w-16 md:justify-end">
          {abierto && (
            <>
              <Button size="icon" variant="ghost" className="size-8 text-muted-foreground" aria-label={`Editar ${s.numero}`} onClick={onEditar}>
                <Pencil aria-hidden />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                className="size-8 text-muted-foreground"
                title="Cancelar servicio"
                aria-label={`Cancelar ${s.numero}`}
                disabled={ocupado}
                onClick={onCancelar}
              >
                <CircleX aria-hidden />
              </Button>
            </>
          )}
        </div>
      )}
    </li>
  );
}
