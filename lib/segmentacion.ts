import { clockTime } from "@/lib/format";
import { estadoDelEncabezado } from "@/lib/seleccion";
import type { SegmentChannel, SegmentConversation, SegmentTagMatch } from "@/types";

/**
 * Reglas puras de la segmentacion de chats de /plantillas (fase 1 de los envios
 * segmentados: buscar y seleccionar, sin enviar nada).
 *
 * Aparte del componente para poder probarlas sin pintar nada, y sin
 * "use client" para que tambien se puedan llamar desde el servidor.
 */

/** Lo que el usuario escribe en el formulario. Las fechas, AAAA-MM-DD. */
export interface FiltrosDeSegmento {
  desde: string;
  hasta: string;
  etiquetas: string[];
  coincidencia: SegmentTagMatch;
  /** null = todos los numeros donde se busca. */
  canal: string | null;
  /**
   * Tambien los chats con esas etiquetas en los que el cliente no ha escrito,
   * sin mirar las fechas: los contactos de una lista de difusion importada.
   */
  sinEntrante?: boolean;
}

/** El dia de hoy en esa zona, como AAAA-MM-DD. */
export function hoyEn(zona: string, ahora: Date = new Date()): string {
  // en-CA escribe las fechas como AAAA-MM-DD.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: zona,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(ahora);
}

/** Ese dia mas (o menos) tantos dias, sin pasar por ninguna zona horaria. */
export function sumarDias(dia: string, dias: number): string {
  const [a, m, d] = dia.split("-").map(Number);
  const fecha = new Date(Date.UTC(a, m - 1, d + dias));
  return fecha.toISOString().slice(0, 10);
}

/**
 * Los filtros con los que abre la pantalla: los ultimos 30 dias, sin
 * etiquetas. No se busca hasta que se pulse el boton.
 */
export function filtrosIniciales(zona: string, ahora: Date = new Date()): FiltrosDeSegmento {
  const hoy = hoyEn(zona, ahora);
  return { desde: sumarDias(hoy, -29), hasta: hoy, etiquetas: [], coincidencia: "any", canal: null };
}

/**
 * Con lo que se llega desde otra pantalla (Tienda > Clientes > Enviar
 * plantilla): una lista de difusion recien creada, en su numero, con todos sus
 * contactos aunque nunca hayan escrito y desde antes de cualquier chat.
 */
export interface EntradaDeSegmento {
  /** La etiqueta "Lista: ..." de la lista. */
  etiqueta: string;
  canal: string | null;
  /** AAAA-MM-DD. */
  desde: string;
  /** Elegir todos los resultados al llegar. */
  elegirTodos: boolean;
  /** De donde se viene ("clientes"), para decirlo arriba. */
  origen: string | null;
}

export function filtrosDeEntrada(entrada: EntradaDeSegmento, zona: string, ahora: Date = new Date()): FiltrosDeSegmento {
  const hoy = hoyEn(zona, ahora);
  return {
    desde: entrada.desde <= hoy ? entrada.desde : hoy,
    hasta: hoy,
    etiquetas: [entrada.etiqueta],
    coincidencia: "any",
    canal: entrada.canal,
    sinEntrante: true,
  };
}

/**
 * Lo que impide buscar, en palabras de la pantalla, o null si se puede.
 *
 * Sin etiquetas no se busca: el segmento se define con las dos cosas, y un
 * rango solo podria devolver media bandeja. El servidor exige lo mismo.
 */
export function problemaDeLosFiltros(f: FiltrosDeSegmento): string | null {
  if (!f.desde || !f.hasta) return "Elige la fecha inicial y la final.";
  // AAAA-MM-DD se compara bien como texto.
  if (f.desde > f.hasta) return "La fecha inicial no puede ser posterior a la final.";
  if (f.etiquetas.length === 0) return "Elige al menos una etiqueta.";
  return null;
}

