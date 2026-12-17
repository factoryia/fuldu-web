"use client";

import { useState, useTransition } from "react";
import { FileUp } from "lucide-react";

import { importBranchesAction } from "@/lib/actions/sedes";
import { decodificarCsv, leerSedesCsv, type SedesDelCsv } from "@/lib/sedes-csv";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";

/** Los bytes del archivo, tambien donde File.arrayBuffer no existe. */
function leerArchivo(file: File): Promise<ArrayBuffer> {
  if (typeof file.arrayBuffer === "function") return file.arrayBuffer();
  return new Promise((resolve, reject) => {
    const lector = new FileReader();
    lector.onload = () => resolve(lector.result as ArrayBuffer);
    lector.onerror = () => reject(lector.error);
    lector.readAsArrayBuffer(file);
  });
}

/**
 * Importar sedes desde un CSV (SED-08).
 *
 * El archivo se lee en el navegador y se ensena antes de mandar nada: cuantas
 * sedes trae y que filas no se pueden importar, con su numero de fila de
 * Excel para poder corregirlas. Solo al confirmar viaja la lista al backend,
 * que actualiza las que ya existen (misma ciudad y nombre) en vez de
 * duplicarlas.
 */
export function ImportarSedes({
  businessId,
  onCerrar,
  onImportadas,
}: {
  businessId: string;
  onCerrar: () => void;
  onImportadas: (r: { created: number; updated: number }) => void;
}) {
  const [archivo, setArchivo] = useState<string | null>(null);
  const [leido, setLeido] = useState<SedesDelCsv | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  async function elegir(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    setError(null);
    setLeido(null);
    setArchivo(file?.name ?? null);
    if (!file) return;
    try {
      setLeido(leerSedesCsv(decodificarCsv(await leerArchivo(file))));
    } catch {
      setError("No se pudo leer el archivo. ¿Es un CSV?");
    }
  }

  function importar() {
    if (!leido || leido.sedes.length === 0) return;
    const sedes = leido.sedes;
    setError(null);
    startTransition(async () => {
      const r = await importBranchesAction(businessId, sedes);
      if (r.ok) onImportadas({ created: r.created, updated: r.updated });
      else setError(r.message);
    });
  }

  const n = leido?.sedes.length ?? 0;

  return (
    <Dialog
      title="Importar sedes"
      description="Exporta tu Excel como CSV (Archivo → Guardar como → CSV) y súbelo aquí."
      onClose={onCerrar}
      size="xl"
    >
      <div className="space-y-4">
        <div className="rounded-lg border border-border bg-muted/40 px-3 py-2.5 text-xs text-muted-foreground">
          <p>
            La primera fila lleva los nombres de las columnas:{" "}
            <span className="font-mono text-foreground">
              ciudad, sede, direccion, barrios, principal, telefono, mapa, domicilio,
              link_domicilio
            </span>
            . Solo ciudad y sede son obligatorias.
          </p>
          <p className="mt-1">
            Separa los barrios con punto y coma (Riomar; Alto Prado). En principal y domicilio
            escribe sí o no. Las sedes que ya tienes (misma ciudad y nombre) se actualizan, no se
            repiten.
          </p>
        </div>

        <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-dashed border-border px-4 py-3 text-sm hover:bg-accent/40">
          <FileUp className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          <span className="min-w-0 flex-1 truncate">{archivo ?? "Elegir archivo CSV"}</span>
          <input
            type="file"
            accept=".csv,text/csv"
            onChange={elegir}
            className="sr-only"
            aria-label="Archivo CSV de sedes"
          />
        </label>

        {error && <Alert variant="error">{error}</Alert>}

        {leido && (
          <>
            <p className="text-sm font-medium">
              {n === 1 ? "1 sede lista para importar" : `${n} sedes listas para importar`}
            </p>

            {leido.errores.length > 0 && (
              <Alert
                variant="warning"
                title={
                  leido.errores.length === 1
                    ? "1 fila no se importa"
                    : `${leido.errores.length} filas no se importan`
                }
              >
                <ul className="mt-1 space-y-0.5">
                  {leido.errores.map((er) => (
                    <li key={`${er.fila}-${er.mensaje}`}>
                      Fila {er.fila}: {er.mensaje}
                    </li>
                  ))}
                </ul>
              </Alert>
            )}

            {n > 0 && (
              <div className="max-h-72 overflow-auto rounded-xl border border-border">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-muted">
                    <tr className="border-b border-border text-left">
                      <th scope="col" className="px-3 py-2 font-medium text-muted-foreground">Ciudad</th>
                      <th scope="col" className="px-3 py-2 font-medium text-muted-foreground">Sede</th>
                      <th scope="col" className="px-3 py-2 font-medium text-muted-foreground">Dirección</th>
                      <th scope="col" className="px-3 py-2 font-medium text-muted-foreground">Barrios</th>
                      <th scope="col" className="px-3 py-2 font-medium text-muted-foreground">Principal</th>
                      <th scope="col" className="px-3 py-2 font-medium text-muted-foreground">Domicilio</th>
                    </tr>
                  </thead>
                  <tbody>
                    {leido.sedes.map((s) => (
                      <tr key={`${s.city}|${s.name}`} className="border-b border-border last:border-0 align-top">
                        <td className="px-3 py-2">{s.city}</td>
                        <td className="px-3 py-2 font-medium">{s.name}</td>
                        <td className="px-3 py-2 text-muted-foreground">{s.address ?? "—"}</td>
                        <td className="px-3 py-2 text-muted-foreground" title={s.neighborhoods.join(", ")}>
                          {s.neighborhoods.length === 0
                            ? "—"
                            : `${s.neighborhoods.length}: ${s.neighborhoods.slice(0, 3).join(", ")}${s.neighborhoods.length > 3 ? "…" : ""}`}
                        </td>
                        <td className="px-3 py-2">{s.main ? "Sí" : "No"}</td>
                        <td className="px-3 py-2">{s.delivers ? "Sí" : "No"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}

        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onCerrar}>
            Cancelar
          </Button>
          <Button onClick={importar} loading={pending} disabled={n === 0}>
            {n === 1 ? "Importar 1 sede" : n > 0 ? `Importar ${n} sedes` : "Importar"}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
