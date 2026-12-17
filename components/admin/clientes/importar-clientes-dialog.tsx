"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Download } from "lucide-react";

import { importarClientesAction, revisarImportacionAction } from "@/lib/actions/clientes";
import { telefonoLegible } from "@/lib/admin/clientes";
import { formatNumero } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog } from "@/components/ui/dialog";
import type { CustomerImportPreview, CustomerImportResult, CustomerImportRow } from "@/types";

/** Filas que se pintan por lista: la revision puede traer miles. */
export const VISIBLES = 100;

/**
 * Importar clientes desde Excel: elegir el archivo, ver que pasara con cada
 * fila y, solo entonces, importar. Lo que ya esta registrado (mismo telefono o
 * NIT/cedula) no se toca; los tipos que el negocio no tiene no se crean salvo
 * que se marque la casilla.
 */
export function ImportarClientesDialog({
  businessId,
  puedeCrearTipos,
  onClose,
}: {
  businessId: string;
  puedeCrearTipos: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [archivo, setArchivo] = useState<File | null>(null);
  const [revision, setRevision] = useState<CustomerImportPreview | null>(null);
  const [crearTipos, setCrearTipos] = useState(false);
  const [hecho, setHecho] = useState<CustomerImportResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [trabajando, startTrabajo] = useTransition();
  // Un doble clic en Importar no manda dos peticiones.
  const enCurso = useRef(false);

  function enviar(importar: boolean) {
    if (!archivo || enCurso.current) return;
    enCurso.current = true;
    const datos = new FormData();
    datos.append("file", archivo);
    if (importar && crearTipos) datos.append("createTypes", "true");
    startTrabajo(async () => {
      try {
        setError(null);
        if (importar) {
          const r = await importarClientesAction(businessId, datos);
          if (!r.ok) {
            setError(r.mensaje);
            return;
          }
          setHecho(r.valor);
          router.refresh();
        } else {
          const r = await revisarImportacionAction(businessId, datos);
          if (!r.ok) {
            setError(r.mensaje);
            return;
          }
          setRevision(r.valor);
          setCrearTipos(false);
        }
      } finally {
        enCurso.current = false;
      }
    });
  }

  return (
    <Dialog
      title="Importar clientes"
      description="Desde un Excel (.xlsx). Primero veras que pasara con cada fila; no se guarda nada hasta que importes."
      onClose={onClose}
      size="xl"
    >
      <div className="w-full space-y-4">
        {error && <Alert variant="error">{error}</Alert>}

        {hecho ? (
          <Hecho resultado={hecho} onClose={onClose} />
        ) : revision ? (
          <Revision
            revision={revision}
            crearTipos={crearTipos}
            puedeCrearTipos={puedeCrearTipos}
            onCrearTipos={setCrearTipos}
            trabajando={trabajando}
            onOtroArchivo={() => {
              setRevision(null);
              setArchivo(null);
              setError(null);
            }}
            onImportar={() => enviar(true)}
          />
        ) : (
          <div className="space-y-3">
            <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
              <li>
                Columnas: <b>Nombre</b> (obligatoria), Telefono, Correo, NIT o cedula, Direccion, Ciudad y Tipo de
                cliente. Se reconocen por el titulo de la primera fila.
              </li>
              <li>
                Un cliente cuyo telefono o NIT/cedula ya esta registrado <b>no se cambia</b>: se omite.
              </li>
              <li>Una fila con un dato que no sirve no impide importar las demas.</li>
              <li>Como mucho 5.000 clientes y 5 MB por archivo.</li>
            </ul>
            <a
              href={`/api/clientes/plantilla?businessId=${encodeURIComponent(businessId)}`}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-primary underline-offset-2 hover:underline"
            >
              <Download className="size-4" aria-hidden />
              Descargar la plantilla de Excel
            </a>
            <input
              aria-label="Excel de clientes"
              type="file"
              accept=".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              onChange={(e) => setArchivo(e.target.files?.[0] ?? null)}
              className="block w-full text-sm"
            />
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={onClose} disabled={trabajando}>
                Cancelar
              </Button>
              <Button onClick={() => enviar(false)} loading={trabajando} disabled={!archivo}>
                Revisar
              </Button>
            </div>
          </div>
        )}
      </div>
    </Dialog>
  );
}

function Revision({
  revision,
  crearTipos,
  puedeCrearTipos,
  onCrearTipos,
  trabajando,
  onOtroArchivo,
  onImportar,
}: {
  revision: CustomerImportPreview;
  crearTipos: boolean;
  puedeCrearTipos: boolean;
  onCrearTipos: (v: boolean) => void;
  trabajando: boolean;
  onOtroArchivo: () => void;
  onImportar: () => void;
}) {
  const nuevas = revision.details.filter((f) => f.status === "NEW");
  const duplicadas = revision.details.filter((f) => f.status === "DUPLICATE");
  const repetidas = revision.details.filter((f) => f.status === "REPEATED");
  const errores = revision.details.filter((f) => f.status === "ERROR");

  return (
    <div className="space-y-4">
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Contador etiqueta="Se crean" valor={revision.toCreate} tono="ok" />
        <Contador etiqueta="Ya registrados" valor={revision.duplicates} tono={revision.duplicates > 0 ? "aviso" : undefined} />
        <Contador etiqueta="Repetidos en el archivo" valor={revision.repeated} tono={revision.repeated > 0 ? "aviso" : undefined} />
        <Contador etiqueta="Con error" valor={revision.errors} tono={revision.errors > 0 ? "error" : undefined} />
      </dl>

      {revision.unknownTypes.length > 0 && (
        <Alert variant="warning" title="Tipos que tu negocio no tiene">
          <p>
            {revision.unknownTypes.join(", ")}. Sin crearlos, esos clientes se importan sin tipo.
          </p>
          {puedeCrearTipos ? (
            <label className="mt-2 flex items-center gap-2 text-foreground">
              <Checkbox checked={crearTipos} onChange={(e) => onCrearTipos(e.target.checked)} />
              Crear {revision.unknownTypes.length === 1 ? "ese tipo" : `esos ${revision.unknownTypes.length} tipos`} y
              asignarlo a sus clientes
            </label>
          ) : (
            <p className="mt-1">Pidele al dueno del negocio que los cree en Gestionar tipos de clientes.</p>
          )}
        </Alert>
      )}

      <div className="max-h-[45vh] space-y-2 overflow-y-auto pr-1">
        {nuevas.length > 0 && (
          <Lista titulo={`Se crean (${formatNumero(nuevas.length)})`} abierta>
            {nuevas.slice(0, VISIBLES).map((f) => (
              <Fila key={f.row} fila={f} />
            ))}
            <Mas total={nuevas.length} />
          </Lista>
        )}
        {errores.length > 0 && (
          <Lista titulo={`Con error: no se importan (${formatNumero(errores.length)})`} abierta>
            {errores.slice(0, VISIBLES).map((f) => (
              <Fila key={f.row} fila={f} />
            ))}
            <Mas total={errores.length} />
          </Lista>
        )}
        {duplicadas.length > 0 && (
          <Lista titulo={`Ya registrados: no se cambian (${formatNumero(duplicadas.length)})`}>
            {duplicadas.slice(0, VISIBLES).map((f) => (
              <Fila key={f.row} fila={f} />
            ))}
            <Mas total={duplicadas.length} />
          </Lista>
        )}
        {repetidas.length > 0 && (
          <Lista titulo={`Repetidos en el archivo: se omiten (${formatNumero(repetidas.length)})`}>
            {repetidas.slice(0, VISIBLES).map((f) => (
              <Fila key={f.row} fila={f} />
            ))}
            <Mas total={repetidas.length} />
          </Lista>
        )}
      </div>

      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onOtroArchivo} disabled={trabajando}>
          Otro archivo
        </Button>
        <Button onClick={onImportar} loading={trabajando} disabled={revision.toCreate === 0}>
          Importar {formatNumero(revision.toCreate)} {revision.toCreate === 1 ? "cliente" : "clientes"}
        </Button>
      </div>
    </div>
  );
}

