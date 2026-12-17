/**
 * El localStorage y el sessionStorage de jsdom, tambien con Node 26.
 *
 * Node 26 trae un localStorage propio en el global que, sin la opcion
 * --localstorage-file, vale undefined y tapa el de jsdom. En la maquina de
 * desarrollo (Node 26) fallaban siempre las pruebas que guardan algo en el
 * equipo -el borrador del conteo de Abastecimiento, "Listo" en Bodega- y
 * frenaban el push de cualquiera, aunque en GitHub (Node 22) pasaran
 * (27 nov 2026). Aqui se vuelve a poner el de jsdom.
 */
for (const nombre of ["localStorage", "sessionStorage"] as const) {
  // En el entorno jsdom de vitest, "window" es el global (y su localStorage, el de Node): el de jsdom se
  // saca de la instancia que vitest deja en el global "jsdom".
  const dom = (globalThis as { jsdom?: { window: Window } }).jsdom;
  const deJsdom = dom?.window[nombre];
  let actual: Storage | undefined;
  try {
    actual = globalThis[nombre];
  } catch {
    actual = undefined;
  }
  if (deJsdom && actual !== deJsdom) {
    Object.defineProperty(globalThis, nombre, { value: deJsdom, configurable: true, writable: true });
  }
}
