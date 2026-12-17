"use client";

import { Moon, Sun } from "lucide-react";

import { applyTheme } from "@/lib/apariencia";

/**
 * Cambio entre claro y oscuro.
 *
 * No guarda el tema en estado de React, y es a proposito. El servidor no sabe
 * que tema tiene esta persona, asi que cualquier estado inicial que eligiera
 * seria distinto al del cliente y React avisaria de un desajuste de
 * hidratacion. En vez de eso, la verdad vive donde ya vivia -la clase `dark`
 * del <html>- y los dos iconos se muestran u ocultan con CSS.
 *
 * La pagina de Apariencia ofrece tambien "seguir al sistema". Este boton
 * elige claro u oscuro de forma explicita.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const alternar = () => {
    const oscuro = document.documentElement.classList.contains("dark");
    applyTheme(oscuro ? "light" : "dark");
  };

  return (
    <button
      type="button"
      onClick={alternar}
      title="Cambiar tema"
      aria-label="Cambiar entre tema claro y oscuro"
      className={className}
    >
      <Sun className="size-5 dark:hidden" strokeWidth={1.5} aria-hidden />
      <Moon className="hidden size-5 dark:block" strokeWidth={1.5} aria-hidden />
    </button>
  );
}
