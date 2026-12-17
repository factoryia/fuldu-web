"use client";

import { useEffect, useId, useImperativeHandle, useRef, useState, type Ref } from "react";
import { ImagePlus, X } from "lucide-react";

import { cn } from "@/lib/utils";
import {
  EVIDENCIA_ACCEPT,
  EVIDENCIA_FORMATOS_LEGIBLES,
  EVIDENCIA_MAX_BYTES,
  EVIDENCIA_MAX_IMAGENES,
  problemaDeLaImagen,
  problemaDelConjunto,
  tamanoLegible,
} from "@/lib/soporte-evidencias";

/** Lo que el formulario le pregunta a este campo al enviar. */
export interface EvidenciasSoporteHandle {
  /** Las imagenes elegidas, en el orden en que se eligieron. */
  archivos(): File[];
}

interface ImagenElegida {
  id: string;
  archivo: File;
  /**
   * La vista previa: una URL del propio navegador (blob:), que no sale de el.
   * Ocupa memoria mientras exista, asi que se libera al quitar la imagen y al
   * cerrar el dialogo.
   */
  vista: string;
}

/**
 * Las imagenes que acompanan a una solicitud de soporte: elegir, ver y quitar.
 *
 * <h3>Por que guarda las imagenes aqui y no en el campo de archivo</h3>
 *
 * Porque un campo de archivo no deja quitar una sola: su lista es de solo
 * lectura. Las imagenes viven en el estado de este componente y el formulario
 * las pide al enviar, por {@link EvidenciasSoporteHandle}. El campo solo sirve
 * para abrir el selector, y se vacia despues de cada eleccion para que elegir
 * otra vez el mismo archivo vuelva a contar.
 *
 * <h3>Cuando se olvidan</h3>
 *
 * Al desmontarse, que es cuando se cierra el dialogo: al enviar bien o al
 * cancelar. Si el envio falla el dialogo sigue abierto y las imagenes tambien,
 * para no obligar a elegirlas otra vez.
 *
 * Las reglas son las de `lib/soporte-evidencias`, las mismas del backend, y se
 * aplican al elegir: una imagen que no vale no llega a la lista, y el aviso dice
 * por que. El backend las vuelve a mirar al recibirlas.
 */
