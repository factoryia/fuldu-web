"use client";

import { useState, useTransition, type FormEvent } from "react";
import { ExternalLink, Fuel, Pencil, Satellite, Upload } from "lucide-react";

import { getArchivoAction, saveEquipoAction } from "@/lib/actions/flota";
import { COMBUSTIBLE, ESTADO_EQUIPO, ESTADOS_DE_EQUIPO, fechaCorta, pesos, TIENE, vigencia } from "@/lib/flota";
import { DocumentoForm } from "@/components/flota/documentos";
import { VigenciaBadge } from "@/components/flota/vigencia";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SelectNative } from "@/components/ui/select-native";
import type { ClaseDeEquipo, DocumentoDeFlota, ElementoDeCatalogo, EquipoDeFlota, EquipoInput, Vehiculo } from "@/types";

const EQUIPO = {
  GPS: { titulo: "GPS", icono: Satellite, documento: "CERTIFICADO_GPS", nombreDelDocumento: "Certificado", tieneLabel: "¿Tiene GPS?" },
  COMBUSTIBLE: { titulo: "Combustible", icono: Fuel, documento: "SOPORTE_COMBUSTIBLE", nombreDelDocumento: "Soporte", tieneLabel: "¿Tiene tag, chip o tarjeta?" },
} as const;

type Props = {
  businessId: string;
  vehiculo: Vehiculo;
  documentos: readonly DocumentoDeFlota[];
  catalogo: readonly ElementoDeCatalogo[];
  hoy: string;
  puedeEditar: boolean;
};

/** El GPS de un vehiculo y con que paga el combustible. */
export function EquiposDelVehiculo({ equipos, ...resto }: Props & { equipos: readonly EquipoDeFlota[] }) {
  return (
    <div className="grid items-start gap-6 md:grid-cols-2">
      {(["GPS", "COMBUSTIBLE"] as const).map((clase) => (
        <Equipo key={clase} clase={clase} equipo={equipos.find((e) => e.clase === clase) ?? null} {...resto} />
      ))}
    </div>
  );
}

