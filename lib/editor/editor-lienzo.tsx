"use client";

import { createContext, useContext, type ReactNode } from "react";

import type { BloqueGuardado } from "@/lib/editor/tipos";

export type EditorLienzo = {
  seleccion: string | null;
  seleccionar: (id: string) => void;
  pintarHijo: (
    bloque: BloqueGuardado,
    meta: { padreId: string; indice: number; total: number },
  ) => ReactNode;
  insertarDentro: (padreId: string, tipo: string, indice?: number) => void;
  /** Actualiza props de un bloque desde el canvas (p. ej. empty states). */
  cambiarProps: (id: string, props: Record<string, unknown>) => void;
};

const Ctx = createContext<EditorLienzo | null>(null);

export function EditorLienzoProvider({
  value,
  children,
}: {
  value: EditorLienzo;
  children: ReactNode;
}) {
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useEditorLienzo() {
  return useContext(Ctx);
}
