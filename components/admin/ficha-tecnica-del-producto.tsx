"use client";

import { useRef, useState } from "react";
import { FileText, Upload, X } from "lucide-react";

import { AdminButton } from "@/components/admin/admin-button";
import { Field } from "@/components/ui/field";
import { RichTextEditor } from "@/components/ui/rich-text-editor";
import { confirmar } from "@/lib/confirmar";
import { leerFichaTecnicaAction } from "@/lib/actions/productos";
import type { Product } from "@/types";

/** El mismo tope que el backend (FichasDesdeArchivo.MAXIMO). */
const MAX_MB = 10;
const FORMATOS = ".pdf,.docx,.xlsx,.jpg,.jpeg,.png,.webp";

/**
 * La ficha tecnica de un producto (V342) y el archivo del que sale (V343).
 *
 * Al elegir un archivo se lee con IA y el texto entra al editor para revisarlo:
 * nada se guarda hasta que se guarda el producto. El archivo viaja en el
 * formulario ("technicalSheetFile") y la accion lo sube despues de guardar,
 * como las fotos; quitar el que habia viaja en "technicalSheetFileRemoved".
 */
export function FichaTecnicaDelProducto({
  businessId,
  producto,
  error,
  onLeyendo,
}: {
  businessId: string;
  producto: Product | null;
  error?: string;
  /** Para no dejar guardar mientras se lee. */
  onLeyendo?: (leyendo: boolean) => void;
}) {
  const caja = useRef<HTMLDivElement>(null);
  const elegir = useRef<HTMLInputElement>(null);
  // El editor lee su valor solo al montarse: con otra clave se monta de nuevo con el texto leido.
  const [texto, setTexto] = useState({ version: 0, valor: producto?.technicalSheet ?? "" });
  const [nuevo, setNuevo] = useState<string | null>(null);
  const [quitado, setQuitado] = useState(false);
  const [leyendo, setLeyendo] = useState(false);
  const [aviso, setAviso] = useState<{ texto: string; esError: boolean } | null>(null);
  const guardado = quitado ? null : (producto?.technicalSheetFile ?? null);

  const soltar = () => {
    if (elegir.current) elegir.current.value = "";
    setNuevo(null);
  };

  const leer = async (archivo: File) => {
    setAviso(null);
    if (archivo.size > MAX_MB * 1024 * 1024) {
      soltar();
      setAviso({ texto: `El archivo pesa más de ${MAX_MB} MB.`, esError: true });
      return;
    }
    setNuevo(archivo.name);
    setLeyendo(true);
    onLeyendo?.(true);
    try {
      const formulario = caja.current?.closest("form");
      const datos = new FormData();
      datos.set("file", archivo);
      datos.set("product", formulario?.querySelector<HTMLInputElement>('input[name="title"]')?.value ?? "");
      const leida = await leerFichaTecnicaAction(businessId, datos);
      if (leida.error) {
        // El backend no lo acepta: tampoco lo aceptaria al guardar.
        soltar();
        setAviso({ texto: leida.error, esError: true });
        return;
      }
      if (!leida.texto) {
        setAviso({ texto: leida.aviso ?? "No se pudo leer el archivo. Escribe la ficha a mano.", esError: false });
        return;
      }
      const escrito = caja.current?.querySelector<HTMLInputElement>('input[name="technicalSheet"]')?.value;
      if (escrito && !(await confirmar({
        titulo: "¿Reemplazar la ficha técnica?",
        detalle: "Ya hay una escrita. Se cambia por lo que dice el archivo.",
        accion: "Reemplazar",
      }))) {
        setAviso({ texto: "Se dejó la ficha que ya estaba. El archivo queda adjunto al guardar.", esError: false });
        return;
      }
      const valor = leida.texto;
      setTexto((t) => ({ version: t.version + 1, valor }));
      setAviso({
        texto: ["Revisa el texto antes de guardar: lo leyó la IA y puede tener errores.", leida.aviso]
          .filter(Boolean)
          .join(" "),
        esError: false,
      });
    } catch {
      soltar();
      setAviso({ texto: "No se pudo leer el archivo. Intenta de nuevo.", esError: true });
    } finally {
      setLeyendo(false);
      onLeyendo?.(false);
    }
  };

  return (
    <div ref={caja} className="space-y-2">
      <Field
        label="Ficha técnica"
        htmlFor="technicalSheet"
        hint="Opcional. Medidas, potencia, capacidad, voltaje… El agente la usa cuando el cliente pregunta por las características."
        error={error}
      >
        <RichTextEditor
          key={texto.version}
          name="technicalSheet"
          label="Ficha técnica"
          placeholder="Potencia: 1.200 W. Capacidad: 1,5 litros. Voltaje: 110 V. Medidas: 30 x 20 x 25 cm."
          defaultValue={texto.valor}
        />
      </Field>

      <input
        ref={elegir}
        type="file"
        name="technicalSheetFile"
        accept={FORMATOS}
        aria-label="Archivo de la ficha técnica"
        className="hidden"
        onChange={(e) => {
          const archivo = e.target.files?.[0];
          if (archivo) void leer(archivo);
          else setNuevo(null);
        }}
      />
      <input type="hidden" name="technicalSheetFileRemoved" value={quitado ? "1" : ""} />

      <div className="flex flex-wrap items-center gap-3 text-sm">
        <AdminButton type="button" variant="secondary" loading={leyendo} onClick={() => elegir.current?.click()}>
          <Upload className="size-3.5" />
          {leyendo ? "Leyendo archivo…" : "Subir ficha (PDF, Word, Excel o foto)"}
        </AdminButton>

        {(nuevo || guardado) && (
          <span className="inline-flex min-w-0 items-center gap-1.5 text-muted-foreground">
            <FileText className="size-3.5 shrink-0" />
            {!nuevo && guardado?.url ? (
              <a href={guardado.url} target="_blank" rel="noopener noreferrer" className="truncate text-primary hover:underline">
                {guardado.name}
              </a>
            ) : (
              <span className="truncate">{nuevo ?? guardado?.name}</span>
            )}
            {!leyendo && (
              <button
                type="button"
                aria-label="Quitar el archivo de la ficha técnica"
                title="Quitar"
                className="rounded p-0.5 hover:bg-accent hover:text-foreground"
                onClick={() => {
                  // El nuevo primero: el que ya estaba guardado vuelve a verse.
                  if (nuevo) soltar();
                  else setQuitado(true);
                  setAviso(null);
                }}
              >
                <X className="size-3.5" />
              </button>
            )}
          </span>
        )}
      </div>

      <p role="status" className={aviso?.esError ? "text-xs text-destructive" : "text-xs text-muted-foreground"}>
        {aviso?.texto ??
          (nuevo || guardado ? "El agente le manda este archivo al cliente que pida la ficha técnica." : "")}
      </p>
    </div>
  );
}
