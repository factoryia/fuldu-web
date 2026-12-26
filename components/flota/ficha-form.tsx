"use client";

import { useState, useTransition, type FormEvent } from "react";
import { flushSync } from "react-dom";

import { saveFichaAction } from "@/lib/actions/flota";
import { ESTADO_CONDUCTOR, ESTADO_VEHICULO, PROPIEDAD, SERVICIO, TIPO_DOCUMENTO, USO } from "@/lib/flota";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SelectNative } from "@/components/ui/select-native";
import { Tabs } from "@/components/ui/tabs";
import type { Conductor, ConductorInput, DuenoDeDocumento, Vehiculo, VehiculoInput } from "@/types";

interface Campo {
  id: string;
  label: string;
  tipo?: "number" | "date" | "email" | "tel" | "area";
  opciones?: Record<string, string>;
  /** Con opciones: se puede dejar sin elegir. */
  vacio?: boolean;
  /** Lo mas comun, para elegirlo sin escribirlo; se puede escribir otra cosa. */
  sugerencias?: readonly string[];
  obligatorio?: boolean;
  /** Los topes son los del backend: aqui solo evitan escribir de mas. */
  max?: number;
  min?: number;
  inicial?: string;
  ejemplo?: string;
  ayuda?: string;
  mayusculas?: boolean;
  patron?: string;
  /** Solo cuando el vehiculo es afiliado. */
  deAfiliado?: boolean;
}

interface Seccion {
  id: string;
  label: string;
  campos: Campo[];
}

const COMBUSTIBLES = { Gasolina: "Gasolina", Diesel: "Diésel", Gas: "Gas", Eléctrico: "Eléctrico", Híbrido: "Híbrido" };
const CLASES = ["Automóvil", "Camioneta", "Campero", "Van", "Microbús", "Buseta", "Bus", "Especial"];
const CARROCERIAS = ["Van", "Sedán", "Doble cabina", "Cerrada", "Wagon", "Estacas", "Furgón"];

const VEHICULO: Seccion[] = [
  {
    id: "basicos",
    label: "Básicos",
    campos: [
      { id: "placa", label: "Placa", obligatorio: true, max: 10, ejemplo: "ABC-123", mayusculas: true },
      { id: "numeroInterno", label: "N° Móvil", obligatorio: true, max: 20, ejemplo: "4832" },
      { id: "estado", label: "Estado", opciones: ESTADO_VEHICULO, inicial: "DISPONIBLE" },
      { id: "marca", label: "Marca", obligatorio: true, max: 60, ejemplo: "Toyota" },
      { id: "linea", label: "Modelo", obligatorio: true, max: 60, ejemplo: "Hiace" },
      {
        id: "modelo", label: "Año", tipo: "number", obligatorio: true, min: 1950, max: new Date().getFullYear() + 1,
        inicial: String(new Date().getFullYear()),
      },
      { id: "clase", label: "Clase de vehículo", max: 40, ejemplo: "Especial", sugerencias: CLASES },
      { id: "color", label: "Color", max: 40, ejemplo: "Blanco" },
      { id: "pasajeros", label: "Capacidad (pasajeros)", tipo: "number", obligatorio: true, min: 1, max: 100, inicial: "4" },
      { id: "version", label: "Línea / Versión", max: 80, ejemplo: "Amarok Highline" },
      { id: "combustible", label: "Combustible", opciones: COMBUSTIBLES, inicial: "Gasolina", vacio: true },
      { id: "servicio", label: "Tipo de servicio", opciones: SERVICIO, vacio: true },
      {
        id: "uso", label: "Tipo de vehículo", opciones: USO, inicial: "EMPRESA",
        ayuda: "“Particular” omite pólizas y tarjeta de operación de las alertas.",
      },
    ],
  },
  {
    id: "tecnicos",
    label: "Técnicos",
    campos: [
      { id: "numeroMotor", label: "N° Motor", max: 60 },
      { id: "numeroChasis", label: "N° Chasis", max: 60 },
      { id: "numeroSerie", label: "N° Serie", max: 40 },
      { id: "cilindraje", label: "Cilindraje (cc)", tipo: "number", min: 0, max: 30000, ejemplo: "2000" },
      { id: "carroceria", label: "Tipo de carrocería", max: 40, ejemplo: "Van", sugerencias: CARROCERIAS },
      { id: "kilometraje", label: "Kilometraje", tipo: "number", obligatorio: true, min: 0, inicial: "0" },
      { id: "ejes", label: "N° Ejes", tipo: "number", min: 1, max: 10, ejemplo: "2" },
      { id: "pesoBruto", label: "Peso bruto (kg)", tipo: "number", min: 0, max: 100000, ejemplo: "3500" },
      { id: "capacidadCarga", label: "Capacidad de carga (kg)", tipo: "number", min: 0, max: 100000, ejemplo: "1000" },
    ],
  },
  {
    id: "legales",
    label: "Legales",
    campos: [
      { id: "licenciaTransito", label: "N° Licencia de tránsito", max: 40 },
      { id: "licenciaTransitoFecha", label: "Fecha de expedición", tipo: "date" },
      { id: "fechaMatricula", label: "Fecha de matrícula", tipo: "date" },
      { id: "organismoTransito", label: "Organismo de tránsito", max: 120, ejemplo: "Secretaría de Tránsito de..." },
      { id: "propietario", label: "Nombre del propietario", max: 120, ejemplo: "Nombre o razón social" },
      { id: "propietarioDocumento", label: "Documento del propietario", max: 40, ejemplo: "NIT o cédula" },
      { id: "propiedad", label: "Tipo de propiedad", opciones: PROPIEDAD, inicial: "PROPIO" },
      { id: "empresaAfiliada", label: "Empresa afiliada", max: 120, ejemplo: "Nombre del convenio", obligatorio: true, deAfiliado: true },
      {
        id: "empresaAfiliadaNit", label: "NIT de la empresa", max: 20, ejemplo: "900.123.456-7", obligatorio: true, deAfiliado: true,
        patron: "[0-9.\\-]+", ayuda: "Solo números, puntos y guion.",
      },
    ],
  },
  {
    id: "notas",
    label: "Notas",
    campos: [{ id: "notas", label: "Observaciones", tipo: "area", max: 1000, ejemplo: "Observaciones adicionales del vehículo..." }],
  },
];

