import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";

import { BackendError, getStorefront } from "@/lib/api";
import { normalizar, sinContenidoReal } from "@/lib/editor/pagina";
import { paginaPorRuta, parsearSitio } from "@/lib/editor/sitio";
import { TiendaArmada } from "@/components/tienda/tienda-armada";
import { Tienda } from "@/components/tienda/tienda";

async function cargar(slug: string) {
  try {
    return await getStorefront(slug);
  } catch (e) {
    if (e instanceof BackendError && e.status === 404) return null;
    throw e;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; path?: string[] }>;
}): Promise<Metadata> {
  const { slug, path } = await params;
  const tienda = await cargar(slug).catch(() => null);
  if (!tienda) return { title: "Tienda" };

  const sitio = parsearSitio(tienda.theme.layout);
  const pagina = paginaPorRuta(sitio, path);
  const titulo = pagina?.titulo && pagina.titulo !== "Inicio" ? `${pagina.titulo} — ${tienda.name}` : tienda.name;

  return {
    title: titulo,
    description: `Catalogo de ${tienda.name}`,
  };
}

export default async function TiendaPage({
  params,
}: {
  params: Promise<{ slug: string; path?: string[] }>;
}) {
  const { slug, path } = await params;
  const tienda = await cargar(slug);
  if (!tienda) notFound();

  /*
    Si el negocio tiene un sitio de IA en e2b, eso ES la tienda del cliente.
    /t/<slug> es el catalogo de mezzi (a menudo vacio o solo un menu): mandar
    alli a quien compra es el fallo que se veia en Zyntek. Hasta publicar el
    sitio en /t, el enlace publico abre el sandbox.
  */
  const sitioIa = tienda.siteUrl?.trim();
  if (sitioIa && !path?.length) {
    redirect(sitioIa);
  }

  const sitio = parsearSitio(tienda.theme.layout);
  const paginaConSlug = paginaPorRuta(sitio, path);
  if (!paginaConSlug) notFound();

  const { slug: _s, titulo: _t, ...pagina } = paginaConSlug;
  const normal = normalizar(pagina);

  if (normal.content.length > 0 && !sinContenidoReal(normal)) {
    return <TiendaArmada tienda={tienda} pagina={normal} sitio={sitio} />;
  }

  if (!path?.length) {
    return <Tienda tienda={tienda} />;
  }

  notFound();
}
