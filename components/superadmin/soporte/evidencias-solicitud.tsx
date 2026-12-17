"use client";

import { useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  ImageIcon,
  ImageOff,
  RefreshCw,
} from "lucide-react";

import { evidenciasDeSoporteAction } from "@/lib/actions/soporte";
import { tamanoLegible } from "@/lib/soporte-evidencias";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import type { SupportEvidence } from "@/types";

type EstadoDeCarga = "cargando" | "lista" | "error";

/**
 * Las imagenes que el cliente adjunto a su solicitud, dentro del detalle.
 *
 * Van debajo de lo que escribio porque son parte de lo mismo: lo que cuenta, en
 * imagen. Se ven en miniatura, se abren en grande y, si hay varias, se pasa de
 * una a otra con los botones o con las flechas del teclado.
 *
 * <h3>Los enlaces caducan, y eso es lo normal</h3>
 *
 * Llegan firmados por el backend y valen unos minutos. Quien deja la pantalla
 * abierta y vuelve luego se encuentra imagenes que ya no cargan; por eso una que
 * falla no se da por perdida: se ofrece volver a pedir la lista, que trae
 * enlaces nuevos sin recargar el resto del detalle.
 *
 * @param total    cuantas adjunto, segun el detalle. Es lo que separa "no mando
 *                 ninguna" de "mando tres y no se pudieron cargar".
 * @param iniciales las que trajo la pagina al pintarse, o null si esa consulta
 *                 fallo.
 */
export function EvidenciasSolicitud({
  requestId,
  total,
  iniciales,
}: {
  requestId: string;
  total: number;
  iniciales: SupportEvidence[] | null;
}) {
  const [imagenes, setImagenes] = useState<SupportEvidence[] | null>(iniciales);
  const [recargando, setRecargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [abierta, setAbierta] = useState<number | null>(null);

  async function recargar() {
    setRecargando(true);
    setError(null);
    const r = await evidenciasDeSoporteAction(requestId);
    setRecargando(false);
    if (r.error) setError(r.error);
    else setImagenes(r.evidencias ?? []);
  }

  if (total === 0) {
    return (
      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <ImageIcon className="size-3.5 shrink-0" aria-hidden />
        El cliente no adjunto imagenes.
      </p>
    );
  }

  const cuantas = imagenes?.length ?? total;
  const visible = abierta !== null && imagenes ? imagenes[abierta] : undefined;

  return (
    <section className="space-y-3" aria-label="Imagenes adjuntas">
      <h3 className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        <ImageIcon className="size-3.5 shrink-0" aria-hidden />
        {cuantas === 1 ? "1 imagen adjunta" : `${cuantas} imagenes adjuntas`}
      </h3>

      {imagenes === null ? (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-dashed border-border p-3 text-sm">
          <span className="text-muted-foreground">
            {total === 1
              ? "No se pudo cargar la imagen que adjunto el cliente."
              : `No se pudieron cargar las ${total} imagenes que adjunto el cliente.`}
          </span>
          <Button type="button" variant="outline" size="sm" loading={recargando} onClick={recargar}>
            {!recargando && <RefreshCw aria-hidden />}
            Reintentar
          </Button>
        </div>
      ) : (
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
          {imagenes.map((imagen, i) => (
            <li key={imagen.url ?? imagen.id}>
              <Miniatura imagen={imagen} onAbrir={() => setAbierta(i)} />
            </li>
          ))}
        </ul>
      )}

      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}

      {visible && imagenes && abierta !== null && (
        <Visor
          imagenes={imagenes}
          indice={abierta}
          onCambiar={setAbierta}
          onCerrar={() => setAbierta(null)}
          onRecargar={recargar}
          recargando={recargando}
        />
      )}
    </section>
  );
}

/**
 * Si la imagen ya habia terminado antes de que React llegara a escucharla.
 *
 * Pasa con las que vienen pintadas desde el servidor: el navegador puede
 * descargarlas antes de hidratar, y entonces el evento de carga -o el de error-
 * ya no llega nunca. Sin esto, una miniatura se quedaria parpadeando para
 * siempre sobre una imagen que ya estaba.
 */
function yaTermino(
  img: HTMLImageElement | null,
  fijar: (estado: EstadoDeCarga) => void,
) {
  if (img?.complete) fijar(img.naturalWidth > 0 ? "lista" : "error");
}

