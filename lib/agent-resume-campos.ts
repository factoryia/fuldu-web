/**
 * Los nombres de los campos de la retoma del agente en el formulario, uno por
 * canal. Viven aqui y no en la accion: un modulo "use server" solo puede
 * exportar funciones async, y la pantalla y la accion tienen que usar los
 * mismos nombres.
 */

/** La casilla de un canal. */
export function campoEncendida(canal: string) {
  return `agentResumeEnabled:${canal}`;
}

/** El campo de horas de un canal; tambien es la clave de su error. */
export function campoHoras(canal: string) {
  return `hours:${canal}`;
}