/** Si dos filtros piden lo mismo. El orden en que se marcaron las etiquetas no importa. */
export function mismosFiltros(a: FiltrosDeSegmento, b: FiltrosDeSegmento): boolean {
  if (a.desde !== b.desde || a.hasta !== b.hasta || a.canal !== b.canal) return false;
  if (Boolean(a.sinEntrante) !== Boolean(b.sinEntrante)) return false;
  // Con una sola etiqueta da igual "cualquiera" que "todas".
  if (a.coincidencia !== b.coincidencia && a.etiquetas.length > 1) return false;
  if (a.etiquetas.length !== b.etiquetas.length) return false;
  const otras = new Set(b.etiquetas);
  return a.etiquetas.every((id) => otras.has(id));
}

export function totalDePaginas(total: number, porPagina: number): number {
  return Math.max(1, Math.ceil(total / porPagina));
}

/** Los ids de una pagina (la primera es la 1). */
export function idsDeLaPagina(ids: readonly string[], pagina: number, porPagina: number): string[] {
  const inicio = (pagina - 1) * porPagina;
  return ids.slice(inicio, inicio + porPagina);
}

/** Las etiquetas de la fila que estan entre las buscadas: por eso aparece. */
export function etiquetasQueCoinciden(fila: Pick<SegmentConversation, "tags">, buscadas: readonly string[]) {
  const set = new Set(buscadas);
  return fila.tags.filter((t) => set.has(t.id));
}

/**
 * Un dia AAAA-MM-DD para leer: "1 oct 2026".
 *
 * Se formatea en UTC a proposito: el dia ya viene decidido, y pasarlo por la
 * zona del navegador lo podria correr al dia anterior.
 */
export function diaLegible(dia: string): string {
  const [a, m, d] = dia.split("-").map(Number);
  return new Intl.DateTimeFormat("es", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })
    .format(new Date(Date.UTC(a, m - 1, d)))
    .replace(".", "");
}

/**
 * Un instante para leer, con el ano: "10 oct 2026, 10:00 am". En la zona de
 * todo el producto (la de lib/format), que es la misma en que se leen las
 * fechas del filtro.
 */
export function momentoLegible(iso: string): string {
  const dia = new Intl.DateTimeFormat("es", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "America/Bogota",
  })
    .format(new Date(iso))
    .replace(".", "");
  return `${dia}, ${clockTime(iso)}`;
}

/**
 * Los filtros de una busqueda en frases: el rango de fechas, las etiquetas por
 * nombre y, si el negocio tiene varios numeros, el elegido. Los mismos textos
 * en el resumen de la busqueda y en la revision del envio.
 */
export function lineasDelSegmento(
  f: FiltrosDeSegmento,
  nombreDeEtiqueta: (id: string) => string | undefined,
  numero: { varios: boolean; elegido: string | null | undefined },
): string[] {
  const nombres = f.etiquetas.map((id) => nombreDeEtiqueta(id) ?? "Etiqueta borrada");
  const cuales =
    f.etiquetas.length > 1
      ? f.coincidencia === "all"
        ? "Con todas las etiquetas"
        : "Con cualquiera de las etiquetas"
      : "Con la etiqueta";
  const lineas = [
    `Ultimo mensaje del cliente: ${diaLegible(f.desde)} al ${diaLegible(f.hasta)}`,
    `${cuales}: ${nombres.join(", ")}`,
  ];
  if (numero.varios) lineas.push(`Numero: ${numero.elegido ?? "todos"}`);
  return lineas;
}

/** "1 chat" / "312 chats". */
export function chats(n: number): string {
  return `${n.toLocaleString("es-CO")} ${n === 1 ? "chat" : "chats"}`;
}