/** Una miniatura: se pulsa para verla en grande, cargue o no. */
function Miniatura({ imagen, onAbrir }: { imagen: SupportEvidence; onAbrir: () => void }) {
  const [estado, setEstado] = useState<EstadoDeCarga>(imagen.url ? "cargando" : "error");

  return (
    <button
      type="button"
      onClick={onAbrir}
      aria-label={`Ver ${imagen.fileName} en grande`}
      title={imagen.fileName}
      className={cn(
        "relative block aspect-square w-full overflow-hidden rounded-lg border border-border bg-muted transition-shadow hover:ring-2 hover:ring-primary/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
        estado === "cargando" && "animate-pulse",
      )}
    >
      {imagen.url && estado !== "error" && (
        // Es una URL firmada que caduca: next/image no puede optimizarla sin
        // configurar el almacen, y cachearla dejaria enlaces muertos. Mismo
        // criterio que los adjuntos de la bandeja.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={(img) => yaTermino(img, setEstado)}
          src={imagen.url}
          alt={imagen.fileName}
          loading="lazy"
          onLoad={() => setEstado("lista")}
          onError={() => setEstado("error")}
          className="size-full object-cover"
        />
      )}

      {estado === "error" && (
        <span className="absolute inset-0 flex flex-col items-center justify-center gap-1 p-1 text-center text-[11px] text-muted-foreground">
          <ImageOff className="size-4" aria-hidden />
          No cargo
        </span>
      )}
    </button>
  );
}

/**
 * La imagen en grande, con las demas a un paso.
 *
 * Usa el modal del panel -foco atrapado, Escape y clic fuera cierran-, y anade
 * las flechas del teclado solo mientras esta abierto. No da la vuelta al llegar
 * al final: con "3 de 3" y la flecha apagada queda claro donde se esta.
 */
function Visor({
  imagenes,
  indice,
  onCambiar,
  onCerrar,
  onRecargar,
  recargando,
}: {
  imagenes: SupportEvidence[];
  indice: number;
  onCambiar: (indice: number) => void;
  onCerrar: () => void;
  onRecargar: () => void;
  recargando: boolean;
}) {
  const imagen = imagenes[indice];
  const hay = imagenes.length;
  const primera = indice === 0;
  const ultima = indice === hay - 1;

  useEffect(() => {
    if (hay < 2) return;
    function tecla(e: KeyboardEvent) {
      if (e.key === "ArrowLeft" && indice > 0) {
        e.preventDefault();
        onCambiar(indice - 1);
      } else if (e.key === "ArrowRight" && indice < hay - 1) {
        e.preventDefault();
        onCambiar(indice + 1);
      }
    }
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [indice, hay, onCambiar]);

  return (
    <Dialog
      title={imagen.fileName}
      description={`Imagen ${indice + 1} de ${hay} · ${tamanoLegible(imagen.sizeBytes)}`}
      onClose={onCerrar}
      size="xl"
    >
      <div className="relative flex min-h-[40vh] items-center justify-center overflow-hidden rounded-xl bg-muted/60">
        <ImagenGrande
          key={imagen.url ?? imagen.id}
          imagen={imagen}
          onRecargar={onRecargar}
          recargando={recargando}
        />

        {hay > 1 && (
          <>
            <button
              type="button"
              onClick={() => onCambiar(indice - 1)}
              disabled={primera}
              aria-label="Imagen anterior"
              className="absolute left-2 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white transition-colors hover:bg-black/75 disabled:pointer-events-none disabled:opacity-30"
            >
              <ChevronLeft className="size-5" aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => onCambiar(indice + 1)}
              disabled={ultima}
              aria-label="Imagen siguiente"
              className="absolute right-2 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white transition-colors hover:bg-black/75 disabled:pointer-events-none disabled:opacity-30"
            >
              <ChevronRight className="size-5" aria-hidden />
            </button>
          </>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>{hay > 1 ? "Pasa de una a otra con las flechas del teclado." : " "}</span>
        {imagen.url && (
          <a
            href={imagen.url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 transition-colors hover:text-foreground"
          >
            <ExternalLink className="size-3.5" aria-hidden />
            Abrir el original
          </a>
        )}
      </div>
    </Dialog>
  );
}

/** La imagen del visor, con su espera y su fallo. */
function ImagenGrande({
  imagen,
  onRecargar,
  recargando,
}: {
  imagen: SupportEvidence;
  onRecargar: () => void;
  recargando: boolean;
}) {
  const [estado, setEstado] = useState<EstadoDeCarga>(imagen.url ? "cargando" : "error");

  if (estado === "error" || !imagen.url) {
    return (
      <div className="flex max-w-sm flex-col items-center gap-3 p-6 text-center text-sm text-muted-foreground">
        <ImageOff className="size-6" aria-hidden />
        <p>
          No se pudo cargar esta imagen. Lo normal es que el enlace haya caducado: vuelve a
          pedirlo.
        </p>
        <Button type="button" variant="outline" size="sm" loading={recargando} onClick={onRecargar}>
          {!recargando && <RefreshCw aria-hidden />}
          Volver a cargar
        </Button>
      </div>
    );
  }

  return (
    <>
      {estado === "cargando" && (
        <span
          role="status"
          className="absolute inset-0 flex items-center justify-center text-xs text-muted-foreground"
        >
          Cargando imagen...
        </span>
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={(img) => yaTermino(img, setEstado)}
        src={imagen.url}
        alt={imagen.fileName}
        onLoad={() => setEstado("lista")}
        onError={() => setEstado("error")}
        className={cn(
          "max-h-[65vh] w-auto max-w-full object-contain transition-opacity",
          estado === "lista" ? "opacity-100" : "opacity-0",
        )}
      />
    </>
  );
}
