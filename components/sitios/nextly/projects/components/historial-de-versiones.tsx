"use client";

import { CodeIcon, EyeIcon, HistoryIcon, Loader2Icon, RocketIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { Dialog } from "@/components/ui/dialog";
import { Badge } from "@/components/sitios/nextly/ui/badge";
import { Button } from "@/components/sitios/nextly/ui/button";
import type { EntradaDelHistorial } from "@/lib/sitios";
import type { SiteFragmentRef, SiteModel } from "@/types";

/** Las pestanas de la vista del sitio: a cual se va al elegir una version. */
export type PestanaDelSitio = "preview" | "code" | "publish";

interface Props {
  /** La mas reciente primero (historialDeVersiones). */
  entradas: EntradaDelHistorial[];
  models: SiteModel[];
  /** La version que se esta viendo. */
  activaId: string | null;
  /** Hay una version generandose: sale arriba, antes de las guardadas. */
  generando: boolean;
  /** PUBLISH_SITIOS: sin el, la pestana Publicar no ofrece nada que hacer. */
  puedePublicar: boolean;
  /** Lo mismo que tocar la tarjeta de la version en el chat, mas la pestana. */
  onElegir: (fragment: SiteFragmentRef, pestana: PestanaDelSitio) => void;
  onClose: () => void;
}

function fecha(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeStyle: "short" }).format(d);
}

/**
 * Historial de versiones del sitio, en un modal.
 *
 * Las versiones ya estaban en el chat, cada una en su tarjeta; con muchos
 * pedidos habia que subir mensaje por mensaje para encontrar una vieja. Aqui
 * salen juntas, la mas reciente primero, con lo que el chat ya sabe de cada
 * una. Elegir una hace lo mismo que tocar su tarjeta (se ve esa version y los
 * cambios siguientes parten de ella) y ademas abre la pestana pedida.
 */
export function HistorialDeVersiones({
  entradas,
  models,
  activaId,
  generando,
  puedePublicar,
  onElegir,
  onClose,
}: Props) {
  const total = entradas.length;
  const nombreDelModelo = (key: string) => models.find((m) => m.key === key)?.label ?? key;

  return (
    <Dialog
      title="Historial de versiones"
      description={
        total === 0
          ? "Aquí aparecerán las versiones de tu sitio."
          : `${total} ${total === 1 ? "versión" : "versiones"}, de la más reciente a la más antigua.`
      }
      onClose={onClose}
      size="lg"
      className="rounded-xl"
      footer={
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">
            Los cambios que pidas parten de la versión que estés viendo.
          </p>
          <Button variant="outline" size="sm" onClick={onClose} className="shrink-0">
            Cerrar
          </Button>
        </div>
      }
    >
      {total === 0 && !generando ? (
        <div className="flex flex-col items-center gap-2 py-8 text-center">
          <span className="flex size-10 items-center justify-center rounded-lg border bg-background text-muted-foreground">
            <HistoryIcon className="size-5" aria-hidden />
          </span>
          <p className="text-sm font-medium">Todavía no hay versiones</p>
          <p className="max-w-xs text-xs text-muted-foreground">
            Cuando la IA termine tu primer pedido, la versión aparecerá aquí.
          </p>
        </div>
      ) : (
        <ol aria-label="Versiones del sitio" className="space-y-2">
          {generando && (
            <li className="flex items-center gap-2.5 rounded-lg border border-dashed px-3 py-2.5 text-sm text-muted-foreground">
              <Loader2Icon className="size-4 shrink-0 animate-spin" aria-hidden />
              Generando una versión nueva…
            </li>
          )}
          {entradas.map((e) => {
            const activa = e.fragment.id === activaId;
            const titulo = e.fragment.title || "Sin título";
            return (
              <li key={e.fragment.id}>
                <article
                  aria-current={activa ? "true" : undefined}
                  className={cn(
                    "rounded-lg border p-3 transition-colors",
                    activa ? "border-foreground/25 bg-accent" : "bg-card",
                  )}
                >
                  <div className="flex items-start gap-3">
                    <span className="flex h-8 min-w-8 shrink-0 items-center justify-center rounded-md border bg-background px-1.5 font-mono text-xs text-muted-foreground">
                      <span aria-hidden>v{e.numero}</span>
                      <span className="sr-only">Versión {e.numero}</span>
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <h3 className="min-w-0 max-w-full truncate text-sm font-medium">{titulo}</h3>
                        {activa && <Badge className="px-2 py-0 text-[11px] font-medium">Viéndola ahora</Badge>}
                        {e.esLaUltima && (
                          <Badge variant="outline" className="px-2 py-0 text-[11px] font-medium">
                            Más reciente
                          </Badge>
                        )}
                      </div>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
                        <time dateTime={e.createdAt}>{fecha(e.createdAt)}</time>
                        <span aria-hidden>·</span>
                        <span className="font-mono" title={e.fragment.id}>
                          #{e.fragment.id.slice(0, 8)}
                        </span>
                        {e.modelo && (
                          <>
                            <span aria-hidden>·</span>
                            <span>{nombreDelModelo(e.modelo)}</span>
                          </>
                        )}
                      </p>
                      {e.pedido && (
                        <p className="mt-2 line-clamp-2 text-xs leading-relaxed break-words text-foreground/80">
                          <span className="text-muted-foreground">Pedido: </span>
                          {e.pedido}
                        </p>
                      )}
                      {(e.origen || e.puedeEstarIncompleta) && (
                        <p className="mt-1.5 text-xs text-muted-foreground">
                          {e.origen && `Sobre «${e.origen}»`}
                          {e.origen && e.puedeEstarIncompleta && " · "}
                          {e.puedeEstarIncompleta && "Puede estar incompleta"}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap justify-end gap-1.5">
                    <Button
                      size="sm"
                      variant={activa ? "outline" : "default"}
                      onClick={() => onElegir(e.fragment, "preview")}
                      aria-label={`Ver la vista previa de la versión ${e.numero}`}
                      className="h-7 text-xs"
                    >
                      <EyeIcon className="size-3.5" aria-hidden />
                      Vista previa
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => onElegir(e.fragment, "code")}
                      aria-label={`Ver el código de la versión ${e.numero}`}
                      className="h-7 text-xs"
                    >
                      <CodeIcon className="size-3.5" aria-hidden />
                      Código
                    </Button>
                    {puedePublicar && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => onElegir(e.fragment, "publish")}
                        aria-label={`Publicar la versión ${e.numero}`}
                        className="h-7 text-xs"
                      >
                        <RocketIcon className="size-3.5" aria-hidden />
                        Publicar
                      </Button>
                    )}
                  </div>
                </article>
              </li>
            );
          })}
        </ol>
      )}
    </Dialog>
  );
}
