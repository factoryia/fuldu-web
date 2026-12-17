"use client";

import * as React from "react";
import { Eye, EyeOff } from "lucide-react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { authControl } from "./control";

/**
 * Campo de contrasena con conmutador de visibilidad.
 *
 * El ojo es un <button> real, no un icono con onClick: entra en el orden de
 * tabulacion y anuncia su estado con aria-pressed. Poder comprobar lo que uno
 * escribe evita la mitad de los fallos de acceso en movil.
 */
export function PasswordInput({
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  const [visible, setVisible] = React.useState(false);
  const Icon = visible ? EyeOff : Eye;

  return (
    <div className="relative">
      {/* El type va despues del spread: no debe poder sobrescribirse desde fuera.
          El className si se compone, para que quien lo use pueda anadir cosas
          como `font-mono` sin perder las medidas del control. */}
      <Input
        {...props}
        type={visible ? "text" : "password"}
        className={cn(authControl, "pr-14", className)}
      />

      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Ocultar contrasena" : "Mostrar contrasena"}
        aria-pressed={visible}
        className="absolute right-2 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-[9px] text-auth-placeholder transition-colors hover:text-auth-title"
      >
        <Icon className="size-5" strokeWidth={1.75} aria-hidden />
      </button>
    </div>
  );
}
