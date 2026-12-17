import type { CustomerFilters } from "@/types";
import type { EstadoCliente } from "@/lib/admin/catalogo";
import type { CustomerSelection } from "@/lib/api";

/**
 * Tienda > Clientes: lo que la pantalla decide sin el servidor. Sin
 * "use client" a proposito: la pagina (servidor) lee la URL con lo mismo que
 * el listado (cliente) la escribe.
 */

/** Los filtros que viajan en la URL, en el orden en que se escriben. */
export const CLAVES_DE_FILTRO = ["q", "name", "document", "contact", "city", "type", "agent"] as const;

export const POR_PAGINA = 24;
export const TAMANOS = [6, 12, 24, 48] as const;

type Params = Record<string, string | string[] | undefined>;

function uno(v: string | string[] | undefined): string | undefined {
  const s = Array.isArray(v) ? v[0] : v;
  const t = s?.trim();
  return t ? t.slice(0, 120) : undefined;
}

/** La URL de /admin/clientes a filtros, pagina y tamano. Lo que no se entiende se ignora. */
export function filtrosDeLaUrl(params: Params): { filtros: CustomerFilters; page: number; size: number } {
  const filtros: CustomerFilters = {};
  for (const k of CLAVES_DE_FILTRO) {
    const v = uno(params[k]);
    if (v) filtros[k] = v;
  }
  const page = Number.parseInt(uno(params.page) ?? "1", 10);
  const size = Number.parseInt(uno(params.size) ?? String(POR_PAGINA), 10);
  return {
    filtros,
    page: Number.isFinite(page) && page >= 1 ? page : 1,
    size: (TAMANOS as readonly number[]).includes(size) ? size : POR_PAGINA,
  };
}

/** La query de la URL: sin los vacios, sin la pagina 1 ni el tamano de siempre. */
export function urlDeFiltros(filtros: CustomerFilters, page = 1, size = POR_PAGINA): string {
  const q = new URLSearchParams();
  for (const k of CLAVES_DE_FILTRO) {
    const v = filtros[k]?.trim();
    if (v) q.set(k, v);
  }
  if (page > 1) q.set("page", String(page));
  if (size !== POR_PAGINA) q.set("size", String(size));
  return q.size ? `?${q}` : "";
}

/** Para saber si cambiaron los filtros (no la pagina): la seleccion es de unos filtros. */
export function claveDeFiltros(filtros: CustomerFilters): string {
  return CLAVES_DE_FILTRO.map((k) => `${k}=${filtros[k]?.trim().toLowerCase() ?? ""}`).join("&");
}

export function hayFiltros(filtros: CustomerFilters): boolean {
  return CLAVES_DE_FILTRO.some((k) => Boolean(filtros[k]?.trim()));
}

/** Cuantos filtros del panel estan puestos (la busqueda general no cuenta: se ve arriba). */
export function filtrosDelPanel(filtros: CustomerFilters): number {
  return (["name", "document", "contact", "city", "type", "agent"] as const).filter((k) => Boolean(filtros[k]?.trim()))
    .length;
}

/** Un chat con senal de compra o interes cuyo telefono aun no es de un cliente. */
export type SugerenciaDeChat = {
  conversationId: string;
  nombre: string;
  telefono: string;
  estado: EstadoCliente;
  ultimoContacto: string;
};

// ------------------------------------------------------------ seleccion

/**
 * Los elegidos. O ids sueltos (de cualquier pagina), o "todos los que cumplen
 * los filtros" menos los que se desmarcaron: asi elegir 3.000 no obliga a
 * traer 3.000 ids, y el servidor vuelve a resolverlos con el negocio de la
 * sesion.
 */
export type SeleccionDeClientes =
  | { modo: "ids"; ids: ReadonlySet<string> }
  | { modo: "todos"; excluidos: ReadonlySet<string> };

export const NADIE: SeleccionDeClientes = { modo: "ids", ids: new Set() };

export function estaElegido(s: SeleccionDeClientes, id: string): boolean {
  return s.modo === "ids" ? s.ids.has(id) : !s.excluidos.has(id);
}

