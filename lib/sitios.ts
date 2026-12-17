import type { SiteFragmentRef, SiteMessage, SiteModel, SiteProject, SiteUsage } from "@/types";

/**
 * Reglas puras de la pantalla de Sitios (SIT-13): el arbol de archivos, el
 * lenguaje de cada uno, los mensajes de error y los creditos.
 *
 * Viven aparte de los componentes para probarlas sin pintar nada, y porque las
 * usan a la vez las acciones de servidor y el cliente.
 */

/** Tope del backend para un pedido. Mas largo responde 400. */
export const MAXIMO_PROMPT = 4000;

/** Cada cuanto se pregunta por mensajes nuevos, como en Nextly. */
export const SONDEO_MS = 5000;

export const CREDITOS_AGOTADOS = "Se acabaron los créditos de este mes";
export const VERSION_EN_CURSO = "Espera a que termine la versión que se está generando";

/**
 * El mensaje que ve el dueno ante un fallo del backend.
 *
 * Los dos casos esperables -sin creditos y una version a medias- tienen texto
 * propio; el resto se muestra como lo escribe el backend, que ya los redacta
 * para leerse.
 */
export function mensajeDeError(status: number, code: string | null | undefined, message?: string | null): string {
  if (status === 402 || code === "sites_credits_exhausted") return CREDITOS_AGOTADOS;
  if (status === 409) return VERSION_EN_CURSO;
  return message?.trim() || "No se pudo completar. Intenta de nuevo.";
}

/** null si el pedido sirve; si no, por que. */
export function validarPrompt(prompt: string): string | null {
  const texto = prompt.trim();
  if (!texto) return "Escribe qué página quieres.";
  return avisoDeLargo(texto);
}

const PARECE_HTML = /<\/?(html|head|body|div|section|script|style|meta|link)\b/i;

/**
 * Por que no se puede enviar un pedido demasiado largo, para mostrarlo debajo
 * del cuadro (SIT-15). Sin esto el boton solo se apagaba y no se sabia por que.
 * Si lo pegado es el codigo de una pagina, se sugiere pegar su enlace: el agente
 * la visita con viewReferencePage.
 */
export function avisoDeLargo(prompt: string): string | null {
  const texto = prompt.trim();
  if (texto.length <= MAXIMO_PROMPT) return null;
  const cuenta = `${texto.length.toLocaleString("es-CO")} de ${MAXIMO_PROMPT.toLocaleString("es-CO")} caracteres`;
  if (PARECE_HTML.test(texto)) {
    return `Eso es el código de una página (${cuenta}). Pega mejor su enlace, por ejemplo "que se vea como https://mitienda.com": la IA la visita y copia su diseño.`;
  }
  return `Máximo ${MAXIMO_PROMPT.toLocaleString("es-CO")} caracteres (llevas ${texto.length.toLocaleString("es-CO")}). Resume el pedido o divídelo en varios mensajes.`;
}

/** El primer modelo que se puede usar, o el preferido si sigue disponible. */
export function modeloInicial(models: SiteModel[], preferido?: string | null): string | null {
  if (preferido && models.some((m) => m.key === preferido && m.available)) return preferido;
  return models.find((m) => m.available)?.key ?? null;
}

/** El mas reciente primero (por la ultima actividad). No muta la lista. */
export function ordenarProyectos(projects: SiteProject[]): SiteProject[] {
  const momento = (p: SiteProject) => Date.parse(p.updatedAt || p.createdAt) || 0;
  return [...projects].sort((a, b) => momento(b) - momento(a));
}

/**
 * Si hay una version generandose.
 *
 * El backend lo dice con `working`; un ultimo mensaje del usuario sin respuesta
 * tambien cuenta, porque entre enviar y la siguiente consulta el proyecto que
 * se tiene en memoria todavia es el de antes.
 */
export function estaGenerando(project: Pick<SiteProject, "working"> | null, messages: SiteMessage[]): boolean {
  if (project?.working) return true;
  return messages.at(-1)?.role === "USER";
}

/** La version de la ultima respuesta que dejo una, o null. */
export function ultimoFragmento(messages: SiteMessage[]) {
  for (let i = messages.length - 1; i >= 0; i--) {
    const m = messages[i];
    if (m.role === "ASSISTANT" && m.fragment) return m.fragment;
  }
  return null;
}