// ===================================================== agregados a mano
//
// Ademas de elegir dentro del resultado de la busqueda, se puede buscar a
// alguien por nombre o numero y agregarlo a mano aunque no cumpla las fechas
// ni las etiquetas. La seleccion del envio son entonces dos conjuntos que no
// se pisan:
//
// - los elegidos de la busqueda (ids dentro del resultado): una busqueda nueva
//   los quita, como siempre;
// - los agregados a mano, con su fila: no dependen de ninguna busqueda, asi
//   que ni cambiar los filtros ni buscar de nuevo los quita. Solo se van si
//   alguien los quita.
//
// Un id nunca esta en los dos: agregar a mano a uno que ya estaba elegido de
// la busqueda lo pasa a los agregados (y ahi se queda aunque se busque otra
// cosa). Asi la suma de los dos es el numero de destinatarios, sin repetidos.

/** Las mismas que el servidor (SegmentacionDeConversaciones). */
export const MINIMO_DE_LETRAS = 2;
export const MINIMO_DE_CIFRAS = 3;
export const LARGO_MAXIMO_DE_BUSQUEDA = 80;

/**
 * Lo que impide buscar un contacto, o null si se puede. Con alguna letra es
 * un nombre; sin letras es un telefono y solo cuentan las cifras.
 */
export function problemaDeLaBusquedaDeContactos(texto: string): string | null {
  const limpio = texto.trim();
  if (limpio.length > LARGO_MAXIMO_DE_BUSQUEDA) return `Escribe como mucho ${LARGO_MAXIMO_DE_BUSQUEDA} caracteres.`;
  const alcanza = /\p{L}/u.test(limpio)
    ? limpio.length >= MINIMO_DE_LETRAS
    : limpio.replace(/\D/g, "").length >= MINIMO_DE_CIFRAS;
  return alcanza ? null : `Escribe al menos ${MINIMO_DE_LETRAS} letras del nombre o ${MINIMO_DE_CIFRAS} cifras del numero.`;
}

/** Los dos conjuntos de la seleccion del envio. */
export interface Eleccion {
  /** Elegidos dentro del resultado de la ultima busqueda. */
  deLaBusqueda: ReadonlySet<string>;
  /** Agregados a mano, en el orden en que se agregaron. */
  aMano: ReadonlyMap<string, SegmentConversation>;
}

export function estaElegido(e: Eleccion, id: string): boolean {
  return e.deLaBusqueda.has(id) || e.aMano.has(id);
}

/** Cuantos destinatarios hay: los dos conjuntos no se pisan. */
export function totalElegidos(e: Eleccion): number {
  return e.deLaBusqueda.size + e.aMano.size;
}

/** Agregar a mano. Si ya estaba elegido de la busqueda, pasa a los agregados: no se cuenta dos veces. */
export function agregarAMano(e: Eleccion, fila: SegmentConversation): Eleccion {
  if (e.aMano.has(fila.id)) return e;
  const deLaBusqueda = new Set(e.deLaBusqueda);
  deLaBusqueda.delete(fila.id);
  const aMano = new Map(e.aMano);
  aMano.set(fila.id, fila);
  return { deLaBusqueda, aMano };
}

/** Quitar de la seleccion, venga de donde venga. */
export function quitarElegido(e: Eleccion, id: string): Eleccion {
  if (!estaElegido(e, id)) return e;
  const deLaBusqueda = new Set(e.deLaBusqueda);
  deLaBusqueda.delete(id);
  const aMano = new Map(e.aMano);
  aMano.delete(id);
  return { deLaBusqueda, aMano };
}

/** La casilla de una fila del resultado: si estaba elegido (de donde sea), se quita; si no, se elige. */
export function alternarEnElResultado(e: Eleccion, id: string): Eleccion {
  if (estaElegido(e, id)) return quitarElegido(e, id);
  return { deLaBusqueda: new Set([...e.deLaBusqueda, id]), aMano: e.aMano };
}

/**
 * La casilla de "esta pagina": si ya estaban todos (de donde sea), los quita
 * a todos; si no, elige de la busqueda los que faltan.
 */
