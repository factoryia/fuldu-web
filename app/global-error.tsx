"use client";

import { useEffect } from "react";
import * as Sentry from "@sentry/nextjs";

import { esVersionVieja, recargarPorVersionVieja } from "@/lib/errores";

/**
 * Errores de React que no atrapa un error.tsx de ruta.
 * Next lo monta solo si existe este fichero en app/.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Una pestana de antes de un despliegue: se recarga sola.
    if (esVersionVieja(error)) {
      recargarPorVersionVieja();
      return;
    }
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="es">
      <body style={{ fontFamily: "system-ui", padding: 40, textAlign: "center" }}>
        <h1 style={{ fontSize: 18, fontWeight: 600 }}>Algo salio mal</h1>
        <p style={{ color: "#666", marginTop: 8 }}>
          Recarga la pagina. Si vuelve a pasar, avisa al equipo con la hora.
        </p>
        <button
          type="button"
          onClick={esVersionVieja(error) ? () => window.location.reload() : reset}
          style={{
            marginTop: 16,
            padding: "8px 14px",
            borderRadius: 8,
            border: "1px solid #ccc",
            background: "#fff",
            cursor: "pointer",
          }}
        >
          Reintentar
        </button>
      </body>
    </html>
  );
}
