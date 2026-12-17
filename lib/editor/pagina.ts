import { BLOQUES } from "@/lib/editor/bloques";
import type { BloqueGuardado, PaginaGuardada } from "@/lib/editor/tipos";
import type { StorefrontTheme } from "@/types";

function nuevoId(tipo: string) {
  return `${tipo}-${Math.random().toString(36).slice(2, 9)}`;
}

export function hijosDe(bloque: BloqueGuardado): BloqueGuardado[] {
  const h = bloque.props.hijos;
  return Array.isArray(h) ? (h as BloqueGuardado[]) : [];
}

export function encontrarBloque(bloques: BloqueGuardado[], id: string | null): BloqueGuardado | null {
  if (!id) return null;
  for (const b of bloques) {
    if (b.props.id === id) return b;
    const dentro = encontrarBloque(hijosDe(b), id);
    if (dentro) return dentro;
  }
  return null;
}

export function localizar(
  bloques: BloqueGuardado[],
  id: string | null,
): { bloque: BloqueGuardado; padreId: string | null; indice: number } | null {
  if (!id) return null;
  for (let i = 0; i < bloques.length; i++) {
    if (bloques[i].props.id === id) {
      return { bloque: bloques[i], padreId: null, indice: i };
    }
    const dentro = localizar(hijosDe(bloques[i]), id);
    if (dentro) {
      return dentro.padreId === null ? { ...dentro, padreId: bloques[i].props.id } : dentro;
    }
  }
  return null;
}

export function mapArbol(
  bloques: BloqueGuardado[],
  fn: (b: BloqueGuardado) => BloqueGuardado,
): BloqueGuardado[] {
  return bloques.map((b) => {
    const hijos = hijosDe(b);
    const conHijos = hijos.length
      ? { ...b, props: { ...b.props, hijos: mapArbol(hijos, fn) } }
      : b;
    return fn(conHijos);
  });
}

export function mapLista(
  bloques: BloqueGuardado[],
  padreId: string | null,
  fn: (lista: BloqueGuardado[]) => BloqueGuardado[],
): BloqueGuardado[] {
  if (padreId === null) return fn(bloques);
  return bloques.map((b) => {
    if (b.props.id === padreId) {
      return { ...b, props: { ...b.props, hijos: fn(hijosDe(b)) } };
    }
    const hijos = hijosDe(b);
    if (!hijos.length) return b;
    return { ...b, props: { ...b.props, hijos: mapLista(hijos, padreId, fn) } };
  });
}

/** Duplicar un contenedor no puede reutilizar los id de los hijos. */
export function clonarConIds(bloque: BloqueGuardado): BloqueGuardado | null {
  const base = nuevoBloque(bloque.type);
  if (!base) return null;
  const props = JSON.parse(JSON.stringify(bloque.props)) as BloqueGuardado["props"];
  props.id = base.props.id;
  if (Array.isArray(props.hijos)) {
    props.hijos = (props.hijos as BloqueGuardado[])
      .map(clonarConIds)
      .filter((b): b is BloqueGuardado => b !== null);
  }
  return { type: bloque.type, props };
}

/** Bloques que solo enmarcan: sin otro contenido, la pagina esta vacia. */
const SOLO_MARCO = new Set(["Navbar", "Footer", "Espaciador", "Separador"]);

/**
 * Si un diseno guardado no tiene nada que mostrarle al publico: solo marco
 * (menu, pie, espacios) o bloques sin llenar (HTML, foto o video vacios).
 * La tienda publica muestra entonces el catalogo en vez de una pagina en
 * blanco con avisos del editor (paso con Zyntek el 12-oct-2026).
 */
export function sinContenidoReal(pagina: PaginaGuardada): boolean {
  return pagina.content.every((b) => {
    const p = (b.props ?? {}) as Record<string, unknown>;
    if (SOLO_MARCO.has(b.type)) return true;
    if (b.type === "HtmlLibre") return !String(p.html ?? "").trim();
    if (b.type === "Imagen") return !(p.foto as { imagenUrl?: string } | undefined)?.imagenUrl;
    if (b.type === "Video") return !String(p.url ?? "").trim();
    return false;
  });
}

const SOLO_RAIZ = new Set(["Navbar", "Footer", "Catalogo", "HtmlLibre"]);

export function destinoInsertar(
  content: BloqueGuardado[],
  seleccion: string | null,
  tipo?: string,
): { parentId?: string; indice: number } {
  if (!seleccion) return { indice: content.length };
  const loc = localizar(content, seleccion);
  if (!loc) return { indice: content.length };
  const meterDentro = loc.bloque.type === "Contenedor" && !(tipo && SOLO_RAIZ.has(tipo));
  if (meterDentro) {
    return { parentId: loc.bloque.props.id, indice: hijosDe(loc.bloque).length };
  }
  if (tipo && SOLO_RAIZ.has(tipo)) return { indice: loc.padreId ? content.length : loc.indice + 1 };
  return { parentId: loc.padreId ?? undefined, indice: loc.indice + 1 };
}

