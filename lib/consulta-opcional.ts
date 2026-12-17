import "server-only";

import { unstable_rethrow } from "next/navigation";

import { withValidSession } from "@/lib/session-guard";

/**
 * Una consulta de la que la pantalla puede prescindir: si falla, null, y la
 * seccion dice que no cargo mientras el resto se ve. Una sesion vencida sigue
 * mandando a /logout: la redireccion de withValidSession es una excepcion que
 * no se debe tragar (unstable_rethrow la deja pasar).
 */
export function opcional<T>(consulta: () => Promise<T>): Promise<T | null> {
  return withValidSession(consulta).catch((e: unknown) => {
    unstable_rethrow(e);
    return null;
  });
}
