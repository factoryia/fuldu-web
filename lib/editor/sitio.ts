import { normalizar } from "@/lib/editor/pagina";
import type { BloqueGuardado, PaginaGuardada } from "@/lib/editor/tipos";
import type { StorefrontTheme } from "@/types";

export const SLUG_INICIO = "inicio";

export interface PaginaConSlug extends PaginaGuardada {
  slug: string;
  titulo: string;
}

export interface SitioGuardado {
  version: 2;
  paginas: PaginaConSlug[];
}

function nuevoSlug(titulo: string, existentes: Set<string>) {
  const base = titulo
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40) || "pagina";

  let slug = base;
  let n = 2;
  while (existentes.has(slug)) {
    slug = `${base}-${n++}`;
  }
  return slug;
}

export function sitioVacio(): SitioGuardado {
  return {
    version: 2,
    paginas: [{ slug: SLUG_INICIO, titulo: "Inicio", ...normalizar(null) }],
  };
}

/** Convierte el JSON guardado (viejo o nuevo) en un sitio con paginas. */
export function parsearSitio(raw: string | null | undefined): SitioGuardado {
  if (!raw) return sitioVacio();
  try {
    const data = JSON.parse(raw) as Record<string, unknown>;
    if (data.version === 2 && Array.isArray(data.paginas)) {
      return normalizarSitio({
        version: 2,
        paginas: data.paginas as PaginaConSlug[],
      });
    }
    const pagina = normalizar(data as unknown as PaginaGuardada);
    if (!pagina.content.length) return sitioVacio();
    return {
      version: 2,
      paginas: [{ slug: SLUG_INICIO, titulo: "Inicio", ...pagina }],
    };
  } catch {
    return sitioVacio();
  }
}

export function normalizarSitio(sitio: SitioGuardado): SitioGuardado {
  const paginas = (sitio.paginas ?? [])
    .filter((p) => p && Array.isArray(p.content))
    .map((p) => ({
      slug: typeof p.slug === "string" && p.slug ? p.slug : SLUG_INICIO,
      titulo: typeof p.titulo === "string" && p.titulo ? p.titulo : "Pagina",
      ...normalizar(p),
    }));

  if (!paginas.length) return sitioVacio();

  const slugs = new Set<string>();
  for (const p of paginas) {
    if (slugs.has(p.slug)) p.slug = nuevoSlug(p.titulo, slugs);
    slugs.add(p.slug);
  }

  if (!paginas.some((p) => p.slug === SLUG_INICIO)) {
    paginas[0].slug = SLUG_INICIO;
    if (!paginas[0].titulo) paginas[0].titulo = "Inicio";
  }

  return { version: 2, paginas };
}

export function serializarSitio(sitio: SitioGuardado): string {
  return JSON.stringify(normalizarSitio(sitio));
}

/** Ruta publica: [] o undefined = inicio; ['nosotros'] = subpagina. */
export function paginaPorRuta(sitio: SitioGuardado, path?: string[]): PaginaConSlug | null {
  const normal = normalizarSitio(sitio);
  const segmentos = (path ?? []).filter(Boolean);
  if (!segmentos.length) {
    return normal.paginas.find((p) => p.slug === SLUG_INICIO) ?? normal.paginas[0] ?? null;
  }
  const slug = segmentos.join("/");
  return normal.paginas.find((p) => p.slug === slug) ?? null;
}

export function urlPagina(slugTienda: string, slugPagina: string) {
  if (slugPagina === SLUG_INICIO) return `/t/${slugTienda}`;
  return `/t/${slugTienda}/${slugPagina}`;
}

export function rutasPublicas(slugTienda: string, sitio: SitioGuardado) {
  return normalizarSitio(sitio).paginas.map((p) => ({
    slug: p.slug,
    titulo: p.titulo,
    url: urlPagina(slugTienda, p.slug),
  }));
}

export function nuevaPagina(sitio: SitioGuardado, titulo = "Nueva pagina"): SitioGuardado {
  const normal = normalizarSitio(sitio);
  const slugs = new Set(normal.paginas.map((p) => p.slug));
  const slug = nuevoSlug(titulo, slugs);
  return {
    version: 2,
    paginas: [
      ...normal.paginas,
      { slug, titulo, ...normalizar({ root: { props: {} }, content: [], zones: {} }) },
    ],
  };
}

export function borrarPagina(sitio: SitioGuardado, slug: string): SitioGuardado {
  const normal = normalizarSitio(sitio);
  if (slug === SLUG_INICIO || normal.paginas.length <= 1) return normal;
  return {
    version: 2,
    paginas: normal.paginas.filter((p) => p.slug !== slug),
  };
}

export function actualizarPagina(
  sitio: SitioGuardado,
  slug: string,
  cambios: Partial<Pick<PaginaConSlug, "titulo" | "slug">> & { pagina?: PaginaGuardada },
): SitioGuardado {
  const normal = normalizarSitio(sitio);
  const slugs = new Set(normal.paginas.map((p) => p.slug));
  return {
    version: 2,
    paginas: normal.paginas.map((p) => {
      if (p.slug !== slug) return p;
      const nuevoSlug = cambios.slug && cambios.slug !== SLUG_INICIO ? cambios.slug : p.slug;
      if (nuevoSlug !== p.slug) slugs.delete(p.slug);
      if (nuevoSlug !== p.slug && slugs.has(nuevoSlug)) return p;
      return {
        ...p,
        ...(cambios.pagina ? normalizar(cambios.pagina) : {}),
        titulo: cambios.titulo ?? p.titulo,
        slug: p.slug === SLUG_INICIO ? SLUG_INICIO : nuevoSlug,
      };
    }),
  };
}

/** Compat: primera pagina del sitio. */
export function paginaPrincipal(sitio: SitioGuardado): PaginaGuardada {
  const p = paginaPorRuta(sitio);
  if (!p) return normalizar(null);
  const { slug: _s, titulo: _t, ...pagina } = p;
  return pagina;
}

/** Si no hay nada guardado, el sitio arranca con una pagina vacia. */
export function sitioOInicial(
  sitio: SitioGuardado,
  _nombre: string,
  _theme: StorefrontTheme,
): SitioGuardado {
  const normal = normalizarSitio(sitio);
  const tieneContenido = normal.paginas.some((p) => p.content.length > 0);
  return tieneContenido ? normal : sitioVacio();
}