export function compactarSiAnidado(bloque: BloqueGuardado, parentId?: string): BloqueGuardado {
  if (!parentId || !bloque.props.estilo || typeof bloque.props.estilo !== "object") return bloque;
  const estilo = bloque.props.estilo as Record<string, unknown>;
  return {
    ...bloque,
    props: {
      ...bloque.props,
      estilo: { ...estilo, espacio: estilo.espacio ?? "NINGUNO", aireLados: "NINGUNO", ancho: "COMPLETO" },
    },
  };
}

/** Un bloque recien puesto, con todos sus valores por defecto. */
export function nuevoBloque(tipo: string): BloqueGuardado | null {
  const def = BLOQUES[tipo];
  if (!def) return null;
  return { type: tipo, props: { ...clonar(def.porDefecto), id: nuevoId(tipo) } };
}

/** Copia honda de los valores por defecto: si no, dos bloques comparten la misma lista. */
function clonar<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T;
}

/**
 * Rellena lo que falta en cada bloque con sus valores por defecto.
 *
 * <h3>Por que esto no es opcional</h3>
 *
 * Una pagina guardada hace un mes no tiene las propiedades que anadimos
 * despues. Sin rellenar, el panel de ajustes enseña el PRIMER valor de cada
 * lista -"Altura: Baja"- mientras la pagina se pinta con otro -"Media"-. El
 * dueno lee un panel que le miente sobre su propia pagina, cambia algo y no
 * ve el efecto que esperaba. Comprobado en el editor viejo: la altura decia
 * "Baja", el ancho decia "Angosto" y el aire decia "Sin aire", y ninguno de
 * los tres era lo que se estaba pintando.
 *
 * Solo rellena lo AUSENTE. Lo que el dueno escribio no se toca nunca.
 */
export function normalizar(pagina: PaginaGuardada | null): PaginaGuardada {
  const content = (pagina?.content ?? []).map(normalizarBloque).filter((b): b is BloqueGuardado => b !== null);
  return {
    root: { props: { ...((pagina?.root?.props as object) ?? {}) } },
    content,
    zones: pagina?.zones ?? {},
  };
}

function normalizarBloque(b: BloqueGuardado | null | undefined): BloqueGuardado | null {
  if (!b || !BLOQUES[b.type]) return null;
  const def = BLOQUES[b.type];
  const props: Record<string, unknown> = { ...clonar(def.porDefecto), ...b.props };

  for (const [clave, campo] of Object.entries(def.campos)) {
    if (campo.tipo === "grupo" && def.porDefecto[clave]) {
      props[clave] = {
        ...(def.porDefecto[clave] as object),
        ...((b.props[clave] as object) ?? {}),
      };
    }
  }

  props.id = typeof b.props?.id === "string" && b.props.id ? b.props.id : nuevoId(b.type);

  if (def.tipo === "Contenedor" || Array.isArray(b.props?.hijos)) {
    const crudos = Array.isArray(b.props?.hijos) ? (b.props.hijos as BloqueGuardado[]) : [];
    props.hijos = crudos.map(normalizarBloque).filter((x): x is BloqueGuardado => x !== null);
  }

  return { type: b.type, props: props as BloqueGuardado["props"] };
}

export function parsear(raw: string | null | undefined): PaginaGuardada | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as PaginaGuardada;
  } catch {
    return null;
  }
}

/** Lienzo en blanco: sin bloques precargados. */
export function paginaVacia(): PaginaGuardada {
  return { root: { props: {} }, content: [], zones: {} };
}

/** Plantilla de ejemplo con secciones tipicas (solo si el usuario la pide). */
export function paginaInicial(nombre: string, theme: StorefrontTheme): PaginaGuardada {
  const bloques = ["Navbar", "Hero", "Tarjetas", "Texto", "CtaWhatsapp", "Footer"]
    .map(nuevoBloque)
    .filter((b): b is BloqueGuardado => b !== null);

  for (const b of bloques) {
    if (b.type === "Hero") {
      b.props.titulo = theme.heroTitle ?? nombre;
      b.props.subtitulo = theme.heroSubtitle ?? "Conoce nuestros servicios";
    }
    if (b.type === "Texto") {
      b.props.titulo = "Sobre nosotros";
      b.props.cuerpo = "Escribe aqui la historia de tu negocio.";
      (b.props.estilo as Record<string, string>).fondo = "SUAVE";
    }
    if (b.type === "Footer") b.props.texto = nombre;
  }

  return { root: { props: {} }, content: bloques, zones: {} };
}

/** Si no hay nada guardado, el lienzo arranca vacio (no con plantilla). */
export function paginaOInicial(
  pagina: PaginaGuardada | null,
  _nombre: string,
  _theme: StorefrontTheme,
): PaginaGuardada {
  const normal = normalizar(pagina);
  return normal.content.length ? normal : paginaVacia();
}