export function alternar(s: SeleccionDeClientes, id: string): SeleccionDeClientes {
  if (s.modo === "ids") {
    const ids = new Set(s.ids);
    if (ids.has(id)) ids.delete(id);
    else ids.add(id);
    return { modo: "ids", ids };
  }
  const excluidos = new Set(s.excluidos);
  if (excluidos.has(id)) excluidos.delete(id);
  else excluidos.add(id);
  return { modo: "todos", excluidos };
}

/** Marcar o desmarcar todos los de la pagina. */
export function alternarPagina(
  s: SeleccionDeClientes,
  idsDeLaPagina: readonly string[],
  marcar: boolean,
): SeleccionDeClientes {
  if (s.modo === "ids") {
    const ids = new Set(s.ids);
    for (const id of idsDeLaPagina) {
      if (marcar) ids.add(id);
      else ids.delete(id);
    }
    return { modo: "ids", ids };
  }
  const excluidos = new Set(s.excluidos);
  for (const id of idsDeLaPagina) {
    if (marcar) excluidos.delete(id);
    else excluidos.add(id);
  }
  return { modo: "todos", excluidos };
}

/** Como esta la casilla de "toda la pagina". */
export function estadoDeLaPagina(s: SeleccionDeClientes, idsDeLaPagina: readonly string[]) {
  const marcados = idsDeLaPagina.filter((id) => estaElegido(s, id)).length;
  return {
    todos: idsDeLaPagina.length > 0 && marcados === idsDeLaPagina.length,
    algunos: marcados > 0 && marcados < idsDeLaPagina.length,
  };
}

export function cuantosElegidos(s: SeleccionDeClientes, total: number): number {
  return s.modo === "ids" ? s.ids.size : Math.max(0, total - s.excluidos.size);
}

/** Lo que va al servidor. Con "todos", los filtros con que se eligio. */
export function solicitudDeSeleccion(s: SeleccionDeClientes, filtros: CustomerFilters): CustomerSelection {
  return s.modo === "ids"
    ? { customerIds: [...s.ids] }
    : { allMatching: true, filters: { ...filtros }, excludedIds: [...s.excluidos] };
}

// ------------------------------------------------------------- plantillas

/** "Clientes 17-11 15:42": distinto en cada envio, y cabe en una etiqueta (33 letras). */
export function nombreDeListaPorDefecto(ahora: Date = new Date(), zona = "America/Bogota"): string {
  const partes = new Intl.DateTimeFormat("es-CO", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: zona,
  }).formatToParts(ahora);
  const p = (t: string) => partes.find((x) => x.type === t)?.value ?? "00";
  return `Clientes ${p("day")}-${p("month")} ${p("hour")}:${p("minute")}`;
}

/** Desde cuando se segmenta la lista: antes de cualquier chat, para que entren todos sus contactos. */
export const DESDE_SIEMPRE = "2000-01-01";

/**
 * A donde se sigue: Plantillas > Segmentar chats con la lista ya buscada y
 * sus contactos elegidos. Alli se revisa y se confirma el envio.
 */
export function rutaDeLaPlantilla(lista: { listId: string; channelId: string }): string {
  const q = new URLSearchParams({
    vista: "segmentacion",
    etiqueta: lista.listId,
    canal: lista.channelId,
    desde: DESDE_SIEMPRE,
    elegir: "todos",
    origen: "clientes",
  });
  return `/plantillas?${q}`;
}

// ------------------------------------------------------------- formato

/** "+57 300 123 4567" para un movil colombiano; "+" y las cifras con indicativo; el resto, como esta. */
export function telefonoLegible(telefono: string | null): string {
  if (!telefono) return "";
  if (/^57\d{10}$/.test(telefono)) {
    return `+57 ${telefono.slice(2, 5)} ${telefono.slice(5, 8)} ${telefono.slice(8)}`;
  }
  return telefono.length >= 11 ? `+${telefono}` : telefono;
}

/** Si la referencia de un chat parece un telefono de WhatsApp (11 a 15 cifras con indicativo). */
export function pareceTelefonoDeWhatsapp(ref: string): boolean {
  return /^\d{11,15}$/.test(ref.trim()) && !ref.trim().startsWith("0");
}

export const ORIGEN: Record<string, string> = {
  MANUAL: "Agregado a mano",
  IMPORT: "Importado de Excel",
  ORDER: "Desde un pedido",
  CHAT: "Desde un chat",
};
