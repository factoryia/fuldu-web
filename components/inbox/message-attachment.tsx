import { Download, FileText, Image as ImageIcon, Music, Video } from "lucide-react";

import { cn } from "@/lib/utils";
import type { Attachment, MediaType } from "@/types";
import { AudioMessagePlayer } from "./audio-message-player";

/**
 * Solo para lo que cae en la ficha de descarga. Imagen, video y audio se
 * pintan con su propio reproductor antes de llegar aqui; siguen en el mapa
 * porque el tipo del adjunto lo decide el proveedor y un formato que el
 * navegador rechace tiene que poder caer en la ficha igual.
 */
const ICONO = {
  DOCUMENT: FileText,
  AUDIO: Music,
  VIDEO: Video,
  IMAGE: ImageIcon,
  STICKER: ImageIcon,
} as const;

/**
 * Un sticker de WhatsApp, o una imagen webp que ya se guardo como foto
 * antes de distinguirlos. Los stickers nuevos llegan con tipo STICKER; los
 * viejos siguen siendo IMAGE + webp y hay que reconocerlos igual, si no
 * siguen saliendo enormes con la descripcion automatica debajo.
 */
export function esSticker(attachment: Attachment | null | undefined): boolean {
  if (!attachment) return false;
  if (attachment.type === "STICKER") return true;
  const mime = attachment.mime?.toLowerCase() ?? "";
  return attachment.type === "IMAGE" && mime.includes("webp");
}

/**
 * Como se titula el texto que el modelo saco de un archivo.
 *
 * Se dice que es automatica a proposito: el modelo falla con nombres propios,
 * con audio malo y con fotos borrosas, y quien lee sin saberlo lo toma por
 * literal. Y se distingue del audio, porque llamar "transcripcion" a lo que se
 * ve en una imagen confunde sobre de donde salio ese texto.
 *
 * Vive aqui, junto al resto de lo que sabe de un adjunto, para que el hilo de
 * la bandeja y el detalle de un caso de PQRS no puedan llamarlo distinto.
 */
export function tituloTranscripcion(type: MediaType | undefined): string {
  return type === "IMAGE" ? "Descripcion automatica" : "Transcripcion automatica";
}

/**
 * El adjunto dentro de una burbuja.
 *
 * Cada tipo se pinta como se consume: la imagen se ve, el audio se escucha con
 * el reproductor propio de la burbuja (no el del navegador) y el resto es una
 * ficha con su nombre para descargar. Mostrar un documento como una miniatura
 * rota seria peor que no mostrarlo.
 *
 * La URL viene firmada y caduca a los minutos. Si el enlace ya expiro no se
 * pinta nada roto: se dice que hay que recargar, que es la accion que lo
 * arregla.
 */
export function MessageAttachment({
  attachment,
  outgoing,
}: {
  attachment: Attachment;
  outgoing: boolean;
}) {
  if (!attachment.url) {
    return (
      <p className="text-[13px] italic opacity-70">
        Archivo adjunto — recarga la pagina para verlo
      </p>
    );
  }

  if (esSticker(attachment)) {
    return (
      <a href={attachment.url} target="_blank" rel="noreferrer" className="block">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={attachment.url}
          alt={attachment.name ?? "Sticker"}
          className="h-32 w-32 object-contain"
        />
      </a>
    );
  }

  if (attachment.type === "IMAGE") {
    return (
      <a href={attachment.url} target="_blank" rel="noreferrer" className="block">
        {/* Es una URL firmada que caduca: next/image no puede optimizarla sin
            configurar el dominio del almacen, y cachearla dejaria enlaces
            muertos. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={attachment.url}
          alt={attachment.name ?? "Imagen adjunta"}
          className="max-h-72 w-auto max-w-full rounded-xl object-cover"
        />
      </a>
    );
  }

  if (attachment.type === "VIDEO") {
    return (
      <video
        controls
        preload="metadata"
        src={attachment.url}
        className="max-h-72 w-auto max-w-full rounded-xl"
      >
        {/* Si el navegador no sabe reproducir el formato, queda el enlace en
            vez de un recuadro negro sin explicacion. */}
        <a href={attachment.url} target="_blank" rel="noreferrer">
          {attachment.name ?? "Ver el video"}
        </a>
      </video>
    );
  }

  if (attachment.type === "AUDIO") {
    return <AudioMessagePlayer src={attachment.url} outgoing={outgoing} />;
  }

  const Icon = ICONO[attachment.type] ?? FileText;

  return (
    <a
      href={attachment.url}
      target="_blank"
      rel="noreferrer"
      download={attachment.name ?? undefined}
      className={cn(
        "flex items-center gap-2.5 rounded-xl px-3 py-2 transition-colors",
        outgoing ? "bg-black/5 hover:bg-black/10" : "bg-black/[0.04] hover:bg-black/[0.08]",
      )}
    >
      <Icon className="size-4 shrink-0 opacity-70" strokeWidth={1.7} aria-hidden />
      <span className="min-w-0 flex-1 truncate text-[14px]">
        {attachment.name ?? "Archivo adjunto"}
      </span>
      <Download className="size-3.5 shrink-0 opacity-60" strokeWidth={1.7} aria-hidden />
    </a>
  );
}
