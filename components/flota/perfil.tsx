"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, Pencil } from "lucide-react";

import {
  DOCUMENTOS,
  enElSemaforo,
  fechaCorta,
  miles,
  PROPIEDAD,
  SERVICIO,
  TIPO_DOCUMENTO,
  USO,
  vigencia,
  type Asignable,
} from "@/lib/flota";
import { Asignaciones } from "@/components/flota/asignaciones";
import { CursosDelConductor } from "@/components/flota/cursos";
import { DocumentosDeFicha } from "@/components/flota/documentos";
import { EquiposDelVehiculo } from "@/components/flota/equipos";
import { FichaForm } from "@/components/flota/ficha-form";
import { EstadoBadge } from "@/components/flota/flota-manager";
import { FotoDelConductor, FotosDelVehiculo, type FotoCargada } from "@/components/flota/fotos";
import { HistorialDeMantenimiento } from "@/components/flota/mantenimientos";
import { VigenciaTarjeta } from "@/components/flota/vigencia";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs } from "@/components/ui/tabs";
import type { AsignacionDeFlota, AvisoDeMantenimiento, Conductor, DocumentoDeFlota, ElementoDeCatalogo, EquipoDeFlota, Mantenimiento, Vehiculo } from "@/types";

type Dato = [label: string, valor: ReactNode];

const fecha = (iso: string | null) => iso && fechaCorta(iso);
const con = (n: number | null, unidad: string) => (n == null ? null : `${miles(n)} ${unidad}`);

function pestanasDeVehiculo(v: Vehiculo): { id: string; label: string; datos: Dato[] }[] {
  return [
    {
      id: "tecnica",
      label: "Ficha técnica",
      datos: [
        ["Marca", v.marca],
        ["Modelo", v.linea],
        ["Línea / Versión", v.version],
        ["Año", v.modelo],
        ["Clase", v.clase],
        ["Color", v.color],
        ["Capacidad", `${v.pasajeros} pasajeros`],
        ["Combustible", v.combustible],
        ["Kilometraje", con(v.kilometraje, "km")],
        ["Cilindraje", con(v.cilindraje, "cc")],
        ["Carrocería", v.carroceria],
        ["Ejes", v.ejes],
        ["Peso bruto", con(v.pesoBruto, "kg")],
        ["Capacidad de carga", con(v.capacidadCarga, "kg")],
      ],
    },
    {
      id: "identificacion",
      label: "Identificación",
      datos: [
        ["N° Motor", v.numeroMotor],
        ["N° Chasis", v.numeroChasis],
        ["N° Serie", v.numeroSerie],
        ["N° Licencia de tránsito", v.licenciaTransito],
        ["Fecha de expedición", fecha(v.licenciaTransitoFecha)],
        ["Fecha de matrícula", fecha(v.fechaMatricula)],
        ["Organismo de tránsito", v.organismoTransito],
        ["Tipo de servicio", v.servicio && SERVICIO[v.servicio]],
      ],
    },
    {
      id: "propiedad",
      label: "Propiedad y convenio",
      datos: [
        ["Tipo de propiedad", PROPIEDAD[v.propiedad]],
        ["Tipo de vehículo", USO[v.uso]],
        ["Propietario", v.propietario],
        ["Documento del propietario", v.propietarioDocumento],
        ...(v.propiedad === "AFILIADO"
          ? ([
              ["Empresa afiliada", v.empresaAfiliada],
              ["NIT de la empresa", v.empresaAfiliadaNit],
            ] satisfies Dato[])
          : []),
      ],
    },
  ];
}

function pestanasDeConductor(c: Conductor, licencia: DocumentoDeFlota | null): { id: string; label: string; datos: Dato[] }[] {
  return [
    {
      id: "personal",
      label: "Información personal",
      datos: [
        ["Tipo de documento", TIPO_DOCUMENTO[c.tipoDocumento]],
        ["Número de documento", c.documento],
        ["Fecha de nacimiento", fecha(c.fechaNacimiento)],
        ["Fecha de ingreso", fecha(c.fechaIngreso)],
        ["Dirección", c.direccion],
        ["Ciudad", c.ciudad],
        ["EPS", c.eps],
        ["ARL", c.arl],
      ],
    },
    {
      id: "contacto",
      label: "Contacto y emergencia",
      datos: [
        ["Teléfono", c.telefono],
        ["Correo electrónico", c.correo],
        ["Contacto de emergencia", c.contactoEmergencia],
        ["Teléfono de emergencia", c.telefonoEmergencia],
      ],
    },
    {
      id: "licencia",
      label: "Licencia",
      datos: [
        ["Número", licencia?.numero],
        ["Categorías", licencia?.categoriasLicencia.join(", ")],
        ["Entidad emisora", licencia?.entidad],
        ["Fecha de expedición", fecha(licencia?.expedido ?? null)],
        ["Fecha de vencimiento", fecha(licencia?.vence ?? null)],
      ],
    },
  ];
}

