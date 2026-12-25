import type { LucideIcon } from "lucide-react";

/** Una fila del buscador de acciones: un sitio al que ir o algo que hacer. */
export type Accion = {
  id: string;
  label: string;
  href: string;
  icon: LucideIcon;
  /** Otras palabras con las que la gente la busca ("factura" lleva a Pedidos). */
  alias?: string;
};

const ABRIR = "fuldu:abrir-buscador";
const PREGUNTAR = "fuldu:preguntar-a-duu";

/** Abre el buscador desde cualquier boton, sin pasar el estado por todo el arbol. */
export function abrirBuscador() {
  window.dispatchEvent(new Event(ABRIR));
}

export function alAbrirBuscador(fn: () => void) {
  window.addEventListener(ABRIR, fn);
  return () => window.removeEventListener(ABRIR, fn);
}

/**
 * Le pasa a Duu lo que se escribio en el buscador.
 *
 * Es un evento y no un parametro de la URL a proposito: con ?pregunta= en la
 * direccion, un enlace de fuera podria poner a Duu a trabajar con solo abrirlo.
 */
export function preguntarADuu(texto: string) {
  window.dispatchEvent(new CustomEvent<string>(PREGUNTAR, { detail: texto }));
}

export function alPreguntarADuu(fn: (texto: string) => void) {
  const oir = (e: Event) => fn((e as CustomEvent<string>).detail);
  window.addEventListener(PREGUNTAR, oir);
  return () => window.removeEventListener(PREGUNTAR, oir);
}

export function sinTildes(texto: string) {
  return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

/** Primero lo que empieza por lo escrito, luego lo que lo contiene, luego los alias. */
export function filtrarAcciones(acciones: readonly Accion[], texto: string): Accion[] {
  const q = sinTildes(texto);
  if (!q) return [...acciones];
  const nota = (a: Accion) => {
    const nombre = sinTildes(a.label);
    if (nombre.startsWith(q)) return 0;
    if (nombre.split(/\s+/).some((p) => p.startsWith(q))) return 1;
    if (nombre.includes(q)) return 2;
    if (a.alias && sinTildes(a.alias).split(/\s+/).some((p) => p.startsWith(q))) return 3;
    return -1;
  };
  return acciones
    .map((a) => ({ a, n: nota(a) }))
    .filter((x) => x.n >= 0)
    .sort((x, y) => x.n - y.n)
    .map((x) => x.a);
}
