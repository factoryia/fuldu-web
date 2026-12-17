"use client";

import { useEffect, useRef } from "react";

import { toast } from "@/lib/toast";

/**
 * Convierte el resultado de una accion de servidor en toast.
 *
 * El banner de "Guardado" se quedaba entre las tarjetas. Aqui se dispara
 * una vez por cada savedAt / error nuevo.
 */
export function useActionToast(
  state: { error?: string; savedAt?: number; doneAt?: number; publicadoAt?: number; info?: string } | null | undefined,
  success: string,
  opts?: { skipError?: boolean },
) {
  const visto = useRef("");
  const skipError = opts?.skipError ?? false;

  useEffect(() => {
    if (!state) return;
    const clave = state.error
      ? `e:${state.error}`
      : state.savedAt
        ? `s:${state.savedAt}`
        : state.doneAt
          ? `d:${state.doneAt}`
          : state.publicadoAt
            ? `p:${state.publicadoAt}`
            : state.info
            ? `i:${state.info}`
            : "";
    if (!clave || clave === visto.current) return;
    visto.current = clave;
    if (state.error) {
      if (!skipError) toast.error(state.error);
      return;
    }
    toast.success(state.info ?? success);
  }, [state, success, skipError]);
}