/** La version desde la que sale el proximo pedido de cambio. */
export interface BaseDelPedido {
  id: string;
  title: string;
  /** Si es la version mas reciente del proyecto. */
  esLaUltima: boolean;
  /** Si es de antes de la continuidad de versiones (ver versionesSinOrigen). */
  puedeEstarIncompleta: boolean;
}

/**
 * La base del proximo pedido: la version que se esta viendo (Fase 1). Sin
 * version abierta no hay base, y el backend parte de la ultima.
 */
export function baseDelPedido(activa: SiteFragmentRef | null, messages: SiteMessage[]): BaseDelPedido | null {
  if (!activa) return null;
  return {
    id: activa.id,
    title: activa.title,
    esLaUltima: ultimoFragmento(messages)?.id === activa.id,
    puedeEstarIncompleta: versionesSinOrigen(messages).has(activa.id),
  };
}

/**
 * Versiones que pueden estar incompletas: las que no son la primera del
 * proyecto y no registran de cual partieron. Desde V258 toda version que sale
 * de otra lo registra; las que no, se hicieron antes, cuando cada cambio
 * arrancaba sin los archivos anteriores y guardaba solo lo de ese turno. No
 * dice que esten mal: dice que no hay como saber si estan completas.
 */
export function versionesSinOrigen(messages: SiteMessage[]): Set<string> {
  const sinOrigen = new Set<string>();
  let primera = true;
  for (const m of messages) {
    const f = m.fragment;
    if (!f) continue;
    if (!primera && !f.parentId) sinOrigen.add(f.id);
    primera = false;
  }
  return sinOrigen;
}

/**
 * De que version partio cada una, solo cuando no es la anterior en el chat
 * (se pidio desde una version vieja). Version -> titulo de su origen.
 */
export function origenesFueraDeOrden(messages: SiteMessage[]): Map<string, string> {
  const titulos = new Map<string, string>();
  const origenes = new Map<string, string>();
  let anterior: string | null = null;
  for (const m of messages) {
    const f = m.fragment;
    if (!f) continue;
    if (f.parentId && f.parentId !== anterior && titulos.has(f.parentId)) {
      origenes.set(f.id, titulos.get(f.parentId)!);
    }
    titulos.set(f.id, f.title);
    anterior = f.id;
  }
  return origenes;
}

/** Una version del sitio tal como la lista el Historial de versiones. */
export interface EntradaDelHistorial {
  fragment: SiteFragmentRef;
  /** Su lugar en el chat: 1 es la primera. */
  numero: number;
  /** Cuando quedo guardada: la fecha de la respuesta que la trajo. */
  createdAt: string;
  /** Lo que se pidio para obtenerla, si el pedido esta en el chat. */
  pedido: string | null;
  /** El modelo de ese pedido. */
  modelo: string | null;
  /** Si es la version mas reciente del proyecto. */
  esLaUltima: boolean;
  /** Titulo de la version de la que salio, si no es la anterior del chat. */
  origen: string | null;
  /** De antes de la continuidad de versiones (ver versionesSinOrigen). */
  puedeEstarIncompleta: boolean;
}

/**
 * Las versiones del chat, la mas reciente primero, con lo que se sabe de cada
 * una sin pedir nada mas al backend. Cuenta como version la misma respuesta que
 * abre ultimoFragmento, asi que el historial y la version que se abre sola no
 * pueden discrepar.
 */
export function historialDeVersiones(messages: SiteMessage[]): EntradaDelHistorial[] {
  const origenes = origenesFueraDeOrden(messages);
  const sinOrigen = versionesSinOrigen(messages);
  const entradas: EntradaDelHistorial[] = [];
  let pedido: SiteMessage | null = null;
  for (const m of messages) {
    if (m.role === "USER") {
      pedido = m;
      continue;
    }
    if (m.fragment) {
      entradas.push({
        fragment: m.fragment,
        numero: entradas.length + 1,
        createdAt: m.createdAt,
        pedido: pedido?.content.trim() || null,
        modelo: pedido?.model ?? null,
        esLaUltima: false,
        origen: origenes.get(m.fragment.id) ?? null,
        puedeEstarIncompleta: sinOrigen.has(m.fragment.id),
      });
    }
    // Una respuesta cierra el pedido: la siguiente version no lo hereda.
    pedido = null;
  }
  const ultima = entradas.at(-1);
  if (ultima) ultima.esLaUltima = true;
  return entradas.reverse();
}

