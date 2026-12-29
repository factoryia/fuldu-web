"use client";

import { useState, useTransition, type FormEvent } from "react";
import { CalendarRange } from "lucide-react";

import { revisarServicioAction, saveServicioAction } from "@/lib/actions/programacion";
import { camposDe, fechaCorta, TIPO_CONTRATO } from "@/lib/flota";
import { hora, vehiculoCorto } from "@/lib/programacion";
import { Revision, useRevision } from "@/components/flota/revision";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SelectNative } from "@/components/ui/select-native";
import type { AsignacionMensual, ContratoDeServicio, OpcionesDeServicio, Servicio } from "@/types";

const AREA = "admin-control h-auto w-full py-2";

const Seccion = ({ titulo, children }: { titulo: string; children: React.ReactNode }) => (
  <fieldset className="grid gap-4 sm:grid-cols-2">
    <legend className="mb-3 text-sm font-semibold">{titulo}</legend>
    {children}
  </fieldset>
);

/** Lo de la lista, y lo que el servicio ya tenia aunque hoy no se pueda elegir: corregirlo no obliga a cambiarlo. */
const conElSuyo = <T extends { id: string }>(lista: readonly T[], suyo: T | null | undefined) =>
  suyo && !lista.some((x) => x.id === suyo.id) ? [suyo, ...lista] : lista;

/** Los del contrato primero. */
export function OpcionesDeVehiculo({ vehiculos, delContrato }: { vehiculos: OpcionesDeServicio["vehiculos"]; delContrato: readonly string[] }) {
  const suyos = vehiculos.filter((v) => delContrato.includes(v.id));
  const otros = vehiculos.filter((v) => !delContrato.includes(v.id));
  const opcion = (v: OpcionesDeServicio["vehiculos"][number]) => (
    <option key={v.id} value={v.id}>
      {vehiculoCorto(v)}
    </option>
  );
  if (suyos.length === 0) return otros.map(opcion);
  return (
    <>
      <optgroup label="Vehículos del contrato">{suyos.map(opcion)}</optgroup>
      {otros.length > 0 && <optgroup label="Otros vehículos">{otros.map(opcion)}</optgroup>}
    </>
  );
}

