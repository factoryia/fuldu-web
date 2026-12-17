"use client";

import { useRef } from "react";
import Link from "next/link";
import { ChevronLeftIcon, HistoryIcon, Loader2Icon, UploadIcon } from "lucide-react";
import { Hint } from "@/components/sitios/nextly/hint";
import { Button } from "@/components/sitios/nextly/ui/button";
import type { SiteProject } from "@/types";

interface Props {
  project: SiteProject;
  generando: boolean;
  /** Cuantas versiones tiene el sitio (las del chat). */
  versiones: number;
  /** Abre el Historial de versiones. */
  onAbrirHistorial: () => void;
  /** Subir un .zip con el codigo como version nueva; sin esto no hay boton. */
  onSubirZip?: (archivo: File) => void;
  subiendo?: boolean;
}

/**
 * Arriba del chat: volver a Sitios, el nombre del sitio (project-header de
 * Nextly) y el Historial de versiones, que antes solo se recorria subiendo por
 * el chat.
 */
export const ProjectHeader = ({ project, generando, versiones, onAbrirHistorial, onSubirZip, subiendo }: Props) => {
  const entrada = useRef<HTMLInputElement>(null);
  return (
    <header className="flex h-12 shrink-0 items-center gap-1.5 border-b px-2">
      <Hint text="Volver a Sitios" side="bottom">
        <Link
          href="/admin/sitios"
          aria-label="Volver a Sitios"
          className="flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <ChevronLeftIcon className="size-4" aria-hidden />
        </Link>
      </Hint>
      <h1 className="min-w-0 flex-1 truncate text-sm font-medium">{project.name}</h1>
      {generando && (
        <span className="flex shrink-0 items-center gap-1.5 pr-1 text-xs text-muted-foreground">
          <Loader2Icon className="size-3 animate-spin" aria-hidden />
          Generando
        </span>
      )}
      {onSubirZip && (
        <Hint text="Subir el código de un sitio en .zip (no gasta créditos)" side="bottom">
          <Button
            variant="outline"
            size="sm"
            onClick={() => entrada.current?.click()}
            disabled={subiendo || generando}
            aria-label="Subir .zip"
            className="h-8 shrink-0 gap-1.5 px-2.5 text-xs"
          >
            {subiendo ? (
              <Loader2Icon className="size-3.5 animate-spin" aria-hidden />
            ) : (
              <UploadIcon className="size-3.5" aria-hidden />
            )}
            <span className="hidden sm:inline">Subir .zip</span>
          </Button>
        </Hint>
      )}
      {onSubirZip && (
        <input
          ref={entrada}
          type="file"
          accept=".zip,application/zip"
          className="hidden"
          aria-label="Archivo .zip del sitio"
          onChange={(e) => {
            const archivo = e.target.files?.[0];
            e.target.value = "";
            if (archivo) onSubirZip(archivo);
          }}
        />
      )}
      <Hint text="Historial de versiones" side="bottom">
        <Button
          variant="outline"
          size="sm"
          onClick={onAbrirHistorial}
          aria-haspopup="dialog"
          aria-label={`Historial de versiones (${versiones})`}
          className="h-8 shrink-0 gap-1.5 px-2.5 text-xs"
        >
          <HistoryIcon className="size-3.5" aria-hidden />
          {/* En el telefono el panel del chat es angosto: solo el icono, y el nombre del sitio sigue a la vista. */}
          <span className="hidden sm:inline">Historial</span>
          {versiones > 0 && (
            <span className="hidden rounded-full bg-muted px-1.5 text-[10px] leading-4 font-medium tabular-nums text-muted-foreground sm:inline">
              {versiones}
            </span>
          )}
        </Button>
      </Hint>
    </header>
  );
};
