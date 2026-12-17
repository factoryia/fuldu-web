import {
  getStorefront,
  listSiteMessages,
  listSiteProjects,
} from "@/lib/api";

/**
 * La URL que un cliente debe abrir como "la tienda".
 *
 * Si el negocio tiene un sitio de IA en e2b, esa es la tienda real (landing,
 * carrito, marca). {@code /t/<slug>} es el catalogo plano de mezzi: no sirve
 * como enlace de venta cuando ya hay sandbox.
 *
 * Orden: siteUrl del storefront publico → ultima sandbox de Sitios → /t/<slug>.
 */
export async function resolverEnlaceTienda(
  businessId: string,
  slug: string,
): Promise<string> {
  try {
    const sitioIa = (await getStorefront(slug)).siteUrl?.trim();
    if (sitioIa) return sitioIa.replace(/\/$/, "");
  } catch {
    /* sin tienda publica o API vieja sin siteUrl */
  }

  try {
    const proyectos = await listSiteProjects(businessId);
    for (const proyecto of proyectos) {
      const mensajes = await listSiteMessages(businessId, proyecto.id);
      for (let i = mensajes.length - 1; i >= 0; i--) {
        const url = mensajes[i].fragment?.sandboxUrl?.trim();
        if (url) return url.replace(/\/$/, "");
      }
    }
  } catch {
    /* sin modulo Sitios o sin sandbox vivo */
  }

  const base = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
  return `${base}/t/${slug}`;
}
