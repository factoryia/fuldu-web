"use client";

import { useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";

import { asignarAction, terminarAsignacionAction } from "@/lib/actions/flota";
import { fechaCorta, type Asignable } from "@/lib/flota";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SelectNative } from "@/components/ui/select-native";
import type { AsignacionDeFlota, DuenoDeDocumento } from "@/types";

/** Quien maneja este vehiculo, o que vehiculo maneja este conductor, con su historia. */
export function Asignaciones({
  businessId,
  dueno,
  id,
  asignaciones,
  asignables,
  hoy,
  puedeAsignar,
}: {
  businessId: string;
  /** De quien es la ficha. */
  dueno: DuenoDeDocumento;
  id: string;
  asignaciones: readonly AsignacionDeFlota[];
  asignables: readonly Asignable[];
  hoy: string;
  puedeAsignar: boolean;
}) {
  const [abierto, setAbierto] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ocupado, startTransition] = useTransition();

  const esVehiculo = dueno === "VEHICULO";
  const suyas = asignaciones.filter((a) => (esVehiculo ? a.vehiculoId : a.conductorId) === id);
  const vigentes = suyas.filter((a) => !a.hasta);
  const pasadas = suyas.filter((a) => a.hasta);
  const elOtro = (a: AsignacionDeFlota) => (esVehiculo ? a.conductorId : a.vehiculoId);
  const libres = asignables.filter((x) => x.activo && !vigentes.some((a) => elOtro(a) === x.id));

  function terminar(asignacionId: string) {
    setError(null);
    startTransition(async () => {
      const r = await terminarAsignacionAction(businessId, asignacionId);
      if (!r.ok) setError(r.message);
    });
  }

  function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    const otro = String(datos.get("otro"));
    setError(null);
    startTransition(async () => {
      const r = await asignarAction(businessId, {
        vehiculoId: esVehiculo ? id : otro,
        conductorId: esVehiculo ? otro : id,
        desde: String(datos.get("desde") ?? "") || null,
        notas: String(datos.get("notas") ?? "").trim() || null,
      });
      if (r.ok) setAbierto(false);
      else setError(r.message);
    });
  }

  function fila(a: AsignacionDeFlota) {
    const otro = asignables.find((x) => x.id === elOtro(a));
    return (
      <li key={a.id} className="flex items-start justify-between gap-2 py-2.5 text-sm">
        <div className="min-w-0">
          <Link href={`/flota/${esVehiculo ? "conductores" : "vehiculos"}/${elOtro(a)}`} className="font-medium hover:underline">
            {otro?.nombre ?? "—"}
          </Link>
          <p className="text-xs text-muted-foreground">{otro?.detalle}</p>
          <p className="text-xs text-muted-foreground">
            {a.hasta ? `${fechaCorta(a.desde)} a ${fechaCorta(a.hasta)}` : `Desde ${fechaCorta(a.desde)}`}
          </p>
          {a.notas && <p className="text-xs text-muted-foreground">{a.notas}</p>}
        </div>
        {!a.hasta && puedeAsignar && (
          <Button size="sm" variant="ghost" disabled={ocupado} onClick={() => terminar(a.id)}>
            Finalizar
          </Button>
        )}
      </li>
    );
  }

  return (
    <section aria-label="Asignaciones" className="rounded-xl border border-border bg-card p-4">
      <header className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">{esVehiculo ? "Conductor asignado" : "Vehículo asignado"}</h2>
        {puedeAsignar && (
          <Button size="sm" variant="outline" onClick={() => setAbierto(true)}>
            <Plus aria-hidden />
            Asignar
          </Button>
        )}
      </header>
      {error && !abierto && (
        <Alert variant="error" className="mt-3">
          {error}
        </Alert>
      )}
      {vigentes.length > 0 ? (
        <ul className="mt-1 divide-y divide-border">{vigentes.map(fila)}</ul>
      ) : (
        <p className="mt-3 text-sm text-muted-foreground">{esVehiculo ? "Sin conductor asignado." : "Sin vehículo asignado."}</p>
      )}
      {pasadas.length > 0 && (
        <details className="mt-3 border-t border-border pt-3">
          <summary className="cursor-pointer text-xs font-medium text-muted-foreground">Historial ({pasadas.length})</summary>
          <ul className="divide-y divide-border">{pasadas.map(fila)}</ul>
        </details>
      )}

      {abierto && (
        <Dialog
          title={esVehiculo ? "Asignar conductor" : "Asignar vehículo"}
          onClose={() => setAbierto(false)}
          footer={
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setAbierto(false)}>
                Cancelar
              </Button>
              <Button type="submit" form="flota-asignar" loading={ocupado} disabled={libres.length === 0}>
                Asignar
              </Button>
            </div>
          }
        >
          <form id="flota-asignar" onSubmit={guardar} aria-label="Asignar" className="space-y-4">
            {error && <Alert variant="error">{error}</Alert>}
            <Field
              label={esVehiculo ? "Conductor" : "Vehículo"}
              htmlFor="asignar-otro"
              hint={libres.length === 0 ? (esVehiculo ? "No hay conductores activos para asignar." : "No hay vehículos para asignar.") : undefined}
            >
              <SelectNative name="otro" required defaultValue="">
                <option value="" disabled>
                  {esVehiculo ? "Seleccionar conductor" : "Seleccionar vehículo"}
                </option>
                {libres.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.nombre} — {x.detalle}
                  </option>
                ))}
              </SelectNative>
            </Field>
            <Field label="Fecha de inicio" htmlFor="asignar-desde">
              <Input name="desde" type="date" required defaultValue={hoy} />
            </Field>
            <Field label="Notas" htmlFor="asignar-notas">
              <textarea name="notas" rows={3} maxLength={500} placeholder="Turno, ruta, observaciones..." className="admin-control h-auto w-full py-2" />
            </Field>
          </form>
        </Dialog>
      )}
    </section>
  );
}
