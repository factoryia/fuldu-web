"use client";

import { useState, useTransition, type FormEvent } from "react";

import { revisarMensualAction, saveMensualAction } from "@/lib/actions/programacion";
import { DIAS, hora, NOMBRES_DE_DIAS } from "@/lib/programacion";
import { toast } from "@/lib/toast";
import { Revision, useRevision } from "@/components/flota/revision";
import { OpcionesDeVehiculo } from "@/components/flota/servicio-form";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SelectNative } from "@/components/ui/select-native";
import type { AsignacionMensual, OpcionesDeServicio } from "@/types";

export const cuantosServicios = (n: number) => (n === 1 ? "un servicio" : `${n} servicios`);

/** Un vehiculo fijo para un contrato todo un mes. Al guardar se crean los servicios de cada dia. */
export function MensualForm({
  businessId,
  asignacion,
  opciones,
  mes,
  hoy,
  onCerrar,
}: {
  businessId: string;
  asignacion: AsignacionMensual | null;
  opciones: OpcionesDeServicio;
  /** El que se esta mirando: su primer dia. */
  mes: string;
  hoy: string;
  onCerrar: () => void;
}) {
  const antes = {
    contratoId: asignacion?.contratoId ?? "",
    vehiculoId: asignacion?.vehiculoId ?? "",
    conductorId: asignacion?.conductorId ?? "",
    mes: asignacion?.mes ?? mes,
    dias: asignacion?.dias ?? [1, 2, 3, 4, 5],
    horaSalida: asignacion ? hora(asignacion.horaSalida) : "08:00",
    horaFin: asignacion?.horaFin ? hora(asignacion.horaFin) : "",
    sinFestivos: asignacion?.sinFestivos ?? true,
    notas: asignacion?.notas ?? "",
  };
  const [campos, setCampos] = useState(antes);
  const [error, setError] = useState<string | null>(null);
  const [guardando, startTransition] = useTransition();
  const cambiar = (d: Partial<typeof antes>) => setCampos((x) => ({ ...x, ...d }));

  const { notas, ...aRevisar } = campos;
  const datos = {
    ...aRevisar,
    conductorId: campos.conductorId || null,
    horaFin: campos.horaFin || null,
    notas: notas.trim() || null,
    acepta: false,
  };
  const listo = campos.contratoId && campos.vehiculoId && campos.dias.length > 0 && campos.horaSalida && campos.horaSalida !== campos.horaFin;
  const revision = useRevision(listo ? JSON.stringify(aRevisar) : null, () => revisarMensualAction(businessId, asignacion?.id ?? null, datos));
  const contrato = opciones.contratos.find((c) => c.id === campos.contratoId);

  function guardar(e: FormEvent) {
    e.preventDefault();
    if (campos.dias.length === 0) return setError("Elige al menos un día de la semana.");
    if (campos.horaSalida === campos.horaFin) return setError("La hora de fin no puede ser la misma de salida.");
    setError(null);
    startTransition(async () => {
      const r = await saveMensualAction(businessId, asignacion?.id ?? null, { ...datos, acepta: revision.acepta });
      if (!r.ok) return setError(r.message);
      const n = r.datos.servicios;
      toast(n > 0 ? `Asignación guardada: se ${n === 1 ? "generó" : "generaron"} ${cuantosServicios(n)}.` : "Asignación guardada.");
      onCerrar();
    });
  }

  return (
    <Dialog
      title={asignacion ? "Editar asignación mensual" : "Nueva asignación mensual"}
      description="Se crea un servicio por cada día elegido, de hoy al fin del mes, con la ruta del contrato."
      onClose={onCerrar}
      size="lg"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" type="button" onClick={onCerrar}>
            Cancelar
          </Button>
          <Button
            type="submit"
            form="flota-mensual"
            loading={guardando}
            disabled={revision.bloqueada || (revision.advierte && !revision.acepta)}
          >
            {asignacion ? "Guardar cambios" : "Asignar"}
          </Button>
        </div>
      }
    >
      <form id="flota-mensual" onSubmit={guardar} aria-label="Asignación mensual" className="grid gap-4 sm:grid-cols-2">
        {error && (
          <Alert variant="error" className="sm:col-span-2">
            {error}
          </Alert>
        )}
        {asignacion && (
          <Alert className="sm:col-span-2">Los servicios que no han empezado se ponen al día. Lo que cambiaste a mano en alguno se respeta.</Alert>
        )}
        <Field label="Contrato *" htmlFor="men-contrato">
          <SelectNative required disabled={!!asignacion} value={campos.contratoId} onChange={(e) => cambiar({ contratoId: e.target.value })}>
            <option value="">Selecciona un contrato</option>
            {asignacion && !contrato && <option value={asignacion.contratoId}>Contrato que ya no está activo</option>}
            {opciones.contratos.map((c) => (
              <option key={c.id} value={c.id}>
                {c.numero} · {c.cliente}
              </option>
            ))}
          </SelectNative>
        </Field>
        <Field label="Mes *" htmlFor="men-mes">
          <Input
            className="h-10"
            type="month"
            required
            disabled={!!asignacion}
            min={hoy.slice(0, 7)}
            value={campos.mes.slice(0, 7)}
            onChange={(e) => e.target.value && cambiar({ mes: `${e.target.value}-01` })}
          />
        </Field>
        <Field label="Vehículo *" htmlFor="men-vehiculo">
          <SelectNative required value={campos.vehiculoId} onChange={(e) => cambiar({ vehiculoId: e.target.value })}>
            <option value="">Selecciona un vehículo</option>
            {asignacion && !opciones.vehiculos.some((v) => v.id === asignacion.vehiculoId) && (
              <option value={asignacion.vehiculoId}>Vehículo que ya no está disponible</option>
            )}
            <OpcionesDeVehiculo vehiculos={opciones.vehiculos} delContrato={contrato?.vehiculos ?? []} />
          </SelectNative>
        </Field>
        <Field label="Conductor" htmlFor="men-conductor" hint="Vacío si se asigna día a día.">
          <SelectNative value={campos.conductorId} onChange={(e) => cambiar({ conductorId: e.target.value })}>
            <option value="">Sin conductor fijo</option>
            {asignacion?.conductorId && !opciones.conductores.some((c) => c.id === asignacion.conductorId) && (
              <option value={asignacion.conductorId}>Conductor que ya no está activo</option>
            )}
            {opciones.conductores.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre} · {c.documento}
              </option>
            ))}
          </SelectNative>
        </Field>
        <fieldset className="sm:col-span-2">
          <legend className="mb-1.5 text-sm font-medium">Días de servicio *</legend>
          <div className="grid max-w-sm grid-cols-7 gap-1.5">
            {DIAS.map((letra, i) => {
              const dia = i + 1;
              const puesto = campos.dias.includes(dia);
              return (
                <button
                  key={dia}
                  type="button"
                  aria-label={NOMBRES_DE_DIAS[i]}
                  aria-pressed={puesto}
                  onClick={() => cambiar({ dias: puesto ? campos.dias.filter((d) => d !== dia) : [...campos.dias, dia].sort() })}
                  className="h-10 rounded-lg border border-border text-sm font-medium transition-colors hover:bg-accent aria-pressed:border-transparent aria-pressed:bg-primary aria-pressed:text-primary-foreground"
                >
                  {letra}
                </button>
              );
            })}
          </div>
          <label className="mt-3 flex cursor-pointer items-center gap-2 text-sm">
            <Checkbox checked={campos.sinFestivos} onChange={(e) => cambiar({ sinFestivos: e.target.checked })} />
            Excluir festivos colombianos
          </label>
        </fieldset>
        <Field label="Hora de salida *" htmlFor="men-salida">
          <Input className="h-10" type="time" required value={campos.horaSalida} onChange={(e) => cambiar({ horaSalida: e.target.value })} />
        </Field>
        <Field label="Hora de fin" htmlFor="men-fin">
          <Input className="h-10" type="time" value={campos.horaFin} onChange={(e) => cambiar({ horaFin: e.target.value })} />
        </Field>
        <Field label="Observaciones" htmlFor="men-notas" className="sm:col-span-2">
          <textarea rows={2} maxLength={1000} value={notas} onChange={(e) => cambiar({ notas: e.target.value })} className="admin-control h-auto w-full py-2" />
        </Field>
        <div className="sm:col-span-2">
          <Revision revision={revision} exige />
        </div>
      </form>
    </Dialog>
  );
}
