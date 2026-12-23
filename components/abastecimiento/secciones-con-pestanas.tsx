"use client";

import { useState } from "react";

import { Tabs } from "@/components/ui/tabs";

export interface Seccion {
  id: string;
  label: string;
  contenido: React.ReactNode;
}

/**
 * Una pantalla larga partida en pestanas (Camilo, 23 dic 2026: en Stock la
 * recepcion de proveedor quedaba debajo de 259 productos y no se encontraba).
 *
 * La pestana queda en la direccion (`?ver=recepcion`), para enlazarla y para
 * que recargar no devuelva a la primera. Las otras no se desmontan: lo que se
 * escribio sin guardar sigue ahi al volver.
 */
export function SeccionesConPestanas({
  secciones,
  inicial,
}: {
  secciones: Seccion[];
  /** El `ver` de la direccion; si no es una de las secciones, abre la primera. */
  inicial?: string;
}) {
  const [elegida, setElegida] = useState(inicial);
  const activa = secciones.find((s) => s.id === elegida) ?? secciones[0];
  if (!activa) return null;
  if (secciones.length === 1) return <>{activa.contenido}</>;

  function cambiar(id: string) {
    setElegida(id);
    const params = new URLSearchParams(window.location.search);
    params.set("ver", id);
    window.history.replaceState(null, "", `${window.location.pathname}?${params}`);
  }

  return (
    <div className="space-y-6">
      <Tabs
        className="overflow-x-auto overflow-y-hidden whitespace-nowrap pt-4 max-sm:gap-0 [&>button]:shrink-0 max-sm:[&>button]:px-2"
        tabs={secciones.map(({ id, label }) => ({ id, label }))}
        active={activa.id}
        onChange={cambiar}
      />
      {secciones.map((s) => (
        <div key={s.id} role="tabpanel" aria-label={s.label} hidden={s.id !== activa.id}>
          {s.contenido}
        </div>
      ))}
    </div>
  );
}
