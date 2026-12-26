"use client";

import { useEffect, useState } from "react";

/**
 * El codigo QR que lee la camara de Google Authenticator.
 *
 * <h3>Por que se dibuja en el navegador</h3>
 *
 * Porque el enlace solo existe despues de pulsar Activar, y eso pasa en el
 * cliente. Dibujarlo en el servidor obligaria a volver a pedirle el secreto en
 * un GET —una direccion que se puede repetir, guardar en el historial y dejar
 * en un registro—, y el secreto es justo lo unico que no debe andar suelto.
 *
 * La libreria se carga solo aqui, cuando de verdad hay un QR que pintar: es la
 * unica pantalla de toda la aplicacion que la necesita.
 */
export function CodigoQr({
  enlace,
  descripcion = "Codigo QR para la aplicacion de autenticacion",
}: {
  enlace: string;
  descripcion?: string;
}) {
  const [svg, setSvg] = useState<string | null>(null);
  const [fallo, setFallo] = useState(false);

  useEffect(() => {
    let vivo = true;
    import("qrcode")
      .then((qr) => qr.toString(enlace, { type: "svg", margin: 1, errorCorrectionLevel: "M" }))
      .then((s) => {
        if (vivo) setSvg(s);
      })
      .catch(() => {
        if (vivo) setFallo(true);
      });
    return () => {
      vivo = false;
    };
  }, [enlace]);

  if (fallo) {
    return (
      <div className="flex size-44 shrink-0 items-center justify-center rounded-lg border border-dashed border-border p-3 text-center text-xs text-muted-foreground">
        No se pudo dibujar el codigo. Usa el texto que va al lado.
      </div>
    );
  }

  return (
    <div
      role="img"
      aria-label={descripcion}
      className="size-44 shrink-0 rounded-lg bg-white p-2 [&>svg]:size-full"
      // El SVG lo genera la libreria a partir del enlace que acaba de dar
      // nuestro propio servidor: no hay texto de nadie mas por medio.
      dangerouslySetInnerHTML={svg ? { __html: svg } : undefined}
    />
  );
}
