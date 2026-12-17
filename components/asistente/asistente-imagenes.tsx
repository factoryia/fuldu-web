"use client";

import { useState } from "react";

import { renovarImagenDelAsistente, type ImagenDelAsistente } from "@/lib/actions/asistente";

/**
 * Las imagenes que el asistente enseno con una respuesta (la grafica y la
 * tabla de una simulacion), debajo del texto.
 *
 * Las URL caducan y el chat vive en el navegador: al reabrir uno viejo, la
 * imagen falla al cargar y se pide UNA URL nueva por su clave. Quien decide si
 * esa clave es de este negocio es el servidor, no esta pantalla; si dice que
 * no, se cuenta que la imagen ya no esta en vez de dejar un hueco roto.
 */
export function AsistenteImagenes({
  businessId,
  imagenes,
}: {
  businessId: string;
  imagenes: ImagenDelAsistente[] | undefined;
}) {
  if (!imagenes || imagenes.length === 0) return null;
  return (
    <div className="mt-3 flex max-w-[min(100%,42rem)] flex-col gap-4">
      {imagenes.map((imagen) => (
        <Imagen key={imagen.clave} businessId={businessId} imagen={imagen} />
      ))}
    </div>
  );
}

function Imagen({ businessId, imagen }: { businessId: string; imagen: ImagenDelAsistente }) {
  const [url, setUrl] = useState(imagen.url);
  const [estado, setEstado] = useState<"ok" | "renovando" | "perdida">("ok");

  async function alFallar() {
    // Una sola vez: si la URL nueva tambien falla, no se entra en bucle.
    if (estado !== "ok") {
      setEstado("perdida");
      return;
    }
    setEstado("renovando");
    const r = await renovarImagenDelAsistente(businessId, imagen.clave);
    if (r.url) {
      setUrl(r.url);
    } else {
      setEstado("perdida");
    }
  }

  const texto = imagen.pie ?? imagen.nombre ?? "Imagen del asistente";

  return (
    <figure className="overflow-hidden rounded-lg border border-border bg-card">
      {estado === "perdida" ? (
        <p className="px-4 py-6 text-sm text-muted-foreground">
          Esta imagen ya no esta disponible. Pidele al asistente que la vuelva a mostrar.
        </p>
      ) : (
        <a href={url} target="_blank" rel="noreferrer noopener">
          {/* eslint-disable-next-line @next/next/no-img-element -- URL firmada y temporal del almacen, no un recurso optimizable */}
          <img
            src={url}
            alt={texto}
            className="block h-auto w-full"
            onError={() => void alFallar()}
            onLoad={() => estado === "renovando" && setEstado("ok")}
          />
        </a>
      )}
      {imagen.pie && (
        <figcaption className="border-t border-border px-4 py-2 text-[13px] leading-snug text-muted-foreground">
          {imagen.pie}
        </figcaption>
      )}
    </figure>
  );
}
