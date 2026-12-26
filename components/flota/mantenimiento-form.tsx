"use client";

import { useState, useTransition, type FormEvent } from "react";

import { saveMantenimientoAction } from "@/lib/actions/flota";
import { MANTENIMIENTO, miles } from "@/lib/flota";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SelectNative } from "@/components/ui/select-native";
import type { Mantenimiento, TipoDeMantenimiento, Vehiculo } from "@/types";

/** Registrar lo que se le hizo a un vehiculo, o corregirlo. */
export function MantenimientoForm({
  businessId,
  vehiculo,
  mantenimiento,
  hoy,
  onCerrar,
}: {
  businessId: string;
  vehiculo: Vehiculo;
  /** null para registrar uno nuevo. */
  mantenimiento: Mantenimiento | null;
  hoy: string;
  onCerrar: () => void;
}) {
  const [tipo, setTipo] = useState<TipoDeMantenimiento>(mantenimiento?.tipo ?? "CAMBIO_ACEITE");
  const [error, setError] = useState<string | null>(null);
  const [guardando, startTransition] = useTransition();

  function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    const texto = (campo: string) => String(datos.get(campo) ?? "").trim() || null;
    const numero = (campo: string) => {
      const t = texto(campo);
      return t == null ? null : Number(t);
    };
    setError(null);
    startTransition(async () => {
      const r = await saveMantenimientoAction(businessId, mantenimiento?.id ?? null, {
        vehiculoId: vehiculo.id,
        tipo,
        fecha: texto("fecha") ?? hoy,
        kilometraje: numero("kilometraje"),
        costo: numero("costo"),
        taller: texto("taller"),
        observaciones: texto("observaciones"),
        proximaFecha: texto("proximaFecha"),
        proximoKilometraje: numero("proximoKilometraje"),
      });
      if (r.ok) onCerrar();
      else setError(r.message);
    });
  }

  return (
    <Dialog
      title={mantenimiento ? "Editar mantenimiento" : "Registrar mantenimiento"}
      description={`${vehiculo.placa} · va en ${miles(vehiculo.kilometraje)} km`}
      onClose={onCerrar}
      size="lg"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" type="button" onClick={onCerrar}>
            Cancelar
          </Button>
          <Button type="submit" form="flota-mantenimiento" loading={guardando}>
            {mantenimiento ? "Guardar cambios" : "Registrar"}
          </Button>
        </div>
      }
    >
      <form id="flota-mantenimiento" onSubmit={guardar} aria-label="Mantenimiento" className="grid gap-4 sm:grid-cols-2">
        {error && (
          <Alert variant="error" className="sm:col-span-2">
            {error}
          </Alert>
        )}
        <Field label="Fecha *" htmlFor="mant-fecha">
          <Input className="h-10" name="fecha" type="date" required max={hoy} defaultValue={mantenimiento?.fecha ?? hoy} />
        </Field>
        <Field label="Tipo" htmlFor="mant-tipo">
          <SelectNative name="tipo" value={tipo} onChange={(e) => setTipo(e.target.value as TipoDeMantenimiento)}>
            {Object.entries(MANTENIMIENTO).map(([valor, label]) => (
              <option key={valor} value={valor}>
                {label}
              </option>
            ))}
          </SelectNative>
        </Field>
        <Field label="Kilometraje" htmlFor="mant-km" hint="Si es mayor que el del vehículo, se actualiza.">
          <Input
            className="h-10"
            name="kilometraje"
            type="number"
            min={0}
            max={5_000_000}
            placeholder={String(vehiculo.kilometraje || 45000)}
            defaultValue={mantenimiento?.kilometraje ?? ""}
          />
        </Field>
        <Field label="Costo ($)" htmlFor="mant-costo">
          <Input className="h-10" name="costo" type="number" min={0} max={1e11} placeholder="350000" defaultValue={mantenimiento?.costo ?? ""} />
        </Field>
        <Field label="Taller" htmlFor="mant-taller" className="sm:col-span-2">
          <Input className="h-10" name="taller" maxLength={120} placeholder="Nombre del taller o del mecánico" defaultValue={mantenimiento?.taller ?? ""} />
        </Field>
        <Field label="Observaciones" htmlFor="mant-observaciones" className="sm:col-span-2">
          <textarea
            name="observaciones"
            rows={3}
            maxLength={1000}
            placeholder={tipo === "OTRO" ? "Qué se le hizo" : "Repuestos, marca del aceite, garantía..."}
            defaultValue={mantenimiento?.observaciones ?? ""}
            className="admin-control h-auto w-full py-2"
          />
        </Field>
        <Field
          label="Próxima fecha"
          htmlFor="mant-proxima"
          hint={tipo === "REVISION_PREVENTIVA" ? "Vacía, queda para dentro de dos meses." : undefined}
        >
          <Input className="h-10" name="proximaFecha" type="date" defaultValue={mantenimiento?.proximaFecha ?? ""} />
        </Field>
        <Field label="Próximo kilometraje" htmlFor="mant-proximo-km" hint="Avisamos cuando falten 500 km.">
          <Input
            className="h-10"
            name="proximoKilometraje"
            type="number"
            min={0}
            max={5_000_000}
            placeholder={String((vehiculo.kilometraje || 45000) + 5000)}
            defaultValue={mantenimiento?.proximoKilometraje ?? ""}
          />
        </Field>
      </form>
    </Dialog>
  );
}
