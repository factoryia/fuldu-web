"use client";

import { useState, useTransition, type FormEvent } from "react";

import { saveFichaAction } from "@/lib/actions/flota";
import { ESTADO_CONDUCTOR, ESTADO_VEHICULO, PROPIEDAD, TIPO_DOCUMENTO } from "@/lib/flota";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SelectNative } from "@/components/ui/select-native";
import type { Conductor, ConductorInput, DuenoDeDocumento, Vehiculo, VehiculoInput } from "@/types";

interface Campo {
  id: string;
  label: string;
  tipo?: "number" | "date" | "email" | "tel" | "area";
  opciones?: Record<string, string>;
  obligatorio?: boolean;
  /** Los topes son los del backend: aqui solo evitan escribir de mas. */
  max?: number;
  min?: number;
  inicial?: string;
}

const VEHICULO: Campo[] = [
  { id: "placa", label: "Placa", obligatorio: true, max: 10 },
  { id: "numeroInterno", label: "Número interno", max: 20 },
  { id: "estado", label: "Estado", opciones: ESTADO_VEHICULO, inicial: "DISPONIBLE" },
  { id: "clase", label: "Clase (van, microbús, bus…)", max: 40 },
  { id: "marca", label: "Marca", max: 60 },
  { id: "linea", label: "Línea", max: 60 },
  { id: "modelo", label: "Modelo (año)", tipo: "number", obligatorio: true, min: 1950 },
  { id: "pasajeros", label: "Pasajeros", tipo: "number", obligatorio: true, min: 1 },
  { id: "color", label: "Color", max: 40 },
  { id: "combustible", label: "Combustible", max: 40 },
  { id: "kilometraje", label: "Kilometraje", tipo: "number", obligatorio: true, min: 0, inicial: "0" },
  { id: "numeroMotor", label: "Número de motor", max: 60 },
  { id: "numeroChasis", label: "Número de chasis", max: 60 },
  { id: "propiedad", label: "Propiedad", opciones: PROPIEDAD, inicial: "PROPIO" },
  { id: "propietario", label: "Propietario", max: 120 },
  { id: "propietarioDocumento", label: "Documento del propietario", max: 40 },
  { id: "notas", label: "Notas", tipo: "area", max: 1000 },
];

const CONDUCTOR: Campo[] = [
  { id: "nombres", label: "Nombres", obligatorio: true, max: 80 },
  { id: "apellidos", label: "Apellidos", obligatorio: true, max: 80 },
  { id: "tipoDocumento", label: "Tipo de documento", opciones: TIPO_DOCUMENTO, inicial: "CC" },
  { id: "documento", label: "Número de documento", obligatorio: true, max: 25 },
  { id: "telefono", label: "Teléfono", tipo: "tel", max: 30 },
  { id: "correo", label: "Correo", tipo: "email", max: 120 },
  { id: "ciudad", label: "Ciudad", max: 80 },
  { id: "direccion", label: "Dirección", max: 160 },
  { id: "fechaNacimiento", label: "Fecha de nacimiento", tipo: "date" },
  { id: "fechaIngreso", label: "Fecha de ingreso", tipo: "date" },
  { id: "eps", label: "EPS", max: 80 },
  { id: "arl", label: "ARL", max: 80 },
  { id: "contactoEmergencia", label: "Contacto de emergencia", max: 120 },
  { id: "telefonoEmergencia", label: "Teléfono de emergencia", tipo: "tel", max: 30 },
  { id: "estado", label: "Estado", opciones: ESTADO_CONDUCTOR, inicial: "ACTIVO" },
  { id: "notas", label: "Notas", tipo: "area", max: 1000 },
];

/** Crear o cambiar un vehiculo o un conductor. No hay borrar: se retira con el estado y su historia queda. */
export function FichaForm({
  businessId,
  dueno,
  ficha,
  onCerrar,
  onGuardada,
}: {
  businessId: string;
  dueno: DuenoDeDocumento;
  ficha: Vehiculo | Conductor | null;
  onCerrar: () => void;
  onGuardada: (id: string) => void;
}) {
  const [guardando, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const campos = dueno === "VEHICULO" ? VEHICULO : CONDUCTOR;
  const valores = (ficha ?? {}) as unknown as Record<string, string | number | null | undefined>;
  const esVehiculo = dueno === "VEHICULO";

  function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    const cuerpo = Object.fromEntries(
      campos.map((c) => {
        const texto = String(datos.get(c.id) ?? "").trim();
        return [c.id, c.tipo === "number" ? Number(texto) : texto || null];
      }),
    ) as unknown as VehiculoInput | ConductorInput;
    setError(null);
    startTransition(async () => {
      const r = await saveFichaAction(businessId, dueno, ficha?.id ?? null, cuerpo);
      if (r.ok) onGuardada(r.datos.id);
      else setError(r.message);
    });
  }

  return (
    <Dialog
      title={ficha ? (esVehiculo ? "Editar vehículo" : "Editar conductor") : esVehiculo ? "Nuevo vehículo" : "Nuevo conductor"}
      onClose={onCerrar}
      size="lg"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onCerrar}>
            Cancelar
          </Button>
          <Button type="submit" form="flota-ficha" loading={guardando}>
            Guardar
          </Button>
        </div>
      }
    >
      <form id="flota-ficha" onSubmit={guardar} className="grid gap-4 sm:grid-cols-2">
        {error && (
          <Alert variant="error" className="sm:col-span-2">
            {error}
          </Alert>
        )}
        {campos.map((c) => {
          const comunes = { name: c.id, required: c.obligatorio, defaultValue: valores[c.id] ?? c.inicial ?? "" };
          return (
            <Field
              key={c.id}
              label={c.obligatorio ? `${c.label} *` : c.label}
              htmlFor={`flota-${c.id}`}
              className={c.tipo === "area" ? "sm:col-span-2" : undefined}
            >
              {c.opciones ? (
                <SelectNative {...comunes}>
                  {Object.entries(c.opciones).map(([valor, label]) => (
                    <option key={valor} value={valor}>
                      {label}
                    </option>
                  ))}
                </SelectNative>
              ) : c.tipo === "area" ? (
                <textarea {...comunes} maxLength={c.max} rows={3} className="admin-control w-full py-2" />
              ) : (
                <Input {...comunes} type={c.tipo ?? "text"} maxLength={c.max} min={c.min} />
              )}
            </Field>
          );
        })}
      </form>
    </Dialog>
  );
}