const CONDUCTOR: Seccion[] = [
  {
    id: "basicos",
    label: "Básicos",
    campos: [
      { id: "nombres", label: "Nombres", obligatorio: true, max: 80, ejemplo: "Ana María" },
      { id: "apellidos", label: "Apellidos", obligatorio: true, max: 80, ejemplo: "Pérez Gómez" },
      { id: "tipoDocumento", label: "Tipo de documento", opciones: TIPO_DOCUMENTO, inicial: "CC" },
      { id: "documento", label: "Número de documento", obligatorio: true, max: 25, ejemplo: "1075000000" },
      { id: "telefono", label: "Teléfono", tipo: "tel", max: 30, ejemplo: "300 123 4567" },
      { id: "correo", label: "Correo electrónico", tipo: "email", max: 120, ejemplo: "nombre@correo.com" },
      { id: "estado", label: "Estado", opciones: ESTADO_CONDUCTOR, inicial: "ACTIVO" },
      { id: "fechaIngreso", label: "Fecha de ingreso", tipo: "date" },
    ],
  },
  {
    id: "personal",
    label: "Personal",
    campos: [
      { id: "fechaNacimiento", label: "Fecha de nacimiento", tipo: "date" },
      { id: "ciudad", label: "Ciudad", max: 80, ejemplo: "Neiva" },
      { id: "direccion", label: "Dirección", max: 160, ejemplo: "Calle 10 # 5-20" },
      { id: "eps", label: "EPS", max: 80, ejemplo: "Nombre de la EPS" },
      { id: "arl", label: "ARL", max: 80, ejemplo: "Nombre de la ARL" },
    ],
  },
  {
    id: "emergencia",
    label: "Emergencia",
    campos: [
      { id: "contactoEmergencia", label: "Contacto de emergencia", max: 120, ejemplo: "Nombre y parentesco" },
      { id: "telefonoEmergencia", label: "Teléfono de emergencia", tipo: "tel", max: 30, ejemplo: "300 123 4567" },
    ],
  },
  {
    id: "notas",
    label: "Notas",
    campos: [{ id: "notas", label: "Notas", tipo: "area", max: 1000, ejemplo: "Observaciones..." }],
  },
];

type Control = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