function Equipo({ businessId, vehiculo, clase, equipo, documentos, catalogo, hoy, puedeEditar }: Props & { clase: ClaseDeEquipo; equipo: EquipoDeFlota | null }) {
  const { titulo, icono: Icono, documento: tipoDeDocumento, nombreDelDocumento } = EQUIPO[clase];
  const [editando, setEditando] = useState(false);
  const [subiendo, setSubiendo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [abriendo, startTransition] = useTransition();
  const soporte = vigencia(documentos, tipoDeDocumento, hoy);
  const tiene = equipo?.tiene === "SI";
  const datos: [string, string | null | undefined][] = !equipo
    ? []
    : clase === "GPS"
      ? [
          ["Proveedor", equipo.proveedor],
          ["Plataforma", equipo.plataforma],
          ["IMEI", equipo.numero],
          ["Instalación", equipo.desde && fechaCorta(equipo.desde)],
        ]
      : [
          ["Número", equipo.numero],
          ["Placa asociada", equipo.placaAsociada],
          ["Cuenta empresarial", equipo.cuenta],
          ["Centro de costo", equipo.centroCosto],
          ["Combustible autorizado", equipo.combustible && COMBUSTIBLE[equipo.combustible]],
          ["Límite mensual", equipo.limiteMensual == null ? null : pesos(equipo.limiteMensual)],
          ["Límite por tanqueo", equipo.limiteTanqueo == null ? null : pesos(equipo.limiteTanqueo)],
          ["Activación", equipo.desde && fechaCorta(equipo.desde)],
        ];

  function abrir(documentoId: string) {
    setError(null);
    startTransition(async () => {
      const r = await getArchivoAction(businessId, "VEHICULO", documentoId);
      if (r.ok) window.open(r.datos.url, "_blank", "noopener,noreferrer");
      else setError(r.message);
    });
  }

  return (
    <section aria-label={titulo} className="rounded-xl border border-border bg-card p-4">
      <header className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <Icono className="size-4 text-muted-foreground" aria-hidden />
          {titulo}
        </h2>
        {puedeEditar && (
          <Button size="sm" variant="outline" aria-label={`Editar ${titulo}`} onClick={() => setEditando(true)}>
            <Pencil aria-hidden />
            Editar
          </Button>
        )}
      </header>
      {error && (
        <Alert variant="error" className="mt-3">
          {error}
        </Alert>
      )}
      {!tiene ? (
        <p className="mt-3 text-sm text-muted-foreground">
          {!equipo ? "Sin información registrada." : equipo.tiene === "NO" ? "Este vehículo no tiene." : "No aplica para este vehículo."}
        </p>
      ) : (
        <>
          <p className="mt-3 flex flex-wrap gap-2">
            <Badge variant={equipo.estado === "ACTIVO" ? "success" : equipo.estado === "PERDIDO" ? "danger" : "warning"}>{ESTADO_EQUIPO[equipo.estado]}</Badge>
            {equipo.tipoId && <Badge>{catalogo.find((e) => e.id === equipo.tipoId)?.nombre ?? "Tipo"}</Badge>}
          </p>
          <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3">
            {datos.map(([label, valor]) => (
              <div key={label} className="min-w-0">
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="break-words text-sm font-medium">{valor || "—"}</dd>
              </div>
            ))}
          </dl>
          {equipo.observaciones && <p className="mt-3 whitespace-pre-wrap text-xs text-muted-foreground">{equipo.observaciones}</p>}
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border pt-3 text-sm">
            <span className="text-muted-foreground">{nombreDelDocumento}</span>
            <VigenciaBadge vigencia={soporte} />
            <span className="ml-auto flex">
              {soporte.documento?.conArchivo && (
                <Button size="sm" variant="ghost" disabled={abriendo} onClick={() => abrir(soporte.documento!.id)}>
                  <ExternalLink aria-hidden />
                  Abrir
                </Button>
              )}
              {puedeEditar && (
                <Button size="sm" variant="ghost" aria-label={`Subir ${nombreDelDocumento.toLowerCase()} de ${titulo}`} onClick={() => setSubiendo(true)}>
                  <Upload aria-hidden />
                  Subir
                </Button>
              )}
            </span>
          </div>
        </>
      )}
      {editando && <EquipoForm businessId={businessId} vehiculo={vehiculo} clase={clase} equipo={equipo} catalogo={catalogo} onCerrar={() => setEditando(false)} />}
      {subiendo && (
        <DocumentoForm businessId={businessId} dueno="VEHICULO" id={vehiculo.id} documento={null} tipoInicial={tipoDeDocumento} onCerrar={() => setSubiendo(false)} />
      )}
    </section>
  );
}

function EquipoForm({
  businessId,
  vehiculo,
  clase,
  equipo,
  catalogo,
  onCerrar,
}: {
  businessId: string;
  vehiculo: Vehiculo;
  clase: ClaseDeEquipo;
  equipo: EquipoDeFlota | null;
  catalogo: readonly ElementoDeCatalogo[];
  onCerrar: () => void;
}) {
  const [tiene, setTiene] = useState<EquipoInput["tiene"]>(equipo?.tiene ?? "SI");
  const [error, setError] = useState<string | null>(null);
  const [guardando, startTransition] = useTransition();
  // El que ya tenia sigue en la lista aunque lo hayan apagado: guardar no se lo cambia.
  const tipos = catalogo.filter((e) => e.clase === clase && (e.activo || e.id === equipo?.tipoId));

  function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    // Con "No" los campos no estan en pantalla: se conserva lo que habia, por si vuelve a tenerlo.
    const texto = (campo: keyof EquipoInput) => {
      if (!datos.has(campo)) return equipo?.[campo] == null ? null : String(equipo[campo]);
      return String(datos.get(campo)).trim() || null;
    };
    const numero = (campo: keyof EquipoInput) => {
      const t = texto(campo);
      return t == null ? null : Number(t);
    };
    setError(null);
    startTransition(async () => {
      const r = await saveEquipoAction(businessId, vehiculo.id, clase, {
        tiene,
        tipoId: texto("tipoId"),
        estado: (texto("estado") ?? "ACTIVO") as EquipoInput["estado"],
        numero: texto("numero"),
        desde: texto("desde"),
        observaciones: texto("observaciones"),
        proveedor: texto("proveedor"),
        plataforma: texto("plataforma"),
        placaAsociada: texto("placaAsociada"),
        cuenta: texto("cuenta"),
        centroCosto: texto("centroCosto"),
        combustible: texto("combustible") as EquipoInput["combustible"],
        limiteMensual: numero("limiteMensual"),
        limiteTanqueo: numero("limiteTanqueo"),
      });
      if (r.ok) onCerrar();
      else setError(r.message);
    });
  }

  const id = `equipo-${clase}`;
  const campo = (name: keyof EquipoInput, label: string, maxLength: number, porDefecto = "") => (
    <Field label={label} htmlFor={`${id}-${name}`}>
      <Input className="h-10" name={name} maxLength={maxLength} defaultValue={equipo?.[name] ?? porDefecto} />
    </Field>
  );
  const limite = (name: "limiteMensual" | "limiteTanqueo", label: string) => (
    <Field label={label} htmlFor={`${id}-${name}`}>
      <Input className="h-10" name={name} type="number" min={0} max={1e11} defaultValue={equipo?.[name] ?? ""} />
    </Field>
  );

  return (
    <Dialog
      title={clase === "GPS" ? "GPS del vehículo" : "Combustible del vehículo"}
      description={vehiculo.placa}
      onClose={onCerrar}
      size="lg"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" type="button" onClick={onCerrar}>
            Cancelar
          </Button>
          <Button type="submit" form={id} loading={guardando}>
            Guardar
          </Button>
        </div>
      }
    >
      <form id={id} onSubmit={guardar} aria-label={EQUIPO[clase].titulo} className="grid gap-4 sm:grid-cols-2">
        {error && (
          <Alert variant="error" className="sm:col-span-2">
            {error}
          </Alert>
        )}
        <Field label={EQUIPO[clase].tieneLabel} htmlFor={`${id}-tiene`} className={tiene === "SI" ? undefined : "sm:col-span-2"}>
          <SelectNative value={tiene} onChange={(e) => setTiene(e.target.value as EquipoInput["tiene"])}>
            {Object.entries(TIENE).map(([valor, label]) => (
              <option key={valor} value={valor}>
                {label}
              </option>
            ))}
          </SelectNative>
        </Field>
        {tiene === "SI" && (
          <>
            <Field label="Tipo" htmlFor={`${id}-tipoId`}>
              <SelectNative name="tipoId" defaultValue={equipo?.tipoId ?? ""}>
                <option value="">Sin definir</option>
                {tipos.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nombre}
                  </option>
                ))}
              </SelectNative>
            </Field>
            <Field label="Estado" htmlFor={`${id}-estado`}>
              <SelectNative name="estado" defaultValue={equipo?.estado ?? "ACTIVO"}>
                {ESTADOS_DE_EQUIPO[clase].map((e) => (
                  <option key={e} value={e}>
                    {ESTADO_EQUIPO[e]}
                  </option>
                ))}
              </SelectNative>
            </Field>
            {clase === "GPS" ? (
              <>
                {campo("proveedor", "Proveedor", 120)}
                {campo("plataforma", "Plataforma de consulta", 200)}
                {campo("numero", "IMEI o dispositivo", 60)}
              </>
            ) : (
              <>
                {campo("numero", "Número de tag, chip o tarjeta", 80)}
                {campo("placaAsociada", "Placa asociada", 20, vehiculo.placa)}
                {campo("cuenta", "Cuenta empresarial", 120)}
                {campo("centroCosto", "Centro de costo", 120)}
                <Field label="Combustible autorizado" htmlFor={`${id}-combustible`}>
                  <SelectNative name="combustible" defaultValue={equipo?.combustible ?? ""}>
                    <option value="">Sin definir</option>
                    {Object.entries(COMBUSTIBLE).map(([valor, label]) => (
                      <option key={valor} value={valor}>
                        {label}
                      </option>
                    ))}
                  </SelectNative>
                </Field>
                {limite("limiteMensual", "Límite mensual ($)")}
                {limite("limiteTanqueo", "Límite por tanqueo ($)")}
              </>
            )}
            <Field label={clase === "GPS" ? "Fecha de instalación" : "Fecha de activación"} htmlFor={`${id}-desde`}>
              <Input className="h-10" name="desde" type="date" defaultValue={equipo?.desde ?? ""} />
            </Field>
            <Field label="Observaciones" htmlFor={`${id}-observaciones`} className="sm:col-span-2">
              <textarea name="observaciones" rows={3} maxLength={1000} defaultValue={equipo?.observaciones ?? ""} className="admin-control h-auto w-full py-2" />
            </Field>
          </>
        )}
      </form>
    </Dialog>
  );
}
