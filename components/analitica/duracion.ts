/**
 * Un tiempo de respuesta en palabras.
 *
 * Nadie lee "4 380 s" y entiende algo. Se redondea a la unidad que se puede
 * sentir: por debajo de un minuto los segundos importan, por encima de una
 * hora ya no.
 */
export function duracion(segundos: number): string {
  if (segundos < 60) return `${Math.round(segundos)} s`;

  const minutos = Math.round(segundos / 60);
  if (minutos < 60) return `${minutos} min`;

  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  if (horas < 24) return resto === 0 ? `${horas} h` : `${horas} h ${resto} min`;

  const dias = Math.round(horas / 24);
  return dias === 1 ? "1 dia" : `${dias} dias`;
}
