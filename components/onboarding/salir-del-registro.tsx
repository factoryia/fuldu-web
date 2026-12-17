"use client";

import { useTransition } from "react";

import { salirDelRegistroAction } from "@/lib/actions/auth";

/**
 * La salida del asistente: siempre a la vista, en todos los pasos.
 *
 * Un boton que llama a la accion y no un enlace a /logout: cerrar sesion
 * cambia estado, y un GET lo dispararia cualquier precarga del navegador. Y
 * boton suelto, no un <form>: va dentro del parrafo del pie, donde un
 * formulario es HTML invalido y rompe la hidratacion.
 */
export function SalirDelRegistro({ texto = "Salir del registro" }: { texto?: string }) {
  const [saliendo, startTransition] = useTransition();
  return (
    <button
      type="button"
      disabled={saliendo}
      onClick={() => startTransition(() => salirDelRegistroAction())}
      className="font-medium text-auth-title underline-offset-4 transition-colors hover:underline disabled:opacity-60"
    >
      {saliendo ? "Saliendo..." : texto}
    </button>
  );
}
