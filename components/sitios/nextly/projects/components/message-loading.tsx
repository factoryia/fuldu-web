"use client";

import { useEffect, useState } from "react";
import { Loader2Icon } from "lucide-react";

// Lo que va haciendo la IA (ShimmerMessages de Nextly). Cambia cada 3 s.
const PASOS = [
  "Pensando cómo armarlo",
  "Diseñando la estructura",
  "Escribiendo las páginas",
  "Dándole estilo",
  "Agregando los elementos interactivos",
  "Probando que funcione",
  "Dando los últimos toques",
];

/** Mientras la IA genera: "Generando…" con brillo y un spinner, como v0. */
export const MessageLoading = () => {
  const [paso, setPaso] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    const t = setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const t = setInterval(() => setPaso((p) => (p + 1) % PASOS.length), 3000);
    return () => clearInterval(t);
  }, []);

  // Una version rica tarda varios minutos; pasado un cuarto de hora algo va mal.
  const stuck = elapsedSec >= 15 * 60;

  return (
    <div role="status" aria-live="polite" className="space-y-1">
      <p className="flex items-center gap-2 text-sm">
        <Loader2Icon className="size-3.5 animate-spin text-muted-foreground" aria-hidden />
        <span className="shimmer font-medium">Generando tu sitio…</span>
      </p>
      <p className="pl-5.5 text-xs text-muted-foreground">
        {stuck
          ? "Está tardando más de lo normal. Si no avanza, recarga la página o pide el cambio otra vez."
          : `${PASOS[paso]}. Suele tardar unos minutos; puedes salir y volver.`}
      </p>
    </div>
  );
};
