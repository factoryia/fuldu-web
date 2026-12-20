"use client";

import { useEffect, useState } from "react";

export const EN_VIVO = "inbox-en-vivo";

let ultimo: boolean | null = null;

export function avisarEnVivo(vivo: boolean) {
  ultimo = vivo;
  window.dispatchEvent(new CustomEvent(EN_VIVO, { detail: vivo }));
}

/** Verde con la conexion en vivo; naranja si se perdio, como en la app. */
export function PuntoEnVivo() {
  const [vivo, setVivo] = useState<boolean | null>(null);

  useEffect(() => {
    setVivo(ultimo);
    const oir = (e: Event) => setVivo((e as CustomEvent<boolean>).detail);
    window.addEventListener(EN_VIVO, oir);
    return () => window.removeEventListener(EN_VIVO, oir);
  }, []);

  if (vivo === null) return null;
  const texto = vivo ? "En vivo" : "Sin conexión en vivo: se actualiza cada minuto";
  return (
    <span
      role="status"
      aria-label={texto}
      title={texto}
      className={`size-[7px] rounded-full ${vivo ? "bg-green-500" : "bg-orange-500"}`}
    />
  );
}