/** "1 de noviembre", en la hora de Colombia. */
export function fechaDeRenovacion(iso: string): string {
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return "";
  return new Intl.DateTimeFormat("es-CO", {
    day: "numeric",
    month: "long",
    timeZone: "America/Bogota",
  }).format(fecha);
}

/** "Te quedan 97 créditos de 100 este mes." */
export function textoDeCreditos(usage: SiteUsage): string {
  if (usage.remaining <= 0) return `${CREDITOS_AGOTADOS}.`;
  const palabra = usage.remaining === 1 ? "crédito" : "créditos";
  const verbo = usage.remaining === 1 ? "Te queda" : "Te quedan";
  return `${verbo} ${usage.remaining} ${palabra} de ${usage.limit} este mes.`;
}

// ---------------------------------------------------------------- archivos

export interface NodoArchivo {
  nombre: string;
  /** Ruta completa: la llave del archivo en el mapa, o el prefijo de la carpeta. */
  ruta: string;
  /** Solo las carpetas tienen hijos. */
  hijos?: NodoArchivo[];
}

type Carpeta = { carpetas: Map<string, Carpeta>; archivos: Map<string, string> };

/**
 * El mapa plano {ruta: contenido} convertido en arbol.
 *
 * Carpetas primero y luego archivos, cada grupo por nombre, como en un editor.
 * Una barra inicial o "./" no crean una carpeta vacia: la ruta original se
 * conserva en el nodo para poder buscar el contenido con ella.
 */
export function construirArbol(files: Record<string, string>): NodoArchivo[] {
  const raiz: Carpeta = { carpetas: new Map(), archivos: new Map() };

  for (const ruta of Object.keys(files)) {
    const partes = ruta.split("/").filter((p) => p && p !== ".");
    if (partes.length === 0) continue;
    let actual = raiz;
    for (const parte of partes.slice(0, -1)) {
      let hija = actual.carpetas.get(parte);
      if (!hija) {
        hija = { carpetas: new Map(), archivos: new Map() };
        actual.carpetas.set(parte, hija);
      }
      actual = hija;
    }
    actual.archivos.set(partes[partes.length - 1], ruta);
  }

  const porNombre = (a: string, b: string) => a.localeCompare(b, "en");

  function convertir(carpeta: Carpeta, prefijo: string): NodoArchivo[] {
    const carpetas = [...carpeta.carpetas.keys()].sort(porNombre).map((nombre) => {
      const ruta = prefijo ? `${prefijo}/${nombre}` : nombre;
      return { nombre, ruta, hijos: convertir(carpeta.carpetas.get(nombre)!, ruta) };
    });
    const archivos = [...carpeta.archivos.keys()]
      .sort(porNombre)
      .map((nombre) => ({ nombre, ruta: carpeta.archivos.get(nombre)! }));
    return [...carpetas, ...archivos];
  }

  return convertir(raiz, "");
}

/** El archivo que se abre primero: la pagina principal si existe. */
export function archivoInicial(files: Record<string, string>): string | null {
  const rutas = Object.keys(files);
  if (rutas.length === 0) return null;
  const principal = rutas.find((r) => /(^|\/)app\/page\.(tsx|jsx|ts|js)$/.test(r));
  return principal ?? [...rutas].sort((a, b) => a.localeCompare(b, "en"))[0];
}

/** Lenguajes con gramatica cargada en el visor de codigo (Prism). */
export type LenguajeCodigo =
  | "tsx"
  | "jsx"
  | "typescript"
  | "javascript"
  | "css"
  | "json"
  | "markup"
  | "plain";

/** El lenguaje del resaltado segun la extension. "plain" si no se conoce. */
export function lenguajeDe(ruta: string): LenguajeCodigo {
  const nombre = ruta.split("/").pop() ?? "";
  const punto = nombre.lastIndexOf(".");
  const ext = punto > 0 ? nombre.slice(punto + 1).toLowerCase() : "";
  switch (ext) {
    case "tsx":
      return "tsx";
    case "jsx":
      return "jsx";
    case "ts":
    case "mts":
    case "cts":
      return "typescript";
    case "js":
    case "mjs":
    case "cjs":
      return "javascript";
    case "css":
      return "css";
    case "json":
      return "json";
    case "html":
    case "svg":
    case "xml":
      return "markup";
    default:
      return "plain";
  }
}
