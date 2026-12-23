import "server-only";

import { headers } from "next/headers";

/**
 * La direccion con la que esta pagina abrio la ventana de Meta (uriDeRetorno
 * en facebook-sdk.ts). Meta exige la misma al cambiar el codigo, y Mezzi y
 * fuldu comparten servidor: sin decirla, usaria siempre la de Mezzi.
 *
 * Sale del Origin de la peticion, que en una server action es el de la pagina.
 */
export async function retornoDeMeta(): Promise<string | undefined> {
  const origen = (await headers()).get("origin");
  return origen && origen !== "null" ? `${origen}/meta/callback` : undefined;
}
