"use client";

import { useState } from "react";
import { LogOut, Loader2 } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * El boton de cerrar sesion, uno solo para las dos barras.
 *
 * En escritorio vive dentro del menu del avatar del rail; en movil, en la
 * cabecera. Es el mismo gesto y tiene que hacer lo mismo: teniendo dos
 * copias, la que se toca menos acaba quedandose atras.
 *
 * Es un formulario normal que hace POST a /logout, no una Server Action: una
 * accion se busca por un id que cambia con cada despliegue, y con la pestana
 * abierta desde antes el cierre fallaba en la pantalla de "Algo salio mal"
 * (ver app/logout/route.ts). La ruta borra la cookie y lleva al login con una
 * navegacion completa, que tambien vacia la cache de rutas del navegador.
 * Aqui solo hace falta saber si ya se envio, para no mandarlo dos veces con un
 * doble clic.
 */
export function LogoutButton({
  className,
  label,
}: {
  className?: string;
  /** Texto junto al icono. Sin label, solo icono. */
  label?: string;
}) {
  const [enviando, setEnviando] = useState(false);

  return (
    <form
      action="/logout"
      method="post"
      onSubmit={(e) => {
        if (enviando) e.preventDefault();
        else setEnviando(true);
      }}
      className={label ? "w-full" : undefined}
    >
      <button
        type="submit"
        disabled={enviando}
        title="Cerrar sesion"
        aria-label="Cerrar sesion"
        className={cn(
          label
            ? "flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:pointer-events-none disabled:opacity-50"
            : "flex size-10 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:pointer-events-none disabled:opacity-50",
          className,
        )}
      >
        {enviando ? (
          <Loader2 className="size-5 animate-spin" aria-hidden />
        ) : (
          <LogOut className="size-5" strokeWidth={1.5} aria-hidden />
        )}
        {label && <span>{label}</span>}
      </button>
    </form>
  );
}