function Hecho({ resultado, onClose }: { resultado: CustomerImportResult; onClose: () => void }) {
  return (
    <div className="space-y-4">
      {resultado.created > 0 ? (
        <Alert variant="success" title="Clientes importados">
          {formatNumero(resultado.created)} {resultado.created === 1 ? "cliente nuevo" : "clientes nuevos"}.
          {resultado.skipped > 0 && ` ${formatNumero(resultado.skipped)} se omitieron porque ya estaban.`}
          {resultado.errors.length > 0 && ` ${formatNumero(resultado.errors.length)} filas tenian errores.`}
          {resultado.createdTypes.length > 0 && ` Tipos creados: ${resultado.createdTypes.join(", ")}.`}
        </Alert>
      ) : (
        <Alert variant="info" title="No se creo ningun cliente">
          {resultado.skipped > 0 ? `${formatNumero(resultado.skipped)} ya estaban registrados. ` : ""}
          {resultado.errors.length > 0 ? `${formatNumero(resultado.errors.length)} filas tenian errores.` : ""}
        </Alert>
      )}
      {resultado.errors.length > 0 && (
        <Lista titulo={`Filas con error (${formatNumero(resultado.errors.length)})`} abierta>
          {resultado.errors.slice(0, VISIBLES).map((f) => (
            <Fila key={f.row} fila={f} />
          ))}
          <Mas total={resultado.errors.length} />
        </Lista>
      )}
      <div className="flex justify-end">
        <Button onClick={onClose}>Cerrar</Button>
      </div>
    </div>
  );
}

