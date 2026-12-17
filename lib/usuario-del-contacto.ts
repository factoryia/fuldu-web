/**
 * El @usuario del contacto (Instagram), que llega del servidor sin arroba.
 *
 * Es un dato aparte del nombre: un hilo de Instagram no tiene telefono, y su
 * referencia es un id de Meta que no se puede buscar en Instagram. El usuario
 * si. Cuando el proveedor no lo da llega null, y aqui no se inventa uno.
 */

/** Como se lee: con su arroba. Null si no hay usuario. */
export function conArroba(usuario: string | null | undefined): string | null {
  const limpio = (usuario ?? "").trim().replace(/^@+/, "");
  return limpio ? `@${limpio}` : null;
}

/**
 * Si lo que se busca esta en el usuario, se teclee con arroba o sin ella.
 *
 * El termino ya llega en minusculas. Una arroba sola no coincide con nadie: si
 * no, escribir "@" dejaria en pantalla a todos los que tienen usuario.
 */
export function buscaElUsuario(usuario: string | null | undefined, termino: string): boolean {
  const buscado = termino.trim().replace(/^@+/, "");
  if (!usuario || !buscado) return false;
  return usuario.toLowerCase().includes(buscado);
}
