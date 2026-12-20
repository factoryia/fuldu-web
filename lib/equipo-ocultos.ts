/** Las personas sin acceso que no se quieren ver en Equipo, en este navegador. */
export const COOKIE_DE_OCULTOS = "fuldu-equipo-ocultos";

export function ocultosDe(valor: string | undefined): string[] {
  return (valor ?? "").split(",").filter(Boolean);
}
