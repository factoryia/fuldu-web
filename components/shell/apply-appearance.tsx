"use client";

import { useEffect } from "react";

import { applyFont, applyFontSize, applyTheme, readFont, readFontSize, readTheme } from "@/lib/apariencia";

/**
 * Sincroniza tema, fuente y tamano despues de hidratar.
 *
 * El script del layout ya los aplica antes del primer pintado. Esto cubre el
 * cambio del sistema (claro/oscuro) mientras la pestana sigue abierta.
 */
export function ApplyAppearance() {
  useEffect(() => {
    applyTheme(readTheme());
    applyFont(readFont());
    applyFontSize(readFontSize());

    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onSystem = () => {
      if (readTheme() === "system") applyTheme("system");
    };
    mq.addEventListener("change", onSystem);
    return () => mq.removeEventListener("change", onSystem);
  }, []);

  return null;
}
