"use client";

import { useState, useTransition } from "react";
import { Camera, Trash2, UserRound } from "lucide-react";

import { addDocumentoAction, deleteDocumentoAction } from "@/lib/actions/flota";
import { FOTOS_DEL_VEHICULO } from "@/lib/flota";
import { cn } from "@/lib/utils";
import { MAXIMO } from "@/components/flota/documentos";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { DuenoDeDocumento, FotoDeFlota } from "@/types";

export interface FotoCargada {
  id: string;
  tipo: FotoDeFlota;
  /** Enlace temporal; null si no se pudo pedir. */
  url: string | null;
}

/** Subir una foto (reemplaza a la que habia) o quitarla. */
function useFotos(businessId: string, dueno: DuenoDeDocumento, id: string) {
  const [error, setError] = useState<string | null>(null);
  const [enCurso, setEnCurso] = useState<FotoDeFlota | null>(null);
  const [, startTransition] = useTransition();

  function hacer(tipo: FotoDeFlota, tarea: () => Promise<{ ok: true } | { ok: false; message: string }>) {
    setError(null);
    setEnCurso(tipo);
    startTransition(async () => {
      const r = await tarea();
      setEnCurso(null);
      if (!r.ok) setError(r.message);
    });
  }

  return {
    error,
    enCurso,
    subir(tipo: FotoDeFlota, archivo: File | undefined) {
      if (!archivo) return;
      if (archivo.size > MAXIMO) {
        setError("La foto pesa más de 10 MB.");
        return;
      }
      const datos = new FormData();
      datos.set("tipo", tipo);
      datos.set("file", archivo);
      hacer(tipo, () => addDocumentoAction(businessId, dueno, id, datos));
    },
    quitar: (foto: FotoCargada) => hacer(foto.tipo, () => deleteDocumentoAction(businessId, dueno, foto.id)),
  };
}

function Elegir({ label, disabled, onElegir }: { label: string; disabled: boolean; onElegir: (f: File | undefined) => void }) {
  return (
    <input
      type="file"
      accept="image/jpeg,image/png,image/webp"
      aria-label={label}
      disabled={disabled}
      className="sr-only"
      onChange={(e) => {
        onElegir(e.target.files?.[0]);
        // Para poder elegir otra vez el mismo archivo.
        e.target.value = "";
      }}
    />
  );
}

const ENFOCADO = "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-[var(--ring)]";

/** Las seis fotos del vehiculo. */
export function FotosDelVehiculo({
  businessId,
  id,
  fotos,
  puedeEditar,
}: {
  businessId: string;
  id: string;
  fotos: readonly FotoCargada[];
  puedeEditar: boolean;
}) {
  const { error, enCurso, subir, quitar } = useFotos(businessId, "VEHICULO", id);
  const [porQuitar, setPorQuitar] = useState<string | null>(null);

  return (
    <section aria-label="Fotos" className="rounded-xl border border-border bg-card p-4">
      <h2 className="text-sm font-semibold">Fotos del vehículo</h2>
      {error && (
        <Alert variant="error" className="mt-3">
          {error}
        </Alert>
      )}
      <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-2">
        {FOTOS_DEL_VEHICULO.map(({ tipo, label }) => {
          const foto = fotos.find((f) => f.tipo === tipo);
          return (
            <li key={tipo}>
              <div className={cn("relative aspect-4/3 overflow-hidden rounded-lg border border-border bg-muted", !foto && "border-dashed")}>
                {foto?.url ? (
                  <a href={foto.url} target="_blank" rel="noopener noreferrer">
                    {/* El enlace es temporal y privado: no pasa por el optimizador de imagenes. */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={foto.url} alt={`Foto ${label.toLowerCase()}`} className="size-full object-cover" />
                  </a>
                ) : (
                  <span className="flex size-full items-center justify-center text-xs text-muted-foreground">
                    {enCurso === tipo ? "Subiendo…" : foto ? "No se pudo mostrar" : <Camera className="size-6 opacity-50" aria-hidden />}
                  </span>
                )}
              </div>
              <div className="mt-1.5 flex min-h-8 items-center justify-between gap-1 text-xs">
                <span className="font-medium">{label}</span>
                {puedeEditar &&
                  (foto && porQuitar === foto.id ? (
                    <span className="flex gap-1">
                      <Button size="sm" variant="ghost" onClick={() => setPorQuitar(null)}>
                        No
                      </Button>
                      <Button size="sm" variant="destructive" onClick={() => quitar(foto)}>
                        Quitar
                      </Button>
                    </span>
                  ) : (
                    <span className="flex items-center gap-1">
                      <label className={cn("cursor-pointer rounded px-1.5 py-1 text-muted-foreground hover:text-foreground", ENFOCADO)}>
                        {enCurso === tipo ? "Guardando…" : foto ? "Cambiar" : "Subir"}
                        <Elegir label={`${foto ? "Cambiar" : "Subir"} foto ${label.toLowerCase()}`} disabled={enCurso !== null} onElegir={(f) => subir(tipo, f)} />
                      </label>
                      {foto && (
                        <Button
                          size="icon"
                          variant="ghost"
                          className="size-7 text-muted-foreground"
                          aria-label={`Quitar foto ${label.toLowerCase()}`}
                          disabled={enCurso !== null}
                          onClick={() => setPorQuitar(foto.id)}
                        >
                          <Trash2 aria-hidden />
                        </Button>
                      )}
                    </span>
                  ))}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** La cara del conductor en su ficha; con permiso, tocarla la cambia. */
export function FotoDelConductor({
  businessId,
  id,
  foto,
  puedeEditar,
}: {
  businessId: string;
  id: string;
  foto: FotoCargada | undefined;
  puedeEditar: boolean;
}) {
  const { error, enCurso, subir } = useFotos(businessId, "CONDUCTOR", id);
  return (
    <div className="shrink-0 text-center">
      <label
        className={cn("relative block size-20 overflow-hidden rounded-full border border-border bg-muted", puedeEditar && "cursor-pointer", ENFOCADO)}
      >
        {foto?.url ? (
          // eslint-disable-next-line @next/next/no-img-element -- enlace temporal y privado
          <img src={foto.url} alt="Foto del conductor" className="size-full object-cover" />
        ) : (
          <UserRound className="m-auto h-full w-9 text-muted-foreground" aria-hidden />
        )}
        {puedeEditar && <Elegir label="Cambiar la foto del conductor" disabled={enCurso !== null} onElegir={(f) => subir("FOTO_CONDUCTOR", f)} />}
      </label>
      {puedeEditar && <p className="mt-1 text-xs text-muted-foreground">{enCurso ? "Guardando…" : foto ? "Cambiar foto" : "Subir foto"}</p>}
      {error && <p className="mt-1 max-w-32 text-xs text-destructive">{error}</p>}
    </div>
  );
}
