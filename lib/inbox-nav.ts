/**
 * El contexto de la bandeja: que lista se esta mirando.
 *
 * La bandeja guarda en la URL cual es la lista de la izquierda -el estado, el
 * filtro, el canal, el numero y la busqueda- y el hilo abierto es la ruta
 * `/inbox/{id}`. Si al entrar a un hilo se pierden esos parametros, la lista
 * vuelve a "Todas": quien abre una conversacion desde Archivadas se queda
 * mirando los hilos sin resolver y ya no encuentra de donde venia.
 *
 * Asi que el contexto viaja con el hilo. No hay ruta nueva ni estado en
 * memoria: `/inbox/{id}?estado=archivadas` es la misma pagina de siempre, se
 * puede compartir y sobrevive a un refresco, igual que ya hacia `/inbox`.
 *
 * Sin parametros no se anade nada, asi que `/inbox/{id}` sigue siendo
 * exactamente lo que era.
 *
 * <h3>Por que el estado va aparte del filtro</h3>
 *
 * Son dos preguntas distintas -QUE lista (bandeja o archivados) y DENTRO de
 * ella que etiqueta- y durante un tiempo compartieron el parametro `filtro`:
 * `?filtro=archivadas` y `?filtro=<id de etiqueta>` se pisaban, asi que elegir
 * una etiqueta desde Archivados devolvia a la bandeja abierta. Cada eje tiene
 * ahora su parametro, como ya lo tenian el canal, el numero y la busqueda, y
 * cualquier combinacion es expresable.
 */

/** Lo que define la lista. El resto de la URL no describe de donde se viene. */
const CONTEXTO = ["estado", "filtro", "canal", "numero", "q", "pruebas"] as const;

/** Cada uno de los parametros que definen la lista. */
export type ClaveDeContexto = (typeof CONTEXTO)[number];

/** Los valores de esos parametros, para construir un enlace a una lista. */
export type InboxContexto = Partial<Record<ClaveDeContexto, string | undefined>>;

/**
 * Los dos sitios de donde salen los parametros: `useSearchParams()` en el
 * cliente y el `searchParams` que el App Router pasa a las paginas.
 */
export type InboxParams =
  | { get(clave: string): string | null }
  | Record<string, string | string[] | undefined>;

/** Que conjunto de conversaciones se esta mirando. */
export type InboxEstado = "abiertas" | "archivadas";

/** El valor con el que Archivados viaja en `?estado=`. */
export const ARCHIVADAS = "archivadas";

/** El valor con el que la lista de chats de prueba viaja en `?pruebas=`. */
export const PRUEBAS = "1";

/**
 * Si se estan mirando los chats de prueba y no los de los clientes.
 *
 * Es otra lista, no un filtro de la bandeja: los hilos de prueba no salen en
 * ninguna otra. Que la persona pueda verla lo decide su permiso
 * (PUT_AGENTES), no la URL.
 */
export function enPruebas(params: InboxParams | undefined): boolean {
  return params !== undefined && leer(params, "pruebas") === PRUEBAS;
}

function leer(params: InboxParams, clave: string): string | undefined {
  if (typeof (params as { get?: unknown }).get === "function") {
    return (params as { get(c: string): string | null }).get(clave) ?? undefined;
  }
  const valor = (params as Record<string, string | string[] | undefined>)[clave];
  // El App Router repite la clave como array cuando viene mas de una vez; la
  // lista solo entiende una.
  return Array.isArray(valor) ? valor[0] : valor;
}

/**
 * Si se estan mirando los archivados o la bandeja.
 *
 * Todo lo que no sea `archivadas` es la bandeja: un `?estado=` inventado no
 * deja la pantalla en un sitio que no existe.
 *
 * Se acepta tambien el `?filtro=archivadas` de antes, cuando el estado y la
 * etiqueta compartian parametro: los enlaces guardados y los que ya estan en
 * el historial de alguien siguen abriendo Archivados. En cuanto se pulsa algo
 * la URL se reescribe con `?estado=`.
 */
export function estadoDe(params: InboxParams | undefined): InboxEstado {
  if (!params) return "abiertas";
  const estado = leer(params, "estado");
  if (estado === ARCHIVADAS) return ARCHIVADAS;
  return leer(params, "filtro") === ARCHIVADAS ? ARCHIVADAS : "abiertas";
}

/** La cola de la URL, con el `?` incluido. Cadena vacia si no hay contexto. */
export function inboxQuery(params: InboxParams | undefined): string {
  if (!params) return "";
  const salida = new URLSearchParams();
  for (const clave of CONTEXTO) {
    const valor = leer(params, clave);
    if (valor) salida.set(clave, valor);
  }
  return salida.size > 0 ? `?${salida}` : "";
}

/**
 * El enlace a una lista, descrita eje por eje.
 *
 * Lo usan todos los que cambian UN eje y tienen que respetar los demas: la
 * barra de filtros, la fila de numeros, la busqueda y la fila Archivadas del
 * menu. Que sea uno solo es lo que evita que cada uno se olvide de un
 * parametro distinto, que es de donde salio el problema del filtro por
 * etiqueta.
 *
 * Los valores vacios no se escriben: la bandeja abierta, sin filtro y sin
 * canal es `/inbox` a secas.
 */
export function inboxListHref(contexto: InboxContexto): string {
  const salida = new URLSearchParams();
  for (const clave of CONTEXTO) {
    const valor = contexto[clave];
    if (valor) salida.set(clave, valor);
  }
  return salida.size > 0 ? `/inbox?${salida}` : "/inbox";
}

/** La lista, conservando el contexto desde el que se llego. */
export function inboxHref(params: InboxParams | undefined): string {
  return `/inbox${inboxQuery(params)}`;
}

/** Un hilo, sin soltar la lista de la que salio. */
export function conversationHref(id: string, params: InboxParams | undefined): string {
  return `/inbox/${id}${inboxQuery(params)}`;
}
