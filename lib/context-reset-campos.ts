/**
 * Los campos del reinicio del contexto por inactividad en el formulario, uno
 * por canal, y como se pasan a horas. Viven aqui y no en la accion: un modulo
 * "use server" solo puede exportar funciones async, y la pantalla y la accion
 * tienen que usar los mismos nombres y la misma cuenta.
 */

/** Los plazos que se ofrecen de una vez, en horas. */
export const PLAZOS_SUGERIDOS = [12, 24, 48, 72] as const;

/** El valor del selector cuando el plazo lo escribe el usuario. */
export const PERSONALIZADO = "custom";

export type Unidad = "hours" | "days";

/** La casilla de un canal. */
export function campoEncendido(canal: string) {
  return `contextResetEnabled:${canal}`;
}

/** El selector del plazo de un canal: uno de los sugeridos o {@link PERSONALIZADO}. */
export function campoPlazo(canal: string) {
  return `contextResetPreset:${canal}`;
}

/** Cuantas horas o dias, cuando el plazo es personalizado. */
export function campoCantidad(canal: string) {
  return `contextResetAmount:${canal}`;
}

/** Horas o dias, cuando el plazo es personalizado. */
export function campoUnidad(canal: string) {
  return `contextResetUnit:${canal}`;
}

/** La clave del error de un canal: sale junto a su plazo. */
export function campoHoras(canal: string) {
  return `hours:${canal}`;
}

/**
 * Las horas que dice el formulario de un canal: el plazo sugerido elegido, o
 * la cantidad personalizada en horas o en dias. NaN si no es un numero entero
 * mayor que cero (los limites los comprueba quien llama).
 */
export function horasDelFormulario(plazo: string, cantidad: string, unidad: string): number {
  const elegido = plazo.trim();
  if (elegido !== PERSONALIZADO) {
    const n = Number(elegido);
    return (PLAZOS_SUGERIDOS as readonly number[]).includes(n) ? n : Number.NaN;
  }
  const crudo = cantidad.trim();
  const n = crudo === "" ? Number.NaN : Number(crudo);
  if (!Number.isInteger(n) || n <= 0) return Number.NaN;
  return unidad === "days" ? n * 24 : n;
}

/**
 * Como se pinta lo guardado: uno de los plazos sugeridos si coincide; si no,
 * personalizado, en dias cuando son dias exactos y en horas si no.
 */
export function plazoInicial(horas: number): { plazo: string; cantidad: number; unidad: Unidad } {
  if ((PLAZOS_SUGERIDOS as readonly number[]).includes(horas)) {
    return { plazo: String(horas), cantidad: horas, unidad: "hours" };
  }
  if (horas >= 24 && horas % 24 === 0) return { plazo: PERSONALIZADO, cantidad: horas / 24, unidad: "days" };
  return { plazo: PERSONALIZADO, cantidad: horas, unidad: "hours" };
}