/**
 * Crear o cambiar un vehiculo o un conductor. No hay borrar: se retira con el
 * estado y su historia queda.
 *
 * Todas las secciones estan siempre montadas y solo se esconden: lo escrito en
 * una no se pierde al pasar a otra, y se guarda todo junto.
 */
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
  const esVehiculo = dueno === "VEHICULO";
  const secciones = esVehiculo ? VEHICULO : CONDUCTOR;
  const valores = (ficha ?? {}) as unknown as Record<string, string | number | null | undefined>;
  const [guardando, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [seccion, setSeccion] = useState(secciones[0].id);
  const [propiedad, setPropiedad] = useState(String(valores.propiedad ?? "PROPIO"));

  function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formulario = e.currentTarget;
    // El navegador no puede senalar un campo escondido: primero se abre su seccion.
    const malo = Array.from(formulario.elements).find((c) => !(c as Control).checkValidity()) as Control | undefined;
    if (malo) {
      const suya = secciones.find((s) => s.campos.some((c) => c.id === malo.name));
      if (suya) flushSync(() => setSeccion(suya.id));
      malo.reportValidity();
      return;
    }
    const datos = new FormData(formulario);
    const cuerpo = Object.fromEntries(
      secciones.flatMap((s) => s.campos).map((c) => {
        const texto = String(datos.get(c.id) ?? "").trim();
        return [c.id, texto === "" ? null : c.tipo === "number" ? Number(texto) : texto];
      }),
    ) as unknown as VehiculoInput | ConductorInput;
    setError(null);
    startTransition(async () => {
      const r = await saveFichaAction(businessId, dueno, ficha?.id ?? null, cuerpo);
      if (r.ok) onGuardada(r.datos.id);
      else setError(r.message);
    });
  }

  function control(c: Campo) {
    const valor = valores[c.id];
    const comunes = {
      name: c.id,
      required: c.obligatorio,
      // Al editar, lo que esta vacio se ve vacio: el valor de entrada es solo para una ficha nueva.
      defaultValue: valor ?? (ficha ? "" : (c.inicial ?? "")),
    };
    if (c.opciones) {
      const actual = valor == null ? null : String(valor);
      return (
        <SelectNative {...comunes} onChange={c.id === "propiedad" ? (e) => setPropiedad(e.target.value) : undefined}>
          {c.vacio && <option value="">Sin especificar</option>}
          {Object.entries(c.opciones).map(([v, label]) => (
            <option key={v} value={v}>
              {label}
            </option>
          ))}
          {/* Uno escrito a mano antes de que fuera una lista. */}
          {actual && !(actual in c.opciones) && <option value={actual}>{actual}</option>}
        </SelectNative>
      );
    }
    if (c.tipo === "area") {
      return <textarea {...comunes} maxLength={c.max} rows={6} placeholder={c.ejemplo} className="admin-control h-auto w-full py-2" />;
    }
    const numero = c.tipo === "number";
    return (
      <Input
        {...comunes}
        type={c.tipo ?? "text"}
        maxLength={numero ? undefined : c.max}
        max={numero ? c.max : undefined}
        min={c.min}
        placeholder={c.ejemplo}
        pattern={c.patron}
        title={c.patron ? c.ayuda : undefined}
        list={c.sugerencias ? `flota-${c.id}-lista` : undefined}
        className={c.mayusculas ? "h-10 uppercase placeholder:normal-case" : "h-10"}
      />
    );
  }

  return (
    <Dialog
      title={ficha ? (esVehiculo ? "Editar vehículo" : "Editar conductor") : esVehiculo ? "Agregar vehículo" : "Agregar conductor"}
      description={ficha ? undefined : `Ingresa los datos del nuevo ${esVehiculo ? "vehículo" : "conductor"}.`}
      onClose={onCerrar}
      className="w-[min(94vw,48rem)]"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onCerrar}>
            Cancelar
          </Button>
          <Button type="submit" form="flota-ficha" loading={guardando}>
            {ficha ? "Guardar cambios" : esVehiculo ? "Crear vehículo" : "Crear conductor"}
          </Button>
        </div>
      }
    >
      <Tabs tabs={secciones} active={seccion} onChange={setSeccion} className="mb-5 overflow-x-auto" />
      {error && (
        <Alert variant="error" className="mb-4">
          {error}
        </Alert>
      )}
      <form id="flota-ficha" onSubmit={guardar} noValidate className="sm:min-h-80">
        {secciones.map((s) => (
          <fieldset key={s.id} hidden={s.id !== seccion} aria-label={s.label}>
            <div className="grid gap-4 sm:grid-cols-3">
              {s.campos
                .filter((c) => !c.deAfiliado || propiedad === "AFILIADO")
                .map((c) => (
                  <Field
                    key={c.id}
                    label={c.obligatorio ? `${c.label} *` : c.label}
                    htmlFor={`flota-${c.id}`}
                    hint={c.ayuda}
                    className={c.tipo === "area" ? "sm:col-span-3" : undefined}
                  >
                    {control(c)}
                  </Field>
                ))}
            </div>
            {s.campos.map(
              (c) =>
                c.sugerencias && (
                  <datalist key={c.id} id={`flota-${c.id}-lista`}>
                    {c.sugerencias.map((x) => (
                      <option key={x} value={x} />
                    ))}
                  </datalist>
                ),
            )}
          </fieldset>
        ))}
      </form>
    </Dialog>
  );
}