function Contador({ etiqueta, valor, tono }: { etiqueta: string; valor: number; tono?: "ok" | "aviso" | "error" }) {
  return (
    <div className="rounded-lg border border-border px-3 py-2">
      <dt className="text-xs text-muted-foreground">{etiqueta}</dt>
      <dd
        className={cn(
          "text-lg font-semibold tabular-nums",
          tono === "ok" && valor > 0 && "text-[var(--success)]",
          tono === "aviso" && "text-[var(--warning,#b45309)]",
          tono === "error" && "text-destructive",
        )}
      >
        {formatNumero(valor)}
      </dd>
    </div>
  );
}

function Lista({ titulo, abierta, children }: { titulo: string; abierta?: boolean; children: React.ReactNode }) {
  return (
    <details open={abierta} className="rounded-xl border border-border">
      <summary className="cursor-pointer px-3 py-2 text-sm font-medium">{titulo}</summary>
      <ul className="divide-y divide-border border-t border-border">{children}</ul>
    </details>
  );
}

function Fila({ fila }: { fila: CustomerImportRow }) {
  const contacto = [fila.phone && /^\d+$/.test(fila.phone) ? telefonoLegible(fila.phone) : fila.phone, fila.email]
    .filter(Boolean)
    .join(" · ");
  return (
    <li className="px-3 py-1.5 text-sm">
      <span className="flex flex-wrap items-center gap-x-2">
        <span className="text-xs text-muted-foreground">Fila {fila.row}</span>
        <span className="min-w-[8rem] flex-1 truncate font-medium">{fila.name ?? "(sin nombre)"}</span>
        {contacto && <span className="text-xs text-muted-foreground">{contacto}</span>}
        {fila.document && <span className="font-mono text-xs">{fila.document}</span>}
        {fila.type && <span className="text-xs">{fila.type}</span>}
      </span>
      {fila.reason && <span className="block text-xs text-muted-foreground">{fila.reason}</span>}
      {fila.warnings.map((a) => (
        <span key={a} className="block text-xs text-[var(--warning,#b45309)]">
          {a}
        </span>
      ))}
    </li>
  );
}

function Mas({ total }: { total: number }) {
  if (total <= VISIBLES) return null;
  return <li className="px-3 py-1.5 text-xs text-muted-foreground">Y {formatNumero(total - VISIBLES)} filas mas.</li>;
}
