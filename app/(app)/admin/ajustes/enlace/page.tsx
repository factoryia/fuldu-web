import { getBusiness, getCatalogoDeMeta } from "@/lib/api";
import { getUser } from "@/lib/session";
import { resolverEnlaceTienda } from "@/lib/tienda-publica";
import { VenderAdmin } from "@/components/admin/vender-admin";

export const metadata = { title: "Vender por enlace" };

export default async function AjustesEnlacePage() {
  const user = await getUser();
  let enlace: string | null = null;
  let feedMeta: string | null = null;
  const businessId = user!.businessId!;
  // Sin permiso o sin respuesta, el campo sale vacio: guardar dira lo que pasa.
  const catalogo = await getCatalogoDeMeta(businessId).catch(() => ({ catalogId: null }));
  try {
    const b = await getBusiness(user!.businessId!);
    const base = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
    // Sitio de IA (e2b) si hay; /t/<slug> solo como ultimo recurso.
    enlace = await resolverEnlaceTienda(user!.businessId!, b.slug);
    // El feed vive en la API, no en el frontend. Se deriva de la misma base
    // (www. -> api.) para no necesitar otra variable de entorno ni otro build.
    feedMeta = `${base.replace("://www.", "://api.")}/api/tiendas/${b.slug}/meta-feed.csv`;
  } catch {
    /* sin slug */
  }
  return (
    <VenderAdmin enlace={enlace} feedMeta={feedMeta} businessId={businessId} catalogId={catalogo.catalogId} />
  );
}