/** Planificar un servicio o cambiar uno. El vehiculo y el conductor pueden quedar para despues. */
export function ServicioForm({
  businessId,
  servicio,
  opciones,
  mensuales,
  hoy,
  onCerrar,
}: {
  businessId: string;
  servicio: Servicio | null;
  opciones: OpcionesDeServicio;
  mensuales: readonly AsignacionMensual[];
  hoy: string;
  onCerrar: () => void;
}) {
  const antes = {
    contratoId: servicio?.contratoId ?? "",
    fecha: servicio?.fecha ?? hoy,
    horaSalida: servicio ? hora(servicio.horaSalida) : "",
    horaFin: servicio?.horaFin ? hora(servicio.horaFin) : "",
    vehiculoId: servicio?.vehiculo?.id ?? "",
    conductorId: servicio?.conductor?.id ?? "",
  };
  const [asignacion, setAsignacion] = useState(antes);
  const [ruta, setRuta] = useState({ origen: servicio?.origen ?? "", destino: servicio?.destino ?? "", ruta: servicio?.ruta ?? "" });
  const [error, setError] = useState<string | null>(null);
  const [guardando, startTransition] = useTransition();

  const { contratoId, fecha, horaSalida, horaFin, vehiculoId, conductorId } = asignacion;
  const contrato = opciones.contratos.find((c) => c.id === contratoId);
  const mensualDe = (contratoDe: string, dia: string) =>
    mensuales.find((m) => m.contratoId === contratoDe && m.mes.slice(0, 7) === dia.slice(0, 7));
  const mensual = servicio ? undefined : mensualDe(contratoId, fecha);
  const empezado = servicio?.estado === "EN_CURSO";
  const cambio = JSON.stringify(asignacion) !== JSON.stringify(antes);

  const datos = { contratoId, fecha, horaSalida, horaFin: horaFin || null, vehiculoId: vehiculoId || null, conductorId: conductorId || null };
  const revision = useRevision(
    contratoId && fecha && horaSalida && horaSalida !== horaFin && (vehiculoId || conductorId) && !empezado ? JSON.stringify(datos) : null,
    () => revisarServicioAction(businessId, servicio?.id ?? null, datos),
  );
  // Sin revisar no se frena: el backend vuelve a mirar al guardar.
  const falta = cambio && (revision.bloqueada || (revision.advierte && !revision.acepta));

  /** Al planificar uno nuevo, el contrato trae su ruta, y su asignacion del mes trae el vehiculo y el conductor. */
  function elegir(d: Partial<typeof antes>) {
    const siguiente = { ...asignacion, ...d };
    if (!servicio && (d.contratoId !== undefined || d.fecha !== undefined)) {
      const nueva = mensualDe(siguiente.contratoId, siguiente.fecha);
      if (nueva && nueva !== mensual) {
        siguiente.vehiculoId = nueva.vehiculoId;
        siguiente.conductorId = nueva.conductorId ?? "";
      }
      const elegido = opciones.contratos.find((c) => c.id === siguiente.contratoId);
      if (d.contratoId !== undefined && elegido) setRuta({ origen: elegido.origen, destino: elegido.destino, ruta: elegido.ruta ?? "" });
    }
    setAsignacion(siguiente);
  }

  function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const campo = camposDe(e.currentTarget);
    if (horaFin && horaFin === horaSalida) return setError("La hora de fin no puede ser la misma de salida.");
    setError(null);
    startTransition(async () => {
      const pasajeros = campo("pasajeros");
      const r = await saveServicioAction(businessId, servicio?.id ?? null, {
        ...datos,
        origen: ruta.origen.trim(),
        destino: ruta.destino.trim(),
        ruta: ruta.ruta.trim() || null,
        origenDireccion: campo("origenDireccion"),
        destinoDireccion: campo("destinoDireccion"),
        pasajeros: pasajeros ? Number(pasajeros) : null,
        pasajerosDescripcion: campo("pasajerosDescripcion"),
        observaciones: campo("observaciones"),
        acepta: revision.acepta,
      });
      if (r.ok) onCerrar();
      else setError(r.message);
    });
  }

  const contratos: readonly Pick<ContratoDeServicio, "id" | "numero" | "cliente">[] = conElSuyo<Pick<ContratoDeServicio, "id" | "numero" | "cliente">>(
    opciones.contratos,
    servicio && { id: servicio.contratoId, numero: servicio.contrato, cliente: servicio.cliente },
  );
  return (
    <Dialog
      title={servicio ? `Editar servicio ${servicio.numero}` : "Planificar servicio"}
      onClose={onCerrar}
      size="lg"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" type="button" onClick={onCerrar}>
            Cancelar
          </Button>
          <Button type="submit" form="flota-servicio" loading={guardando} disabled={falta}>
            {servicio ? "Guardar cambios" : "Planificar servicio"}
          </Button>
        </div>
      }
    >
      <form id="flota-servicio" onSubmit={guardar} aria-label="Servicio" className="space-y-6">
        {error && <Alert variant="error">{error}</Alert>}
        {empezado && <Alert>El servicio ya empezó: se puede corregir la ruta, los pasajeros y las observaciones.</Alert>}
        <Seccion titulo="Contrato y horario">
          <Field label="Contrato *" htmlFor="ser-contrato" className="sm:col-span-2">
            <SelectNative required disabled={empezado} value={contratoId} onChange={(e) => elegir({ contratoId: e.target.value })}>
              <option value="">Selecciona un contrato activo</option>
              {contratos.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.numero} · {c.cliente}
                </option>
              ))}
            </SelectNative>
          </Field>
          {contrato && (
            <dl className="grid gap-x-4 gap-y-1 rounded-xl bg-muted px-4 py-3 text-sm sm:col-span-2 sm:grid-cols-[auto_1fr]">
              {[
                ["Cliente", `${contrato.cliente} · ${contrato.clienteDocumento}`],
                ["Tipo", TIPO_CONTRATO[contrato.tipo]],
                ["Ruta", `${contrato.origen} → ${contrato.destino}`],
                ["Vigencia", `${fechaCorta(contrato.desde)} – ${contrato.hasta ? fechaCorta(contrato.hasta) : "Sin fin"}`],
                ...(contrato.horario ? [["Horario", contrato.horario]] : []),
              ].map(([que, valor]) => (
                <div key={que} className="contents">
                  <dt className="text-muted-foreground">{que}</dt>
                  <dd>{valor}</dd>
                </div>
              ))}
            </dl>
          )}
          <Field label="Fecha *" htmlFor="ser-fecha" className="sm:col-span-2">
            <Input className="h-10" type="date" required disabled={empezado} value={fecha} onChange={(e) => elegir({ fecha: e.target.value })} />
          </Field>
          <Field label="Hora de salida *" htmlFor="ser-salida">
            <Input className="h-10" type="time" required disabled={empezado} value={horaSalida} onChange={(e) => elegir({ horaSalida: e.target.value })} />
          </Field>
          <Field
            label="Hora de fin"
            htmlFor="ser-fin"
            hint={horaFin && horaFin < horaSalida ? "Termina al día siguiente." : "Con ella se avisa si se cruza con otro."}
          >
            <Input className="h-10" type="time" disabled={empezado} value={horaFin} onChange={(e) => elegir({ horaFin: e.target.value })} />
          </Field>
        </Seccion>
        <Seccion titulo="Ruta">
          <Field label="Ciudad de origen *" htmlFor="ser-origen">
            <Input className="h-10" required maxLength={80} value={ruta.origen} onChange={(e) => setRuta({ ...ruta, origen: e.target.value })} />
          </Field>
          <Field label="Dirección de origen" htmlFor="ser-origen-dir">
            <Input className="h-10" name="origenDireccion" maxLength={300} defaultValue={servicio?.origenDireccion ?? ""} />
          </Field>
          <Field label="Ciudad de destino *" htmlFor="ser-destino">
            <Input className="h-10" required maxLength={80} value={ruta.destino} onChange={(e) => setRuta({ ...ruta, destino: e.target.value })} />
          </Field>
          <Field label="Dirección de destino" htmlFor="ser-destino-dir">
            <Input className="h-10" name="destinoDireccion" maxLength={300} defaultValue={servicio?.destinoDireccion ?? ""} />
          </Field>
          <Field label="Descripción de la ruta" htmlFor="ser-ruta" className="sm:col-span-2">
            <textarea rows={2} maxLength={1000} value={ruta.ruta} onChange={(e) => setRuta({ ...ruta, ruta: e.target.value })} className={AREA} />
          </Field>
        </Seccion>
        <Seccion titulo="Pasajeros">
          <Field label="Cantidad" htmlFor="ser-pasajeros">
            <Input className="h-10" name="pasajeros" type="number" inputMode="numeric" min={1} max={100} defaultValue={servicio?.pasajeros ?? ""} />
          </Field>
          <Field label="Descripción" htmlFor="ser-pasajeros-desc">
            <Input className="h-10" name="pasajerosDescripcion" maxLength={300} placeholder="Estudiantes de primaria" defaultValue={servicio?.pasajerosDescripcion ?? ""} />
          </Field>
          <Field label="Observaciones" htmlFor="ser-observaciones" className="sm:col-span-2">
            <textarea name="observaciones" rows={2} maxLength={1000} defaultValue={servicio?.observaciones ?? ""} className={AREA} />
          </Field>
        </Seccion>
        <Seccion titulo="Asignación (puede quedar para después)">
          {mensual && (
            <p className="flex items-center gap-2 text-sm text-muted-foreground sm:col-span-2">
              <CalendarRange className="size-4 shrink-0" aria-hidden />
              Este contrato tiene asignación mensual: vienen su vehículo y su conductor.
            </p>
          )}
          <Field label="Vehículo" htmlFor="ser-vehiculo">
            <SelectNative disabled={empezado} value={vehiculoId} onChange={(e) => elegir({ vehiculoId: e.target.value })}>
              <option value="">Sin asignar</option>
              <OpcionesDeVehiculo vehiculos={[...conElSuyo(opciones.vehiculos, servicio?.vehiculo)]} delContrato={contrato?.vehiculos ?? []} />
            </SelectNative>
          </Field>
          <Field label="Conductor" htmlFor="ser-conductor">
            <SelectNative disabled={empezado} value={conductorId} onChange={(e) => elegir({ conductorId: e.target.value })}>
              <option value="">Sin asignar</option>
              {conElSuyo(opciones.conductores, servicio?.conductor).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre} · {c.documento}
                </option>
              ))}
            </SelectNative>
          </Field>
        </Seccion>
        <Revision revision={revision} exige={cambio} />
      </form>
    </Dialog>
  );
}
