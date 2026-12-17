/**
 * La clave de un dato como la guarda el servidor (CampoDeDatos.normalizarClave):
 * minusculas, sin tildes y con guiones bajos. Aqui solo se usa para ensenarla
 * mientras se escribe; el que decide es el servidor.
 */
export function normalizarClave(texto: string): string {
  return texto
    .trim()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[\s-]+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "");
}

/** De 2 a 48 letras, numeros o guiones bajos, empezando por una letra. */
export function claveValida(clave: string): boolean {
  return /^[a-z][a-z0-9_]{1,47}$/.test(clave);
}