export function alternarPagina(e: Eleccion, ids: readonly string[]): Eleccion {
  const elegidos = new Set(ids.filter((id) => estaElegido(e, id)));
  if (estadoDelEncabezado(elegidos, ids) === "todos") {
    let siguiente = e;
    for (const id of ids) siguiente = quitarElegido(siguiente, id);
    return siguiente;
  }
  const deLaBusqueda = new Set(e.deLaBusqueda);
  for (const id of ids) if (!e.aMano.has(id)) deLaBusqueda.add(id);
  return { deLaBusqueda, aMano: e.aMano };
}

/**
 * Por que no se puede preparar el envio con esta seleccion, o null si se
 * puede. Lo de los agregados a mano no mira la busqueda: unos filtros
 * cambiados sin buscar solo frenan si hay elegidos de esa busqueda.
 *
 * Cada envio sale por un numero. Con elegidos de la busqueda es el de sus
 * filtros (o el unico que hay); con solo agregados, el de ellos. Un agregado
 * de otro numero frena aqui en vez de llegar a la revision como "no recibira".
 */
export function motivoParaNoPreparar(p: {
  eleccion: Eleccion;
  desactualizada: boolean;
  canales: readonly SegmentChannel[];
  /** El numero de los filtros de la busqueda de los elegidos; null = todos. */
  canalDeLaBusqueda: string | null;
}): string | null {
  const { eleccion, desactualizada, canales, canalDeLaBusqueda } = p;
  const agregados = [...eleccion.aMano.values()];
  if (totalElegidos(eleccion) === 0) return "Elige al menos un chat.";

  let numero: string | null;
  if (eleccion.deLaBusqueda.size > 0) {
    if (desactualizada) return "Cambiaste los filtros: busca de nuevo antes de preparar el envio.";
    if (canales.length > 1 && !canalDeLaBusqueda) {
      return "Cada envio sale por un numero: elige uno en los filtros y busca de nuevo.";
    }
    numero = canalDeLaBusqueda ?? canales[0]?.id ?? null;
  } else {
    const distintos = new Set(agregados.map((a) => a.channel?.id ?? null));
    if (distintos.size > 1) {
      return "Los agregados a mano son de varios numeros de WhatsApp. Cada envio sale por un numero: deja solo los de uno.";
    }
    numero = [...distintos][0] ?? null;
  }

  const deOtro = agregados.filter((a) => (a.channel?.id ?? null) !== numero).length;
  if (deOtro === 1) return "1 chat agregado a mano es de otro numero de WhatsApp: quitalo para preparar este envio.";
  if (deOtro > 1) return `${chats(deOtro)} agregados a mano son de otro numero de WhatsApp: quitalos para preparar este envio.`;
  return null;
}

/**
 * De donde salen los chats del envio, en frases para la revision: los filtros
 * de la busqueda (si se eligio algo de ella) y los agregados a mano.
 */
export function lineasDelEnvio(
  filtros: FiltrosDeSegmento | null,
  deLaBusqueda: number,
  agregados: number,
  nombreDeEtiqueta: (id: string) => string | undefined,
  numero: { varios: boolean; elegido: string | null | undefined },
): string[] {
  const lineas = filtros && deLaBusqueda > 0 ? lineasDelSegmento(filtros, nombreDeEtiqueta, numero) : [];
  if (agregados > 0) {
    lineas.push(
      lineas.length > 0
        ? `Y ${chats(agregados)} ${agregados === 1 ? "agregado" : "agregados"} a mano por nombre o numero`
        : `Solo ${chats(agregados)} ${agregados === 1 ? "agregado" : "agregados"} a mano por nombre o numero, sin filtros`,
    );
  }
  return lineas;
}

export const ESTADO_DEL_CHAT: Record<string, string> = {
  OPEN: "Abierto",
  RESOLVED: "Archivado",
  DEACTIVATED: "Desactivado",
};