export function EvidenciasSoporte({
  ref,
  disabled,
  error,
}: {
  ref?: Ref<EvidenciasSoporteHandle>;
  disabled?: boolean;
  /** El problema que devolvio el servidor en el ultimo envio. */
  error?: string;
}) {
  const [imagenes, setImagenes] = useState<ImagenElegida[]>([]);
  const [aviso, setAviso] = useState<string | null>(null);

  /*
    La lista tambien en una referencia, y no por capricho: el formulario la pide
    al enviar y la limpieza la necesita al desmontar, y los dos momentos llegan
    fuera del render en que se creo el estado que tendrian a mano.
  */
  const vivas = useRef<ImagenElegida[]>([]);
  const contador = useRef(0);
  const ayudaId = useId();

  useImperativeHandle(ref, () => ({ archivos: () => vivas.current.map((i) => i.archivo) }), []);

  useEffect(() => {
    const lista = vivas;
    return () => {
      for (const imagen of lista.current) URL.revokeObjectURL(imagen.vista);
    };
  }, []);

  function fijar(lista: ImagenElegida[]) {
    vivas.current = lista;
    setImagenes(lista);
  }

  function agregar(archivos: File[]) {
    const lista = [...vivas.current];
    let primerProblema: string | null = null;

    for (const archivo of archivos) {
      // La misma imagen dos veces no es otra prueba: se ignora sin avisar.
      const repetida = lista.some(
        (i) =>
          i.archivo.name === archivo.name &&
          i.archivo.size === archivo.size &&
          i.archivo.lastModified === archivo.lastModified,
      );
      if (repetida) continue;

      const problema =
        problemaDeLaImagen(archivo) ??
        problemaDelConjunto([...lista.map((i) => i.archivo), archivo]);
      if (problema) {
        primerProblema ??= problema;
        continue;
      }

      contador.current += 1;
      lista.push({
        id: `evidencia-${contador.current}`,
        archivo,
        vista: URL.createObjectURL(archivo),
      });
    }

    fijar(lista);
    setAviso(primerProblema);
  }

  function quitar(id: string) {
    const quitada = vivas.current.find((i) => i.id === id);
    if (quitada) URL.revokeObjectURL(quitada.vista);
    fijar(vivas.current.filter((i) => i.id !== id));
    setAviso(null);
  }

  const total = imagenes.reduce((suma, i) => suma + i.archivo.size, 0);
  const lleno = imagenes.length >= EVIDENCIA_MAX_IMAGENES;
  const problema = aviso ?? error ?? null;

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-sm font-medium leading-none">
          Imagenes del problema{" "}
          <span className="font-normal text-muted-foreground">(opcional)</span>
        </p>
        {imagenes.length > 0 && (
          <span className="shrink-0 text-xs text-muted-foreground">
            {imagenes.length} de {EVIDENCIA_MAX_IMAGENES} · {tamanoLegible(total)} de{" "}
            {tamanoLegible(EVIDENCIA_MAX_BYTES)}
          </span>
        )}
      </div>

      <p id={ayudaId} className="text-xs text-muted-foreground">
        Un pantallazo del error ayuda a entenderlo antes de entrar. Hasta{" "}
        {EVIDENCIA_MAX_IMAGENES} imagenes {EVIDENCIA_FORMATOS_LEGIBLES}, que entre todas no pasen de{" "}
        {tamanoLegible(EVIDENCIA_MAX_BYTES)}.
      </p>

      {imagenes.length > 0 && (
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5" aria-label="Imagenes adjuntas">
          {imagenes.map((imagen) => (
            <li
              key={imagen.id}
              className="relative aspect-square overflow-hidden rounded-lg border border-border bg-muted"
            >
              {/* Es una URL del propio navegador: no hay nada que optimizar. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imagen.vista}
                alt={imagen.archivo.name}
                className="size-full object-cover"
              />
              <button
                type="button"
                onClick={() => quitar(imagen.id)}
                disabled={disabled}
                aria-label={`Quitar ${imagen.archivo.name}`}
                className="absolute right-1 top-1 flex size-6 items-center justify-center rounded-full bg-black/60 text-white transition-colors hover:bg-black/80 disabled:opacity-50"
              >
                <X className="size-3.5" aria-hidden />
              </button>
              <span className="absolute inset-x-0 bottom-0 truncate bg-black/50 px-1.5 py-0.5 text-[10px] text-white">
                {tamanoLegible(imagen.archivo.size)}
              </span>
            </li>
          ))}
        </ul>
      )}

      {!lleno && (
        <label
          className={cn(
            "flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-border px-3 py-3 text-sm text-muted-foreground transition-colors hover:bg-muted/60 focus-within:border-primary",
            disabled && "pointer-events-none opacity-50",
          )}
        >
          <ImagePlus className="size-4 shrink-0" aria-hidden />
          {imagenes.length === 0 ? "Adjuntar imagenes" : "Adjuntar mas imagenes"}
          <input
            type="file"
            accept={EVIDENCIA_ACCEPT}
            multiple
            disabled={disabled}
            aria-describedby={ayudaId}
            className="sr-only"
            onChange={(e) => {
              const elegidos = Array.from(e.target.files ?? []);
              // Vaciarlo es lo que deja volver a elegir el mismo archivo despues
              // de haberlo quitado: sin esto, el navegador no avisa del cambio.
              e.target.value = "";
              agregar(elegidos);
            }}
          />
        </label>
      )}

      {problema && (
        <p role="alert" className="text-xs text-destructive">
          {problema}
        </p>
      )}
    </div>
  );
}