/** Todo de un vehiculo o de un conductor en una pantalla: como estan sus papeles, sus datos, sus fotos y con quien va. */
export function PerfilDeFlota({
  businessId,
  ficha,
  documentos,
  fotos,
  asignaciones,
  asignables,
  catalogo,
  hoy,
  puedeEditar,
  puedeAsignar,
}: {
  businessId: string;
  ficha:
    | { dueno: "VEHICULO"; datos: Vehiculo; mantenimientos: readonly Mantenimiento[]; avisosDeMantenimiento: readonly AvisoDeMantenimiento[]; equipos: readonly EquipoDeFlota[] }
    | { dueno: "CONDUCTOR"; datos: Conductor };
  documentos: readonly DocumentoDeFlota[];
  fotos: readonly FotoCargada[];
  /** null sin permiso para ver a los dos: la asignacion dice quien maneja que. */
  asignaciones: readonly AsignacionDeFlota[] | null;
  catalogo: readonly ElementoDeCatalogo[];
  asignables: readonly Asignable[];
  hoy: string;
  puedeEditar: boolean;
  puedeAsignar: boolean;
}) {
  const { dueno, datos } = ficha;
  const licencia = dueno === "CONDUCTOR" ? vigencia(documentos, "LICENCIA_CONDUCCION", hoy).documento : null;
  const pestanas = dueno === "VEHICULO" ? pestanasDeVehiculo(datos) : pestanasDeConductor(datos, licencia);
  const [pestana, setPestana] = useState(pestanas[0].id);
  const [editando, setEditando] = useState(false);

  return (
    <div className="space-y-6">
      <Link
        href={dueno === "VEHICULO" ? "/flota/vehiculos" : "/flota/conductores"}
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden />
        {dueno === "VEHICULO" ? "Todos los vehículos" : "Todos los conductores"}
      </Link>

      <header className="flex flex-wrap items-center gap-4 rounded-xl border border-border bg-card p-5">
        {dueno === "CONDUCTOR" && (
          <FotoDelConductor businessId={businessId} id={datos.id} foto={fotos.find((f) => f.tipo === "FOTO_CONDUCTOR")} puedeEditar={puedeEditar} />
        )}
        <div className="min-w-0 flex-1 basis-52">
          <p className="flex flex-wrap items-center gap-2">
            <span className="text-2xl font-semibold tracking-tight">
              {dueno === "VEHICULO" ? datos.placa : `${datos.nombres} ${datos.apellidos}`}
            </span>
            <EstadoBadge estado={datos.estado} />
            {dueno === "VEHICULO" && datos.numeroInterno && <Badge>Móvil {datos.numeroInterno}</Badge>}
            {dueno === "VEHICULO" && datos.uso === "PARTICULAR" && <Badge>Particular</Badge>}
            {licencia?.categoriasLicencia.map((c) => <Badge key={c}>{c}</Badge>)}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {(dueno === "VEHICULO"
              ? [[datos.marca, datos.linea, datos.modelo].filter(Boolean).join(" "), `${datos.pasajeros} pasajeros`, `${miles(datos.kilometraje)} km`]
              : [`${datos.tipoDocumento} ${datos.documento}`, datos.telefono, datos.ciudad]
            )
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        {puedeEditar && (
          <Button variant="outline" onClick={() => setEditando(true)}>
            <Pencil aria-hidden />
            Editar datos
          </Button>
        )}
      </header>

      <section aria-label="Estado documental">
        <h2 className="mb-2 text-sm font-semibold">Estado documental</h2>
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
          {DOCUMENTOS[dueno]
            .filter((d) => enElSemaforo(d.tipo))
            .map((d) => (
              <VigenciaTarjeta
                key={d.tipo}
                label={d.label}
                vigencia={vigencia(documentos, d.tipo, hoy, dueno === "VEHICULO" ? datos.uso : undefined)}
              />
            ))}
        </ul>
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-3">
        <div className="min-w-0 space-y-6 lg:col-span-2">
          <section aria-label="Datos" className="rounded-xl border border-border bg-card p-4">
            <Tabs tabs={pestanas} active={pestana} onChange={setPestana} className="overflow-x-auto" />
            <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3">
              {pestanas
                .find((p) => p.id === pestana)
                ?.datos.map(([label, valor]) => (
                  <div key={label} className="min-w-0">
                    <dt className="text-xs text-muted-foreground">{label}</dt>
                    <dd className="mt-0.5 break-words text-sm font-medium">{valor || "—"}</dd>
                  </div>
                ))}
            </dl>
          </section>
          <DocumentosDeFicha businessId={businessId} dueno={dueno} id={datos.id} documentos={documentos} puedeEditar={puedeEditar} />
          {dueno === "CONDUCTOR" && (
            <CursosDelConductor businessId={businessId} id={datos.id} documentos={documentos} catalogo={catalogo} hoy={hoy} puedeEditar={puedeEditar} />
          )}
          {ficha.dueno === "VEHICULO" && (
            <EquiposDelVehiculo
              businessId={businessId}
              vehiculo={ficha.datos}
              equipos={ficha.equipos}
              documentos={documentos}
              catalogo={catalogo}
              hoy={hoy}
              puedeEditar={puedeEditar}
            />
          )}
          {ficha.dueno === "VEHICULO" && (
            <HistorialDeMantenimiento
              businessId={businessId}
              vehiculo={ficha.datos}
              mantenimientos={ficha.mantenimientos}
              avisos={ficha.avisosDeMantenimiento}
              hoy={hoy}
              puedeEditar={puedeEditar}
            />
          )}
        </div>
        <div className="space-y-6">
          {asignaciones && (
            <Asignaciones
              businessId={businessId}
              dueno={dueno}
              id={datos.id}
              asignaciones={asignaciones}
              asignables={asignables}
              hoy={hoy}
              puedeAsignar={puedeAsignar}
            />
          )}
          {dueno === "VEHICULO" && <FotosDelVehiculo businessId={businessId} id={datos.id} fotos={fotos} puedeEditar={puedeEditar} />}
          {datos.notas && (
            <section aria-label="Notas" className="rounded-xl border border-border bg-card p-4">
              <h2 className="text-sm font-semibold">Notas</h2>
              <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{datos.notas}</p>
            </section>
          )}
        </div>
      </div>

      {editando && (
        <FichaForm businessId={businessId} dueno={dueno} ficha={datos} onCerrar={() => setEditando(false)} onGuardada={() => setEditando(false)} />
      )}
    </div>
  );
}
